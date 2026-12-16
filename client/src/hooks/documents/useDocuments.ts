import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { gqlRequest } from "@/lib/graphql-client";

export type StoredDocumentScope = "COMPANY" | "DEPARTMENT" | "BUSINESS_UNIT" | "EMPLOYEE";
export type StoredDocumentTarget =
    | { scope: "COMPANY" }
    | { scope: "DEPARTMENT"; departmentId: string }
    | { scope: "BUSINESS_UNIT"; businessUnitId: string }
    | { scope: "EMPLOYEE"; employeeId: string };

export type StoredDocument = {
    id: string;
    scope: StoredDocumentScope;
    fileName: string;
    contentType: string;
    fileSize: number;
    createdAt: string;
};

const DOCUMENT_MAX_FILE_SIZE = 10 * 1024 * 1024;
const CONTENT_TYPE_BY_EXTENSION: Record<string, string> = {
    pdf: "application/pdf",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    txt: "text/plain",
};
const ALLOWED_CONTENT_TYPES = new Set(Object.values(CONTENT_TYPE_BY_EXTENSION));

function documentContentType(file: File) {
    if (ALLOWED_CONTENT_TYPES.has(file.type)) return file.type;
    const extension = file.name.split(".").pop()?.toLowerCase();
    return extension ? CONTENT_TYPE_BY_EXTENSION[extension] : undefined;
}

function invalidateStoredDocuments(queryClient: ReturnType<typeof useQueryClient>) {
    return queryClient.invalidateQueries({ queryKey: ["storedDocuments"] });
}

export function useStoredDocuments(target?: StoredDocumentTarget) {
    return useQuery({
        queryKey: ["storedDocuments", target],
        enabled: !!target,
        queryFn: async () => {
            const data = await gqlRequest<{ storedDocuments: StoredDocument[] }>(
                `query StoredDocuments($target: StoredDocumentTargetInput!) {
                  storedDocuments(target: $target) {
                    id scope fileName contentType fileSize createdAt
                  }
                }`,
                { target },
            );
            return data.storedDocuments;
        },
    });
}

export function useUploadStoredDocument(target: StoredDocumentTarget) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (file: File) => {
            if (file.size < 1 || file.size > DOCUMENT_MAX_FILE_SIZE) {
                throw new Error("Choose a file between 1 byte and 10 MB.");
            }
            const contentType = documentContentType(file);
            if (!contentType) throw new Error("This file type is not supported.");

            const signed = await gqlRequest<{
                createStoredDocumentUploadUrl: { uploadUrl: string; objectKey: string };
            }>(
                `mutation CreateStoredDocumentUploadUrl(
                  $target: StoredDocumentTargetInput!
                  $fileName: String!
                  $contentType: String!
                  $fileSize: Int!
                ) {
                  createStoredDocumentUploadUrl(
                    target: $target
                    fileName: $fileName
                    contentType: $contentType
                    fileSize: $fileSize
                  ) { uploadUrl objectKey }
                }`,
                { target, fileName: file.name, contentType, fileSize: file.size },
            );

            const response = await fetch(signed.createStoredDocumentUploadUrl.uploadUrl, {
                method: "PUT",
                headers: {
                    "Content-Type": contentType,
                    "x-amz-server-side-encryption": "AES256",
                },
                body: file,
            });
            if (!response.ok) throw new Error(`S3 upload failed (${response.status}).`);

            const registered = await gqlRequest<{ registerStoredDocument: StoredDocument }>(
                `mutation RegisterStoredDocument(
                  $target: StoredDocumentTargetInput!
                  $objectKey: String!
                  $fileName: String!
                  $contentType: String!
                  $fileSize: Int!
                ) {
                  registerStoredDocument(
                    target: $target
                    objectKey: $objectKey
                    fileName: $fileName
                    contentType: $contentType
                    fileSize: $fileSize
                  ) { id scope fileName contentType fileSize createdAt }
                }`,
                {
                    target,
                    objectKey: signed.createStoredDocumentUploadUrl.objectKey,
                    fileName: file.name,
                    contentType,
                    fileSize: file.size,
                },
            );
            return registered.registerStoredDocument;
        },
        onSuccess: () => invalidateStoredDocuments(queryClient),
    });
}

export function useGetStoredDocumentDownloadUrl() {
    return useMutation({
        mutationFn: async (fileId: string) => {
            const data = await gqlRequest<{ getStoredDocumentDownloadUrl: { downloadUrl: string } }>(
                `mutation GetStoredDocumentDownloadUrl($fileId: ID!) {
                  getStoredDocumentDownloadUrl(fileId: $fileId) { downloadUrl }
                }`,
                { fileId },
            );
            return data.getStoredDocumentDownloadUrl.downloadUrl;
        },
    });
}

export function useRemoveStoredDocument() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (fileId: string) => {
            const data = await gqlRequest<{ removeStoredDocument: boolean }>(
                `mutation RemoveStoredDocument($fileId: ID!) {
                  removeStoredDocument(fileId: $fileId)
                }`,
                { fileId },
            );
            return data.removeStoredDocument;
        },
        onSuccess: () => invalidateStoredDocuments(queryClient),
    });
}

export function useDocumentDepartments(enabled: boolean) {
    return useQuery({
        queryKey: ["documentDepartments"],
        enabled,
        queryFn: async () => {
            const data = await gqlRequest<{
                departments: { items: { id: string; name: string }[] };
            }>(
                `query DocumentDepartments {
                  departments(page: 1, pageSize: 100, isActive: true) {
                    items { id name }
                  }
                }`,
            );
            return data.departments.items;
        },
    });
}

export function useDocumentBusinessUnits(enabled: boolean) {
    return useQuery({
        queryKey: ["documentBusinessUnits"],
        enabled,
        queryFn: async () => {
            const data = await gqlRequest<{
                businessUnits: { items: { id: string; name: string }[] };
            }>(
                `query DocumentBusinessUnits {
                  businessUnits(page: 1, pageSize: 100, isActive: true) {
                    items { id name }
                  }
                }`,
            );
            return data.businessUnits.items;
        },
    });
}

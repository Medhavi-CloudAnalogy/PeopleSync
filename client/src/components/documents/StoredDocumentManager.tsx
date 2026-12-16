"use client";

import { useRef, useState } from "react";
import { Download, FileText, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
    type StoredDocumentTarget,
    useGetStoredDocumentDownloadUrl,
    useRemoveStoredDocument,
    useStoredDocuments,
    useUploadStoredDocument,
} from "@/hooks/documents/useDocuments";
import { formatDate } from "@/components/profile/EmployeeProfileShared";

const FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.txt";

function formatSize(bytes: number) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function errorText(error: unknown, fallback: string) {
    return error instanceof Error ? error.message : fallback;
}

export default function StoredDocumentManager({
    target,
    canManage = false,
    ownerCanManage = false,
    title = "Documents",
}: {
    target?: StoredDocumentTarget;
    canManage?: boolean;
    ownerCanManage?: boolean;
    title?: string;
}) {
    const documents = useStoredDocuments(target);
    const upload = useUploadStoredDocument(target ?? { scope: "COMPANY" });
    const download = useGetStoredDocumentDownloadUrl();
    const remove = useRemoveStoredDocument();
    const [error, setError] = useState<string | null>(null);
    const fileInput = useRef<HTMLInputElement>(null);
    const canUpload = canManage || ownerCanManage;
    const canDelete = canUpload;

    async function uploadFile(file?: File) {
        if (!file) return;
        setError(null);
        try {
            await upload.mutateAsync(file);
        } catch (reason) {
            setError(errorText(reason, "Could not upload this document."));
        }
    }

    async function downloadFile(fileId: string) {
        setError(null);
        try {
            const url = await download.mutateAsync(fileId);
            window.location.assign(url);
        } catch (reason) {
            setError(errorText(reason, "Could not download this document."));
        }
    }

    async function removeFile(fileId: string, fileName: string) {
        if (!window.confirm(`Delete "${fileName}"? This cannot be undone.`)) return;
        setError(null);
        try {
            await remove.mutateAsync(fileId);
        } catch (reason) {
            setError(errorText(reason, "Could not delete this document."));
        }
    }

    return (
        <section className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-lg font-semibold">{title}</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        PDF, image, Word, Excel, or text files up to 10 MB.
                    </p>
                </div>
                {canUpload && (
                    <>
                        <input
                            ref={fileInput}
                            type="file"
                            accept={FILE_ACCEPT}
                            disabled={upload.isPending}
                            onChange={(event) => {
                                void uploadFile(event.currentTarget.files?.[0]);
                                event.currentTarget.value = "";
                            }}
                            className="sr-only"
                            aria-label="Upload a document"
                        />
                        <Button type="button" disabled={upload.isPending} onClick={() => fileInput.current?.click()}>
                            <Upload aria-hidden="true" />{upload.isPending ? "Uploading…" : "Upload document"}
                        </Button>
                    </>
                )}
            </div>

            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            {documents.isError && (
                <p role="alert" className="text-sm text-destructive">
                    {errorText(documents.error, "Could not load documents.")}
                </p>
            )}

            <Card className="gap-0 rounded-lg border border-border bg-card py-0 shadow-none ring-0">
                {documents.isLoading ? (
                    <p className="p-5 text-sm text-muted-foreground">Loading documents…</p>
                ) : documents.data?.length ? (
                    <ul className="divide-y divide-border">
                        {documents.data.map((document) => (
                            <li key={document.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                                <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-sm font-medium">{document.fileName}</p>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {formatSize(document.fileSize)} · {formatDate(document.createdAt) ?? "Date unavailable"}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        disabled={download.isPending}
                                        onClick={() => void downloadFile(document.id)}
                                    >
                                        <Download aria-hidden="true" />Download
                                    </Button>
                                    {canDelete && (
                                        <Button
                                            type="button"
                                            variant="destructive"
                                            size="icon-sm"
                                            aria-label={`Delete ${document.fileName}`}
                                            disabled={remove.isPending}
                                            onClick={() => void removeFile(document.id, document.fileName)}
                                        >
                                            <Trash2 aria-hidden="true" />
                                        </Button>
                                    )}
                                </div>
                            </li>
                        ))}
                    </ul>
                ) : (
                    <div className="flex min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
                        <FileText className="size-8 text-muted-foreground/60" aria-hidden="true" />
                        <p className="text-sm text-muted-foreground">
                            {target ? "No documents have been uploaded here yet." : "Select a document scope to view files."}
                        </p>
                    </div>
                )}
            </Card>
        </section>
    );
}

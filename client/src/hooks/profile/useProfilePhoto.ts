import { useMutation, useQueryClient } from "@tanstack/react-query";
import { gqlRequest, GraphQLRequestError } from "@/lib/graphql-client";

export const PROFILE_PHOTO_TYPES = ["image/jpeg", "image/png"];
export const PROFILE_PHOTO_MAX_MB = 2;
const PROFILE_PHOTO_MAX_BYTES = PROFILE_PHOTO_MAX_MB * 1024 * 1024;

export function validateProfilePhoto(photo: File) {
    if (!PROFILE_PHOTO_TYPES.includes(photo.type) || !photo.size || photo.size > PROFILE_PHOTO_MAX_BYTES) {
        throw new Error(`Choose a JPEG or PNG image up to ${PROFILE_PHOTO_MAX_MB} MB.`);
    }
}

// Keep signed URLs fresh on visible tabs and after returning from the background.
export const profilePhotoRefresh = {
    refetchInterval: 10 * 60_000,
    refetchOnWindowFocus: true,
};

export function useSaveProfilePhoto(employeeId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: async (photo: File | null) => {
            if (!photo) {
                await gqlRequest<{ removeProfilePhoto: boolean }>(`mutation RemoveProfilePhoto { removeProfilePhoto }`);
                return;
            }
            validateProfilePhoto(photo);

            const { createProfilePhotoUploadUrl: upload } = await gqlRequest<{
                createProfilePhotoUploadUrl: { uploadUrl: string; objectKey: string };
            }>(`mutation CreateProfilePhotoUploadUrl($contentType: String!, $fileSize: Int!) {
                createProfilePhotoUploadUrl(contentType: $contentType, fileSize: $fileSize) { uploadUrl objectKey }
            }`, { contentType: photo.type, fileSize: photo.size });

            const response = await fetch(upload.uploadUrl, {
                method: "PUT",
                headers: {
                    "Content-Type": photo.type,
                    "If-None-Match": "*",
                    "x-amz-server-side-encryption": "AES256",
                },
                body: photo,
            });
            if (!response.ok) throw new Error("Could not upload your profile photo. Try again.");

            await gqlRequest<{ registerProfilePhoto: boolean }>(`mutation RegisterProfilePhoto($objectKey: ID!) {
                registerProfilePhoto(objectKey: $objectKey)
            }`, { objectKey: upload.objectKey });
        },
        onSuccess: refreshPhotos,
        onError: async (error) => {
            if (error instanceof GraphQLRequestError && error.code === "CONFLICT") await refreshPhotos();
        },
    });

    async function refreshPhotos() {
        await Promise.all([
            queryClient.invalidateQueries({ queryKey: ["me"] }),
            queryClient.invalidateQueries({ queryKey: ["myProfile"] }),
            queryClient.invalidateQueries({ queryKey: ["employee", employeeId] }),
            queryClient.invalidateQueries({ queryKey: ["directory"] }),
        ]);
    }
}

"use client";

import { useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { PROFILE_PHOTO_TYPES, useSaveProfilePhoto } from "@/hooks/profile/useProfilePhoto";

export function ProfilePhotoControls({ employeeId, hasPhoto }: { employeeId: string; hasPhoto: boolean }) {
    const input = useRef<HTMLInputElement>(null);
    const save = useSaveProfilePhoto(employeeId);

    function changePhoto(photo: File | null) {
        save.mutate(photo, {
            onSuccess: () => toast.success(photo ? "Profile photo updated." : "Profile photo removed."),
            onError: (error) => toast.error(error.message),
        });
    }

    return (
        <div className="mt-3 flex flex-wrap gap-2">
            <input
                ref={input}
                type="file"
                accept={PROFILE_PHOTO_TYPES.join(",")}
                hidden
                onChange={(event) => {
                    const photo = event.currentTarget.files?.[0];
                    event.currentTarget.value = "";
                    if (photo) changePhoto(photo);
                }}
            />
            <Button type="button" size="sm" variant="outline" disabled={save.isPending} onClick={() => input.current?.click()}>
                {save.isPending && save.variables ? "Uploading…" : hasPhoto ? "Change photo" : "Upload photo"}
            </Button>
            {hasPhoto && (
                <Button type="button" size="sm" variant="ghost" disabled={save.isPending} onClick={() => changePhoto(null)}>
                    {save.isPending && save.variables === null ? "Removing…" : "Remove photo"}
                </Button>
            )}
        </div>
    );
}

"use client";

import Image from "next/image";
import { Camera, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
    Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
    PROFILE_PHOTO_MAX_MB, PROFILE_PHOTO_TYPES, useSaveProfilePhoto, validateProfilePhoto,
} from "@/hooks/profile/useProfilePhoto";

export function ProfilePhotoControls({ employeeId, hasPhoto, photoUrl, initials, children }: {
    employeeId: string;
    hasPhoto: boolean;
    photoUrl?: string | null;
    initials: string;
    children: ReactNode;
}) {
    const input = useRef<HTMLInputElement>(null);
    const save = useSaveProfilePhoto(employeeId);
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState<{ file: File; url: string } | null>();
    const [error, setError] = useState<string>();
    const draftUrl = draft?.url;
    const previewUrl = draft === null ? undefined : draftUrl ?? photoUrl;

    useEffect(() => {
        if (draftUrl) return () => URL.revokeObjectURL(draftUrl);
    }, [draftUrl]);

    function setDialogOpen(nextOpen: boolean) {
        setOpen(nextOpen);
        if (!nextOpen) {
            setDraft(undefined);
            setError(undefined);
        }
    }

    function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (!file) return;

        try {
            validateProfilePhoto(file);
            setDraft({ file, url: URL.createObjectURL(file) });
            setError(undefined);
        } catch (error) {
            setDraft(undefined);
            setError(error instanceof Error ? error.message : "Could not preview this image.");
        }
    }

    function savePhoto() {
        if (draft === undefined || save.isPending) return;

        setError(undefined);
        save.mutate(draft?.file ?? null, {
            onSuccess: () => {
                setDialogOpen(false);
                toast.success(draft ? "Profile photo updated." : "Profile photo removed.");
            },
            onError: (error) => setError(error.message),
        });
    }

    return (
        <Dialog open={open} onOpenChange={(nextOpen) => { if (!save.isPending) setDialogOpen(nextOpen); }}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    aria-label={hasPhoto ? "Edit profile picture" : "Upload profile picture"}
                    className="group relative shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                    {children}
                    <span aria-hidden="true" className="pointer-events-none absolute inset-1 flex flex-col items-center justify-center gap-1 rounded-full bg-black/60 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-sm">
                        <Camera className="size-6 sm:size-8" />
                        {hasPhoto ? "Edit image" : "Upload photo"}
                    </span>
                    <span aria-hidden="true" className="pointer-events-none absolute right-0 bottom-0 grid size-8 place-items-center rounded-full border border-border bg-card text-card-foreground shadow-sm group-focus-visible:opacity-0 [@media(hover:hover)]:hidden">
                        <Camera className="size-4" />
                    </span>
                </button>
            </DialogTrigger>
            <DialogContent showCloseButton={false} className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto bg-card p-0 text-card-foreground sm:max-w-3xl">
                <DialogHeader className="flex-row items-center justify-between border-b border-border px-5 py-4 sm:px-6">
                    <DialogTitle className="text-lg sm:text-xl">Update profile picture</DialogTitle>
                    <DialogClose asChild>
                        <Button type="button" variant="ghost" size="icon-sm" aria-label="Close" disabled={save.isPending}>
                            <X />
                        </Button>
                    </DialogClose>
                </DialogHeader>

                <div className="px-5 py-5 sm:px-6 sm:py-6">
                    <input ref={input} type="file" accept={PROFILE_PHOTO_TYPES.join(",")} hidden onChange={selectPhoto} />
                    <Button type="button" variant="link" className="h-auto px-0" disabled={save.isPending} onClick={() => input.current?.click()}>
                        Upload from computer
                    </Button>
                    <DialogDescription className="mt-1">JPEG or PNG, up to {PROFILE_PHOTO_MAX_MB} MB</DialogDescription>
                    <div className="relative mt-4 grid aspect-square w-full max-w-64 place-items-center overflow-hidden rounded-lg bg-muted">
                        {previewUrl ? (
                            <Image src={previewUrl} alt={draft ? "Selected profile picture" : "Current profile picture"} fill unoptimized referrerPolicy="no-referrer" className="object-contain" />
                        ) : (
                            <span className="text-4xl font-semibold text-muted-foreground" aria-label="Initials">{initials}</span>
                        )}
                    </div>
                    {draft === null && <p className="mt-3 text-sm text-muted-foreground">Save to remove your profile picture.</p>}
                    {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
                </div>

                <DialogFooter className="mx-0 mb-0 flex-row flex-wrap items-center justify-end gap-2 px-5 py-4 sm:px-6">
                    {hasPhoto && draft !== null && (
                        <Button type="button" variant="ghost" className="mr-auto text-destructive" disabled={save.isPending} onClick={() => { setDraft(null); setError(undefined); }}>
                            Remove photo
                        </Button>
                    )}
                    <DialogClose asChild>
                        <Button type="button" variant="outline" disabled={save.isPending}>Cancel</Button>
                    </DialogClose>
                    <Button type="button" disabled={draft === undefined || save.isPending} onClick={savePhoto}>
                        {save.isPending ? "Saving…" : "Save"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

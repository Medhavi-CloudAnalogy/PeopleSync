"use client";

import { useState } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
    EmployeeProfileDetails,
    UpdateMyProfileInput,
    useUpdateEmployeeProfile,
    useUpdateMyProfile,
} from "@/hooks/employees/useEmployees";

type AboutField = "professionalSummary" | "whatILoveAboutJob" | "interestsAndHobbies";

const SECTIONS: { field: AboutField; title: string; placeholder: string }[] = [
    {
        field: "professionalSummary",
        title: "About",
        placeholder: "Write a short introduction about yourself.",
    },
    {
        field: "whatILoveAboutJob",
        title: "What I love about my job?",
        placeholder: "Share what you enjoy about your work.",
    },
    {
        field: "interestsAndHobbies",
        title: "My interests and hobbies",
        placeholder: "Share your interests and hobbies.",
    },
];

function updateInput(field: AboutField, value: string): UpdateMyProfileInput {
    switch (field) {
        case "professionalSummary":
            return { professionalSummary: value };
        case "whatILoveAboutJob":
            return { whatILoveAboutJob: value };
        case "interestsAndHobbies":
            return { interestsAndHobbies: value };
    }
}

function EditableAboutSection({
    field,
    title,
    placeholder,
    value,
    editable,
    targetEmployeeId,
}: {
    field: AboutField;
    title: string;
    placeholder: string;
    value: string | null;
    editable: boolean;
    targetEmployeeId?: string;
}) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState(value ?? "");
    const updateMyProfile = useUpdateMyProfile();
    const updateEmployeeProfile = useUpdateEmployeeProfile(targetEmployeeId ?? "");
    const update = targetEmployeeId ? updateEmployeeProfile : updateMyProfile;

    function save(event: React.FormEvent) {
        event.preventDefault();
        update.mutate(updateInput(field, draft), {
            onSuccess: () => setEditing(false),
        });
    }

    function cancel() {
        setDraft(value ?? "");
        setEditing(false);
        update.reset();
    }

    return (
        <section className="space-y-2">
            <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold">{title}</h2>
                {editable && !editing && (
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${title}`}
                        title={`Edit ${title}`}
                        onClick={() => {
                            setDraft(value ?? "");
                            update.reset();
                            setEditing(true);
                        }}
                    >
                        <Pencil className="size-4" aria-hidden="true" />
                    </Button>
                )}
            </div>
            {editing ? (
                <form onSubmit={save} className="space-y-3">
                    <Textarea
                        autoFocus
                        aria-label={title}
                        maxLength={2000}
                        rows={4}
                        placeholder={placeholder}
                        value={draft}
                        onChange={(event) => setDraft(event.target.value)}
                    />
                    {update.isError && (
                        <p role="alert" className="text-sm text-destructive">
                            {update.error instanceof Error ? update.error.message : "Could not save this section."}
                        </p>
                    )}
                    <div className="flex gap-2">
                        <Button type="submit" size="sm" disabled={update.isPending}>
                            <Check className="size-4" aria-hidden="true" />
                            {update.isPending ? "Saving..." : "Save"}
                        </Button>
                        <Button type="button" variant="outline" size="sm" onClick={cancel} disabled={update.isPending}>
                            <X className="size-4" aria-hidden="true" />
                            Cancel
                        </Button>
                    </div>
                </form>
            ) : (
                <p className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                    {value || <span className="italic">No details added yet.</span>}
                </p>
            )}
        </section>
    );
}

export function EditableAboutSections({
    profile,
    editable = false,
    targetEmployeeId,
}: {
    profile: Pick<EmployeeProfileDetails, AboutField>;
    editable?: boolean;
    targetEmployeeId?: string;
}) {
    return (
        <Card className="gap-0 rounded-lg border border-border bg-card py-0 shadow-none ring-0">
            <CardContent className="space-y-5 px-4 py-4 sm:px-5">
                {SECTIONS.map((section) => (
                    <EditableAboutSection
                        key={section.field}
                        {...section}
                        value={profile[section.field]}
                        editable={editable}
                        targetEmployeeId={targetEmployeeId}
                    />
                ))}
            </CardContent>
        </Card>
    );
}

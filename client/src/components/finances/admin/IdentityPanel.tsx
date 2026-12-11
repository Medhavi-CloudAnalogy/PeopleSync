"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  useSetIdentityDocument,
  type IdentityDocumentInput,
} from "@/hooks/finances/useEmployeeFinance";
import type { IdentityDocument, IdentitySlot } from "@/hooks/finances/useFinances";
import { DOCUMENT_LABEL, formatDate } from "@/lib/finances";
import { FormError, PanelHeader } from "./shared";

const SLOTS: { slot: IdentitySlot; title: string; type: IdentityDocument["type"]; hint: string }[] = [
  { slot: "PAN", title: "PAN card", type: "PAN", hint: "Used for tax deduction." },
  { slot: "PHOTO_ID", title: "Photo ID", type: "AADHAAR", hint: "Aadhaar card used as photo ID." },
  { slot: "ADDRESS_PROOF", title: "Address proof", type: "AADHAAR", hint: "Aadhaar card used as address proof." },
];

type FormState = {
  number: string;
  nameOnDocument: string;
  dateOfBirth: string;
  parentName: string;
  address: string;
  gender: "" | "MALE" | "FEMALE" | "OTHER";
  enrollmentNumber: string;
  verified: boolean;
};

const fromDoc = (d: IdentityDocument | undefined): FormState => ({
  number: d?.fullNumber ?? "",
  nameOnDocument: d?.nameOnDocument ?? "",
  dateOfBirth: d?.dateOfBirth ?? "",
  parentName: d?.parentName ?? "",
  address: d?.address ?? "",
  gender: d?.gender ?? "",
  enrollmentNumber: d?.enrollmentNumber ?? "",
  verified: d?.verified ?? false,
});

const blankToNull = (v: string) => (v.trim() === "" ? null : v.trim());

export function toIdentityInput(slot: IdentitySlot, type: IdentityDocument["type"], f: FormState): IdentityDocumentInput {
  const isPan = type === "PAN";
  return {
    slot,
    type,
    number: f.number,
    nameOnDocument: f.nameOnDocument,
    dateOfBirth: blankToNull(f.dateOfBirth),
    parentName: isPan ? blankToNull(f.parentName) : null,
    address: isPan ? null : blankToNull(f.address),
    gender: isPan ? null : f.gender || null,
    enrollmentNumber: isPan ? null : blankToNull(f.enrollmentNumber),
    verified: f.verified,
  };
}

function DocumentDialog({
  employeeId,
  slot,
  title,
  type,
  doc,
  onClose,
}: {
  employeeId: string;
  slot: IdentitySlot;
  title: string;
  type: IdentityDocument["type"];
  doc: IdentityDocument | undefined;
  onClose: () => void;
}) {
  const [form, setForm] = useState(() => fromDoc(doc));
  const save = useSetIdentityDocument(employeeId);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const isPan = type === "PAN";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    save.mutate(toIdentityInput(slot, type, form), {
      onSuccess: () => {
        toast.success(`${title} saved.`);
        onClose();
      },
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{doc ? "Update" : "Add"} {title.toLowerCase()}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="id-number">{isPan ? "PAN" : "Aadhaar number"}</Label>
            <Input
              id="id-number"
              required
              placeholder={isPan ? "ABCDE1234F" : "12 digits"}
              value={form.number}
              onChange={(e) => set("number", e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="id-name">Name on document</Label>
            <Input id="id-name" required maxLength={100} value={form.nameOnDocument} onChange={(e) => set("nameOnDocument", e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="id-dob">Date of birth</Label>
            <Input id="id-dob" type="date" value={form.dateOfBirth} onChange={(e) => set("dateOfBirth", e.target.value)} />
          </div>
          {isPan ? (
            <div className="space-y-2">
              <Label htmlFor="id-parent">Parent&apos;s name</Label>
              <Input id="id-parent" maxLength={100} value={form.parentName} onChange={(e) => set("parentName", e.target.value)} />
            </div>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="id-enrol">Enrollment number</Label>
                <Input id="id-enrol" maxLength={30} value={form.enrollmentNumber} onChange={(e) => set("enrollmentNumber", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="id-address">Address</Label>
                <Input id="id-address" maxLength={300} value={form.address} onChange={(e) => set("address", e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="id-gender">Gender</Label>
                <NativeSelect id="id-gender" className="w-full" value={form.gender} onChange={(e) => set("gender", e.target.value as FormState["gender"])}>
                  <option value="">Not specified</option>
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                  <option value="OTHER">Other</option>
                </NativeSelect>
              </div>
            </>
          )}
          <div className="flex items-start gap-2 text-sm">
            <input
              id="id-verified"
              type="checkbox"
              className="mt-1"
              aria-describedby="id-verified-hint"
              checked={form.verified}
              onChange={(e) => set("verified", e.target.checked)}
            />
            <div>
              <label htmlFor="id-verified">Mark as verified</label>
              <p id="id-verified-hint" className="text-xs text-muted-foreground">
                Saving without this ticked clears any earlier verification.
              </p>
            </div>
          </div>
          <FormError error={save.error} />
          <Button type="submit" className="w-full" disabled={save.isPending}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function IdentityPanel({ employeeId, documents }: { employeeId: string; documents: IdentityDocument[] }) {
  const [editing, setEditing] = useState<(typeof SLOTS)[number] | null>(null);

  return (
    <div className="space-y-5">
      <PanelHeader title="Identity documents" description="Numbers are stored encrypted. The employee sees them masked." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {SLOTS.map((s) => {
          const doc = documents.find((d) => d.slot === s.slot);
          return (
            <section key={s.slot} aria-label={s.title} className="flex flex-col gap-3 rounded-md border border-border p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{s.title}</h3>
                  <p className="text-xs text-muted-foreground">{s.hint}</p>
                </div>
                {doc && (
                  <span
                    className={
                      doc.verified
                        ? "rounded-sm bg-emerald-500 px-1.5 py-px text-[10px] font-bold uppercase text-white"
                        : "rounded-sm bg-muted px-1.5 py-px text-[10px] font-bold uppercase text-muted-foreground"
                    }
                  >
                    {doc.verified ? "Verified" : "Unverified"}
                  </span>
                )}
              </div>
              {doc ? (
                <dl className="space-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">{DOCUMENT_LABEL[doc.type]} number</dt>
                    <dd className="font-medium">{doc.maskedNumber}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Name</dt>
                    <dd className="font-medium">{doc.nameOnDocument}</dd>
                  </div>
                  {doc.dateOfBirth && (
                    <div>
                      <dt className="text-xs text-muted-foreground">Date of birth</dt>
                      <dd className="font-medium">{formatDate(doc.dateOfBirth)}</dd>
                    </div>
                  )}
                </dl>
              ) : (
                <p className="text-sm text-muted-foreground">Not on file.</p>
              )}
              <Button type="button" variant="outline" size="sm" className="mt-auto self-start" onClick={() => setEditing(s)}>
                {doc ? "Update" : "Add"} {s.title.toLowerCase()}
              </Button>
            </section>
          );
        })}
      </div>

      {editing && (
        <DocumentDialog
          key={editing.slot}
          employeeId={employeeId}
          slot={editing.slot}
          title={editing.title}
          type={editing.type}
          doc={documents.find((d) => d.slot === editing.slot)}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

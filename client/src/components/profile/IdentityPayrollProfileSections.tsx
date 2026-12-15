"use client";

import { useState } from "react";
import { Download, Eye, EyeOff, FileUp, ShieldCheck, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import RoleGate from "@/components/auth/RoleGate";
import { HR_ROLES } from "@/lib/roles";
import {
    type Employee,
    type IdentityDocument,
    type IdentityDocumentSlot,
    type PayrollProfileInput,
    useCreateIdentityDocumentUploadUrl,
    useGetIdentityDocumentDownloadUrl,
    useRegisterIdentityDocumentFile,
    useRemoveIdentityDocumentFile,
    useSaveIdentityDocument,
    useUpsertPayrollProfile,
    useVerifyIdentityDocument,
} from "@/hooks/employees/useEmployees";
import { useMe } from "@/hooks/auth/useMe";
import { EmptyProfileState, formatDate, ProfileCard } from "./EmployeeProfileShared";

const IDENTITY_SLOTS: { slot: IdentityDocumentSlot; title: string; type: "PAN" | "AADHAAR" }[] = [
    { slot: "PHOTO_ID", title: "Photo ID", type: "AADHAAR" },
    { slot: "PAN", title: "PAN Card", type: "PAN" },
    { slot: "ADDRESS_PROOF", title: "Address Proof", type: "AADHAAR" },
];
const PAYMENT_MODES = ["BANK_TRANSFER", "CHEQUE", "CASH"] as const;
const PAY_CYCLES = ["MONTHLY", "BIWEEKLY", "WEEKLY"] as const;
const TAX_REGIMES = ["NEW", "OLD"] as const;

function selectedOption<T extends string>(value: string, options: readonly T[]) {
    return options.find((option) => option === value);
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="min-w-0">
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</dt>
            <dd className="mt-1 break-words text-sm font-medium">{value || <span className="font-normal text-muted-foreground">Not on file</span>}</dd>
        </div>
    );
}

function SensitiveValue({ value, fallback }: { value: string | null; fallback: string }) {
    const [revealed, setRevealed] = useState(false);
    if (!value) return <span className="text-muted-foreground">{fallback}</span>;

    const alreadyMasked = value.startsWith("••••");
    const masked = alreadyMasked ? value : `•••• ${value.slice(-4)}`;
    return (
        <span className="inline-flex items-center gap-2">
            {revealed && !alreadyMasked ? value : masked}
            {!alreadyMasked && (
                <button
                    type="button"
                    aria-label={revealed ? "Hide number" : "Reveal number"}
                    onClick={() => setRevealed((current) => !current)}
                    className="text-muted-foreground hover:text-foreground"
                >
                    {revealed ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                </button>
            )}
        </span>
    );
}

function IdentityDocumentEditor({
    employeeId,
    slot,
    title,
    type,
    document,
}: {
    employeeId: string;
    slot: IdentityDocumentSlot;
    title: string;
    type: "PAN" | "AADHAAR";
    document: IdentityDocument | undefined;
}) {
    const [open, setOpen] = useState(false);
    const [number, setNumber] = useState("");
    const [nameOnDocument, setNameOnDocument] = useState("");
    const [dateOfBirth, setDateOfBirth] = useState("");
    const [parentName, setParentName] = useState("");
    const [address, setAddress] = useState("");
    const [gender, setGender] = useState("");
    const [enrollmentNumber, setEnrollmentNumber] = useState("");
    const [uploadError, setUploadError] = useState<string | null>(null);
    const [downloadError, setDownloadError] = useState<string | null>(null);
    const save = useSaveIdentityDocument(employeeId);
    const verify = useVerifyIdentityDocument(employeeId);
    const createUpload = useCreateIdentityDocumentUploadUrl();
    const registerFile = useRegisterIdentityDocumentFile(employeeId);
    const downloadFile = useGetIdentityDocumentDownloadUrl();
    const removeFile = useRemoveIdentityDocumentFile(employeeId);

    function resetDraft() {
        setNumber(document?.number ?? "");
        setNameOnDocument(document?.nameOnDocument ?? "");
        setDateOfBirth(document?.dateOfBirth?.slice(0, 10) ?? "");
        setParentName(document?.parentName ?? "");
        setAddress(document?.address ?? "");
        setGender(document?.gender ?? "");
        setEnrollmentNumber(document?.enrollmentNumber ?? "");
        setUploadError(null);
        setDownloadError(null);
    }

    function handleOpenChange(value: boolean) {
        setOpen(value);
        save.reset();
        if (value) resetDraft();
    }

    function handleSave(event: React.FormEvent) {
        event.preventDefault();
        save.mutate({
            slot,
            type,
            ...(number.trim() && { number: number.trim() }),
            nameOnDocument: nameOnDocument.trim(),
            dateOfBirth: dateOfBirth || null,
            parentName: parentName || null,
            address: address || null,
            gender: gender === "MALE" || gender === "FEMALE" || gender === "OTHER" ? gender : null,
            enrollmentNumber: enrollmentNumber || null,
        }, { onSuccess: () => setOpen(false) });
    }

    async function upload(file: File) {
        setUploadError(null);
        try {
            if (!document) throw new Error("Save the identity record before uploading a file.");
            const signed = await createUpload.mutateAsync({
                documentId: document.id,
                fileName: file.name,
                contentType: file.type,
                fileSize: file.size,
            });
            const response = await fetch(signed.createIdentityDocumentUploadUrl.uploadUrl, {
                method: "PUT",
                headers: {
                    "Content-Type": file.type,
                    "x-amz-server-side-encryption": "AES256",
                },
                body: file,
            });
            if (!response.ok) {
                throw new Error(`S3 upload failed (${response.status})`);
            }
            await registerFile.mutateAsync({
                documentId: document.id,
                objectKey: signed.createIdentityDocumentUploadUrl.objectKey,
                fileName: file.name,
                contentType: file.type,
                fileSize: file.size,
            });
        } catch (error) {
            setUploadError(error instanceof Error ? error.message : "Could not upload this file.");
        }
    }

    async function download(fileId: string) {
        setDownloadError(null);
        try {
            const result = await downloadFile.mutateAsync(fileId);
            window.location.assign(result.getIdentityDocumentDownloadUrl.downloadUrl);
        } catch (error) {
            setDownloadError(error instanceof Error ? error.message : "Could not download this file.");
        }
    }

    return (
        <section className="space-y-3 border-t border-border pt-4 first:border-t-0 first:pt-0">
            <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold">{title}</h3>
                <RoleGate allow={HR_ROLES}>
                    <Dialog open={open} onOpenChange={handleOpenChange}>
                        <DialogTrigger asChild>
                            <Button variant="ghost" size="sm" aria-label={`${document ? "Edit" : "Add"} ${title}`} className="text-primary">
                                {document ? "Edit" : "Add"}
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
                            <DialogHeader className="-mx-4 -mt-4 border-b border-border px-6 py-4">
                                <DialogTitle>{document ? `Edit ${title}` : `Add ${title}`}</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleSave} className="space-y-4">
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <div className="space-y-2">
                                        <Label htmlFor={`identity-number-${slot}`}>{type === "PAN" ? "PAN number" : "Aadhaar number"} <span className="text-destructive">*</span></Label>
                                        <Input
                                            id={`identity-number-${slot}`}
                                            required
                                            maxLength={type === "PAN" ? 10 : 12}
                                            value={number}
                                            onChange={(event) => setNumber(event.target.value.toUpperCase())}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor={`identity-name-${slot}`}>Name on document <span className="text-destructive">*</span></Label>
                                        <Input id={`identity-name-${slot}`} required value={nameOnDocument} onChange={(event) => setNameOnDocument(event.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor={`identity-dob-${slot}`}>Date of birth</Label>
                                        <Input id={`identity-dob-${slot}`} type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor={`identity-parent-${slot}`}>Parent name</Label>
                                        <Input id={`identity-parent-${slot}`} value={parentName} onChange={(event) => setParentName(event.target.value)} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor={`identity-gender-${slot}`}>Gender</Label>
                                        <NativeSelect id={`identity-gender-${slot}`} value={gender} onChange={(event) => setGender(event.target.value)} className="w-full">
                                            <option value="">Not specified</option>
                                            <option value="MALE">Male</option>
                                            <option value="FEMALE">Female</option>
                                            <option value="OTHER">Other</option>
                                        </NativeSelect>
                                    </div>
                                    {type === "AADHAAR" && (
                                        <div className="space-y-2">
                                            <Label htmlFor={`identity-enrollment-${slot}`}>Enrollment number</Label>
                                            <Input id={`identity-enrollment-${slot}`} value={enrollmentNumber} onChange={(event) => setEnrollmentNumber(event.target.value)} />
                                        </div>
                                    )}
                                    <div className="space-y-2 sm:col-span-2">
                                        <Label htmlFor={`identity-address-${slot}`}>Address on document</Label>
                                        <Textarea id={`identity-address-${slot}`} value={address} onChange={(event) => setAddress(event.target.value)} />
                                    </div>
                                </div>
                                {save.isError && <p role="alert" className="text-sm text-destructive">{save.error instanceof Error ? save.error.message : "Could not save this identity document."}</p>}
                                <div className="-mx-4 -mb-4 flex justify-end gap-2 border-t border-border bg-background p-4">
                                    <Button type="button" variant="outline" onClick={() => handleOpenChange(false)} disabled={save.isPending}>Cancel</Button>
                                    <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving..." : "Update"}</Button>
                                </div>
                            </form>

                            {document && (
                                <section className="space-y-3 border-t border-border pt-4">
                                    <h3 className="text-sm font-semibold">Supporting files</h3>
                                    <ul className="space-y-2">
                                        {document.files.map((file) => (
                                            <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-2 text-sm">
                                                <span className="min-w-0 flex-1 truncate">{file.fileName}</span>
                                                <span className="text-xs text-muted-foreground">{Math.ceil(file.fileSize / 1024)} KB</span>
                                                <Button type="button" variant="ghost" size="icon" aria-label={`Download ${file.fileName}`} onClick={() => void download(file.id)} disabled={downloadFile.isPending}>
                                                    <Download className="size-4" aria-hidden="true" />
                                                </Button>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    aria-label={`Remove ${file.fileName}`}
                                                    onClick={() => {
                                                        if (window.confirm(`Permanently remove ${file.fileName}?`)) {
                                                            removeFile.mutate(file.id);
                                                        }
                                                    }}
                                                    disabled={removeFile.isPending}
                                                >
                                                    <Trash2 className="size-4" aria-hidden="true" />
                                                </Button>
                                            </li>
                                        ))}
                                    </ul>
                                    <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border p-3 text-sm text-muted-foreground hover:bg-muted">
                                        <FileUp className="size-4" aria-hidden="true" />
                                        {createUpload.isPending || registerFile.isPending ? "Uploading..." : "Upload PDF, JPEG, or PNG (max 10 MB)"}
                                        <input
                                            type="file"
                                            accept="application/pdf,image/jpeg,image/png"
                                            className="sr-only"
                                            disabled={createUpload.isPending || registerFile.isPending}
                                            onChange={(event) => {
                                                const file = event.target.files?.[0];
                                                if (file) void upload(file);
                                                event.target.value = "";
                                            }}
                                        />
                                    </label>
                                    {uploadError && <p role="alert" className="text-sm text-destructive">{uploadError}</p>}
                                    {removeFile.isError && <p role="alert" className="text-sm text-destructive">{removeFile.error instanceof Error ? removeFile.error.message : "Could not remove this file."}</p>}
                                </section>
                            )}
                        </DialogContent>
                    </Dialog>
                </RoleGate>
            </div>
            {!document ? (
                <p className="text-sm text-muted-foreground">No document on file.</p>
            ) : (
                <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-medium">{document.type === "PAN" ? "PAN Card" : "Aadhaar Card"}</span>
                        {document.verified ? <Badge variant="secondary"><ShieldCheck className="mr-1 size-3" />Verified</Badge> : <Badge variant="outline">Not verified</Badge>}
                        {document.files.length > 0 && <span className="text-xs text-muted-foreground">{document.files.length} file{document.files.length === 1 ? "" : "s"}</span>}
                    </div>
                    <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <Detail label={type === "PAN" ? "PAN number" : "Aadhaar number"} value={<SensitiveValue value={document.number} fallback={`•••• ${document.numberLast4}`} />} />
                        <Detail label="Name" value={document.nameOnDocument} />
                        <Detail label="Date of birth" value={formatDate(document.dateOfBirth)} />
                        <Detail label="Parent name" value={document.parentName} />
                        <Detail label="Address" value={document.address} />
                        <Detail label="Gender" value={document.gender?.toLowerCase()} />
                        {document.enrollmentNumber && <Detail label="Enrollment number" value={document.enrollmentNumber} />}
                    </dl>
                    <div className="flex flex-wrap gap-2">
                        {document.files.map((file) => (
                            <Button key={file.id} type="button" variant="outline" size="sm" onClick={() => void download(file.id)} disabled={downloadFile.isPending}>
                                <Download className="mr-2 size-4" aria-hidden="true" />
                                {file.fileName}
                            </Button>
                        ))}
                        <RoleGate allow={HR_ROLES}>
                            <Button
                                type="button"
                                variant={document.verified ? "outline" : "secondary"}
                                size="sm"
                                onClick={() => verify.mutate({ id: document.id, verified: !document.verified })}
                                disabled={verify.isPending}
                            >
                                {verify.isPending ? "Saving..." : document.verified ? "Revoke verification" : "Verify"}
                            </Button>
                        </RoleGate>
                    </div>
                    {verify.isError && <p role="alert" className="text-sm text-destructive">{verify.error instanceof Error ? verify.error.message : "Could not update verification."}</p>}
                    {downloadError && <p role="alert" className="text-sm text-destructive">{downloadError}</p>}
                </div>
            )}
        </section>
    );
}

function PayrollEditor({ employee }: { employee: Employee }) {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState<PayrollProfileInput>({
        paymentMode: employee.payrollProfile?.paymentMode ?? "BANK_TRANSFER",
        bankBranch: employee.payrollProfile?.bankBranch ?? "",
        payCycle: employee.payrollProfile?.payCycle ?? "MONTHLY",
        taxRegime: employee.payrollProfile?.taxRegime ?? "NEW",
        pfEnabled: employee.payrollProfile?.pfEnabled ?? false,
        pfNumber: employee.payrollProfile?.pfNumber ?? "",
        uan: employee.payrollProfile?.uan ?? "",
        pfJoinedAt: employee.payrollProfile?.pfJoinedAt?.slice(0, 10) ?? "",
        pfAccountName: employee.payrollProfile?.pfAccountName ?? "",
        esiEligible: employee.payrollProfile?.esiEligible ?? false,
        esiNumber: employee.payrollProfile?.esiNumber ?? "",
        lwfEnabled: employee.payrollProfile?.lwfEnabled ?? false,
    });
    const save = useUpsertPayrollProfile(employee.id);
    const payroll = employee.payrollProfile;
    const { data: me } = useMe();
    const canReveal = me ? HR_ROLES.includes(me.role) : false;

    function resetDraft() {
        setForm({
            paymentMode: payroll?.paymentMode ?? "BANK_TRANSFER",
            bankBranch: payroll?.bankBranch ?? "",
            payCycle: payroll?.payCycle ?? "MONTHLY",
            taxRegime: payroll?.taxRegime ?? "NEW",
            pfEnabled: payroll?.pfEnabled ?? false,
            pfNumber: payroll?.pfNumber ?? "",
            uan: payroll?.uan ?? "",
            pfJoinedAt: payroll?.pfJoinedAt?.slice(0, 10) ?? "",
            pfAccountName: payroll?.pfAccountName ?? "",
            esiEligible: payroll?.esiEligible ?? false,
            esiNumber: payroll?.esiNumber ?? "",
            lwfEnabled: payroll?.lwfEnabled ?? false,
        });
    }

    function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        save.mutate({
            ...form,
            bankBranch: form.bankBranch || null,
            pfNumber: form.pfNumber || null,
            uan: form.uan || null,
            pfJoinedAt: form.pfJoinedAt || null,
            pfAccountName: form.pfAccountName || null,
            esiNumber: form.esiNumber || null,
        }, { onSuccess: () => setOpen(false) });
    }

    return (
        <ProfileCard
            title="Payroll"
            action={(
                <RoleGate allow={HR_ROLES}>
                    <Dialog
                        open={open}
                        onOpenChange={(value) => {
                            setOpen(value);
                            save.reset();
                            if (value) resetDraft();
                        }}
                    >
                        <DialogTrigger asChild><Button variant="ghost" size="sm" className="text-primary">{payroll ? "Edit" : "Add"}</Button></DialogTrigger>
                        <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
                            <DialogHeader className="-mx-4 -mt-4 border-b border-border px-6 py-4">
                                <DialogTitle>{payroll ? "Edit payroll profile" : "Add payroll profile"}</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="space-y-2 text-sm">
                                        <span>Payment mode</span>
                                        <NativeSelect value={form.paymentMode} onChange={(event) => {
                                            const paymentMode = selectedOption(event.target.value, PAYMENT_MODES);
                                            if (paymentMode) setForm((current) => ({ ...current, paymentMode }));
                                        }} className="w-full">
                                            <option value="BANK_TRANSFER">Bank transfer</option>
                                            <option value="CHEQUE">Cheque</option>
                                            <option value="CASH">Cash</option>
                                        </NativeSelect>
                                    </label>
                                    <label className="space-y-2 text-sm">
                                        <span>Pay cycle</span>
                                        <NativeSelect value={form.payCycle} onChange={(event) => {
                                            const payCycle = selectedOption(event.target.value, PAY_CYCLES);
                                            if (payCycle) setForm((current) => ({ ...current, payCycle }));
                                        }} className="w-full">
                                            <option value="MONTHLY">Monthly</option>
                                            <option value="BIWEEKLY">Biweekly</option>
                                            <option value="WEEKLY">Weekly</option>
                                        </NativeSelect>
                                    </label>
                                    <label className="space-y-2 text-sm">
                                        <span>Tax regime</span>
                                        <NativeSelect value={form.taxRegime} onChange={(event) => {
                                            const taxRegime = selectedOption(event.target.value, TAX_REGIMES);
                                            if (taxRegime) setForm((current) => ({ ...current, taxRegime }));
                                        }} className="w-full">
                                            <option value="NEW">New</option>
                                            <option value="OLD">Old</option>
                                        </NativeSelect>
                                    </label>
                                    <label className="space-y-2 text-sm">
                                        <span>Bank branch</span>
                                        <Input value={form.bankBranch ?? ""} onChange={(event) => setForm((current) => ({ ...current, bankBranch: event.target.value }))} />
                                    </label>
                                </div>
                                <fieldset className="space-y-3 rounded-md border border-border p-3">
                                    <legend className="px-1 text-sm font-semibold">Provident fund</legend>
                                    <label className="flex items-center gap-2 text-sm">
                                        <input type="checkbox" checked={form.pfEnabled ?? false} onChange={(event) => setForm((current) => ({ ...current, pfEnabled: event.target.checked }))} />
                                        PF enabled
                                    </label>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Input aria-label="PF account name" placeholder="PF account name" value={form.pfAccountName ?? ""} onChange={(event) => setForm((current) => ({ ...current, pfAccountName: event.target.value }))} />
                                        <Input aria-label="PF number" placeholder="PF number" value={form.pfNumber ?? ""} onChange={(event) => setForm((current) => ({ ...current, pfNumber: event.target.value }))} />
                                        <Input aria-label="UAN" placeholder="UAN" value={form.uan ?? ""} onChange={(event) => setForm((current) => ({ ...current, uan: event.target.value }))} />
                                        <Input aria-label="PF joined date" type="date" value={form.pfJoinedAt ?? ""} onChange={(event) => setForm((current) => ({ ...current, pfJoinedAt: event.target.value }))} />
                                    </div>
                                </fieldset>
                                <fieldset className="space-y-3 rounded-md border border-border p-3">
                                    <legend className="px-1 text-sm font-semibold">Employee State Insurance</legend>
                                    <label className="flex items-center gap-2 text-sm">
                                        <input type="checkbox" checked={form.esiEligible ?? false} onChange={(event) => setForm((current) => ({ ...current, esiEligible: event.target.checked }))} />
                                        ESI eligible
                                    </label>
                                    <Input aria-label="ESI number" placeholder="ESI number" value={form.esiNumber ?? ""} onChange={(event) => setForm((current) => ({ ...current, esiNumber: event.target.value }))} />
                                </fieldset>
                                <label className="flex items-center gap-2 text-sm">
                                    <input type="checkbox" checked={form.lwfEnabled ?? false} onChange={(event) => setForm((current) => ({ ...current, lwfEnabled: event.target.checked }))} />
                                    Labour Welfare Fund enabled
                                </label>
                                {save.isError && <p role="alert" className="text-sm text-destructive">{save.error instanceof Error ? save.error.message : "Could not update payroll."}</p>}
                                <div className="-mx-4 -mb-4 flex justify-end gap-2 border-t border-border bg-background p-4">
                                    <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={save.isPending}>Cancel</Button>
                                    <Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving..." : "Update"}</Button>
                                </div>
                            </form>
                        </DialogContent>
                    </Dialog>
                </RoleGate>
            )}
        >
            {!payroll ? (
                <EmptyProfileState>Payroll details have not been added.</EmptyProfileState>
            ) : (
                <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Detail label="Payment mode" value={payroll.paymentMode.replaceAll("_", " ")} />
                    <Detail label="Bank branch" value={payroll.bankBranch} />
                    <Detail label="Pay cycle" value={payroll.payCycle} />
                    <Detail label="Tax regime" value={payroll.taxRegime} />
                    <Detail label="PF status" value={payroll.pfEnabled ? "Enabled" : "Not enabled"} />
                    <Detail label="PF number" value={<SensitiveValue value={payroll.pfNumber} fallback="Not on file" />} />
                    <Detail label="UAN" value={<SensitiveValue value={payroll.uan} fallback="Not on file" />} />
                    <Detail label="PF joined" value={formatDate(payroll.pfJoinedAt)} />
                    <Detail label="PF account name" value={payroll.pfAccountName} />
                    <Detail label="ESI status" value={payroll.esiEligible ? "Eligible" : "Not eligible"} />
                    <Detail label="ESI number" value={<SensitiveValue value={payroll.esiNumber} fallback="Not on file" />} />
                    <Detail label="LWF status" value={payroll.lwfEnabled ? "Enabled" : "Not enabled"} />
                </dl>
            )}
            {payroll && !canReveal && <p className="mt-3 text-xs text-muted-foreground">Payroll identifiers are masked for employee self-service.</p>}
        </ProfileCard>
    );
}

export function IdentityPayrollProfileSections({ employee }: { employee: Employee }) {
    return (
        <div className="space-y-4">
            <ProfileCard title="Identity information">
                <div className="space-y-4">
                    {IDENTITY_SLOTS.map((item) => (
                        <IdentityDocumentEditor
                            key={item.slot}
                            employeeId={employee.id}
                            {...item}
                            document={employee.identityDocuments.find((document) => document.slot === item.slot)}
                        />
                    ))}
                </div>
            </ProfileCard>
            <PayrollEditor employee={employee} />
        </div>
    );
}

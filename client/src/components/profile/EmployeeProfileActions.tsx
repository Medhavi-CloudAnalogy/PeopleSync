"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import RoleGate from "@/components/auth/RoleGate";
import { HR_ROLES } from "@/lib/roles";
import {
    Employee,
    useChangeEmployeeRole,
    useExitEmployee,
} from "@/hooks/employees/useEmployees";
import {
    useAddEmergencyContact,
    useRemoveEmergencyContact,
    useUpdateEmergencyContact,
} from "@/hooks/employees/useEmergencyContacts";
import { useMe } from "@/hooks/auth/useMe";
import { useSetBankAccount } from "@/hooks/employees/useBankAccount";
import { EmptyProfileState, ProfileCard } from "./EmployeeProfileShared";

function Field({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="mt-1 min-h-5 text-sm font-medium">{value ?? <span className="font-normal text-muted-foreground">—</span>}</dd>
        </div>
    );
}

export function BankDetailsSection({ employee }: { employee: Employee }) {
    const [open, setOpen] = useState(false);
    const [revealed, setRevealed] = useState(false);
    const bank = employee.bankAccount;
    const [form, setForm] = useState({
        accountHolder: bank?.accountHolder ?? "",
        bankName: bank?.bankName ?? "",
        ifsc: bank?.ifsc ?? "",
        accountNumber: "",
    });
    const setBank = useSetBankAccount(employee.id);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setBank.mutate(form, { onSuccess: () => setOpen(false) });
    }

    return (
        <section className="space-y-4 border-t border-border/80 py-5">
            <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-3 text-base font-semibold"><span className="text-xs font-medium text-primary">04</span>Bank details</h2>
                <RoleGate allow={HR_ROLES}>
                    <Dialog open={open} onOpenChange={(v) => { setOpen(v); setBank.reset(); }}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm">{bank ? "Update" : "Add"} bank details</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>{bank ? "Update" : "Add"} bank details</DialogTitle>
                            </DialogHeader>
                            <form onSubmit={handleSubmit} className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="bank-holder">Account holder name</Label>
                                    <Input id="bank-holder" required value={form.accountHolder} onChange={(e) => setForm((f) => ({ ...f, accountHolder: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="bank-name">Bank name</Label>
                                    <Input id="bank-name" required value={form.bankName} onChange={(e) => setForm((f) => ({ ...f, bankName: e.target.value }))} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="bank-ifsc">IFSC code</Label>
                                    <Input id="bank-ifsc" required value={form.ifsc} onChange={(e) => setForm((f) => ({ ...f, ifsc: e.target.value.toUpperCase() }))} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="bank-account">Account number</Label>
                                    <Input
                                        id="bank-account"
                                        required
                                        placeholder={bank ? "Enter to replace the current number" : undefined}
                                        value={form.accountNumber}
                                        onChange={(e) => setForm((f) => ({ ...f, accountNumber: e.target.value }))}
                                    />
                                </div>
                                {setBank.isError && <p className="text-sm text-destructive">{(setBank.error as Error).message}</p>}
                                <Button type="submit" className="w-full" disabled={setBank.isPending}>
                                    {setBank.isPending ? "Saving..." : "Save"}
                                </Button>
                            </form>
                        </DialogContent>
                    </Dialog>
                </RoleGate>
            </div>

            {!bank && <p className="text-sm text-muted-foreground">No bank details on file.</p>}

            {bank && (
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Field label="Account holder" value={bank.accountHolder} />
                    <Field label="Bank" value={bank.bankName} />
                    <Field label="IFSC" value={bank.ifsc} />
                    <div>
                        <dt className="text-xs text-muted-foreground">Account number</dt>
                        <dd className="flex items-center gap-2 text-sm">
                            {revealed && bank.accountNumber ? bank.accountNumber : `•••• ${bank.accountLast4}`}
                            <button type="button" aria-label={revealed ? "Hide account number" : "Show account number"} onClick={() => setRevealed((r) => !r)} className="text-muted-foreground hover:text-foreground">
                                {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </button>
                        </dd>
                    </div>
                </dl>
            )}
        </section>
    );
}

function EmergencyContactEditRow({
    employeeId,
    contact,
    onRemove,
}: {
    employeeId: string;
    contact: Employee["emergencyContacts"][number];
    onRemove: () => void;
}) {
    const [form, setForm] = useState({
        name: contact.name,
        relationship: contact.relationship,
        phone: contact.phone,
        isPrimary: contact.isPrimary,
    });
    const update = useUpdateEmergencyContact(employeeId);

    function handleSubmit(event: React.FormEvent) {
        event.preventDefault();
        update.mutate({ id: contact.id, input: form });
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-md border border-border p-3">
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                    <Label htmlFor={`contact-name-${contact.id}`}>Name</Label>
                    <Input id={`contact-name-${contact.id}`} required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`contact-relationship-${contact.id}`}>Relationship</Label>
                    <Input id={`contact-relationship-${contact.id}`} required value={form.relationship} onChange={(event) => setForm((current) => ({ ...current, relationship: event.target.value }))} />
                </div>
                <div className="space-y-2">
                    <Label htmlFor={`contact-phone-${contact.id}`}>Phone</Label>
                    <Input id={`contact-phone-${contact.id}`} type="tel" required value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
                </div>
                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.isPrimary} onChange={(event) => setForm((current) => ({ ...current, isPrimary: event.target.checked }))} />
                    Primary contact
                </label>
            </div>
            {update.isError && <p role="alert" className="text-sm text-destructive">{update.error instanceof Error ? update.error.message : "Could not update this contact."}</p>}
            <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={onRemove} disabled={update.isPending}>Remove</Button>
                <Button type="submit" size="sm" disabled={update.isPending}>{update.isPending ? "Saving..." : "Save contact"}</Button>
            </div>
        </form>
    );
}

export function EmergencyContactsSection({ employee, editable = false }: { employee: Employee; editable?: boolean }) {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({ name: "", relationship: "", phone: "", isPrimary: false });
    const add = useAddEmergencyContact(employee.id);
    const remove = useRemoveEmergencyContact(employee.id);
    const { data: me } = useMe();
    const canEdit = editable || (me ? HR_ROLES.includes(me.role) : false);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        add.mutate(form, {
            onSuccess: () => { setOpen(false); setForm({ name: "", relationship: "", phone: "", isPrimary: false }); },
        });
    }

    return (
        <Dialog open={open} onOpenChange={(value) => { setOpen(value); add.reset(); }}>
            <ProfileCard
                title="Emergency contact details"
                action={canEdit ? (
                    <DialogTrigger asChild>
                        <Button variant="ghost" size="sm" aria-label="Edit emergency contact details" className="text-primary">Edit</Button>
                    </DialogTrigger>
                ) : undefined}
            >
                {employee.emergencyContacts.length === 0 ? (
                    <EmptyProfileState>No emergency contacts have been added.</EmptyProfileState>
                ) : (
                    <div className="space-y-4">
                        {employee.emergencyContacts.map((contact) => (
                            <dl key={contact.id} className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
                                <Field label="Emergency contact name" value={contact.name} />
                                <Field label="Emergency contact number" value={contact.phone} />
                                <Field label="Relationship with the employee" value={contact.relationship} />
                                <Field label="Contact type" value={contact.isPrimary ? "Primary" : "Additional"} />
                            </dl>
                        ))}
                    </div>
                )}
            </ProfileCard>
            <DialogContent className="max-h-[85vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Edit emergency contact details</DialogTitle></DialogHeader>
                <div className="space-y-3">
                {employee.emergencyContacts.map((contact) => (
                    <EmergencyContactEditRow
                        key={contact.id}
                        employeeId={employee.id}
                        contact={contact}
                        onRemove={() => remove.mutate(contact.id)}
                    />
                ))}
                </div>
                {remove.isError && <p role="alert" className="text-sm text-destructive">{remove.error instanceof Error ? remove.error.message : "Could not remove this contact."}</p>}
                <form onSubmit={handleSubmit} className="space-y-3 border-t border-border pt-4">
                    <h3 className="text-sm font-semibold">Add another contact</h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="ec-name">Name</Label>
                            <Input id="ec-name" required value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="ec-relationship">Relationship</Label>
                            <Input id="ec-relationship" required value={form.relationship} onChange={(event) => setForm((current) => ({ ...current, relationship: event.target.value }))} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="ec-phone">Phone</Label>
                            <Input id="ec-phone" type="tel" required value={form.phone} onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))} />
                        </div>
                        <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" checked={form.isPrimary} onChange={(event) => setForm((current) => ({ ...current, isPrimary: event.target.checked }))} />
                            Primary contact
                        </label>
                    </div>
                    {add.isError && <p role="alert" className="text-sm text-destructive">{add.error instanceof Error ? add.error.message : "Could not add this contact."}</p>}
                    <Button type="submit" size="sm" disabled={add.isPending}>{add.isPending ? "Saving..." : "Add contact"}</Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function ExitEmployeeDialog({ id }: { id: string }) {
    const [open, setOpen] = useState(false);
    const [exitedAt, setExitedAt] = useState("");
    const exit = useExitEmployee(id);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        exit.mutate(exitedAt, { onSuccess: () => setOpen(false) });
    }

    return (
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); exit.reset(); }}>
            <DialogTrigger asChild>
                <Button variant="destructive" size="sm">Mark as exited</Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Mark employee as exited</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                        This disables their login immediately. Their record and history are kept.
                    </p>
                    <div className="space-y-2">
                        <Label htmlFor="exitedAt">Last working day</Label>
                        <Input id="exitedAt" type="date" required value={exitedAt} onChange={(e) => setExitedAt(e.target.value)} />
                    </div>
                    {exit.isError && <p className="text-sm text-destructive">{(exit.error as Error).message}</p>}
                    <Button type="submit" variant="destructive" className="w-full" disabled={exit.isPending}>
                        {exit.isPending ? "Saving..." : "Confirm exit"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

export function RoleSelect({ employee }: { employee: Employee }) {
    const { data: me } = useMe();
    const change = useChangeEmployeeRole(employee.id);
    const isSelf = me?.email === employee.email;
    if (isSelf) return <span className="text-sm">{employee.role}</span>;

    return (
        <div className="flex items-center gap-2">
            <NativeSelect
                value={employee.role}
                disabled={change.isPending}
                onChange={(e) => change.mutate(e.target.value as Employee["role"])}
                size="sm"
            >
                <option value="EMPLOYEE">Employee</option>
                <option value="MANAGER">Manager</option>
                <option value="HR">HR</option>
                <option value="ADMIN">Admin</option>
            </NativeSelect>
            {change.isError && <span className="text-xs text-destructive">{(change.error as Error).message}</span>}
        </div>
    );
}


"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import RoleGate from "@/components/auth/RoleGate";
import { HR_ROLES } from "@/lib/roles";
import { useEmployee, useExitEmployee, useChangeEmployeeRole, Employee } from "@/hooks/useEmployees";
import { useAddEmergencyContact, useRemoveEmergencyContact } from "@/hooks/useEmergencyContacts";
import { useMe } from "@/hooks/useMe";
import EditEmployeeForm from "./EditEmployeeForm";
import { Trash2 } from "lucide-react";
import { Eye, EyeOff } from "lucide-react";
import { useSetBankAccount } from "@/hooks/useBankAccount";

function BankDetailsSection({ employee }: { employee: Employee }) {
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
        <section className="space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">Bank details</h2>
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
                            {setBank.isError && <p className="text-sm text-red-600">{(setBank.error as Error).message}</p>}
                            <Button type="submit" className="w-full" disabled={setBank.isPending}>
                                {setBank.isPending ? "Saving..." : "Save"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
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
                            <button type="button" onClick={() => setRevealed((r) => !r)} className="text-muted-foreground hover:text-foreground">
                                {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                            </button>
                        </dd>
                    </div>
                </dl>
            )}
        </section>
    );
}

function EmergencyContactsSection({ employee }: { employee: Employee }) {
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState({ name: "", relationship: "", phone: "", isPrimary: false });
    const add = useAddEmergencyContact(employee.id);
    const remove = useRemoveEmergencyContact(employee.id);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        add.mutate(form, {
            onSuccess: () => { setOpen(false); setForm({ name: "", relationship: "", phone: "", isPrimary: false }); },
        });
    }

    return (
        <section className="space-y-3">
            <div className="flex items-center justify-between">
                <h2 className="text-sm font-medium">Emergency contacts</h2>
                <Dialog open={open} onOpenChange={(v) => { setOpen(v); add.reset(); }}>
                    <DialogTrigger asChild>
                        <Button variant="outline" size="sm">Add contact</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>New emergency contact</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="ec-name">Name</Label>
                                <Input id="ec-name" required value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="ec-relationship">Relationship</Label>
                                <Input id="ec-relationship" required value={form.relationship} onChange={(e) => setForm((f) => ({ ...f, relationship: e.target.value }))} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="ec-phone">Phone</Label>
                                <Input id="ec-phone" required value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
                            </div>
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={form.isPrimary}
                                    onChange={(e) => setForm((f) => ({ ...f, isPrimary: e.target.checked }))}
                                />
                                Primary contact
                            </label>
                            {add.isError && <p className="text-sm text-red-600">{(add.error as Error).message}</p>}
                            <Button type="submit" className="w-full" disabled={add.isPending}>
                                {add.isPending ? "Saving..." : "Add contact"}
                            </Button>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {employee.emergencyContacts.length === 0 && (
                <p className="text-sm text-muted-foreground">No emergency contacts on file.</p>
            )}

            <div className="space-y-2">
                {employee.emergencyContacts.map((c) => (
                    <div key={c.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-sm">
                        <div>
                            <span className="font-medium">{c.name}</span>{" "}
                            <span className="text-muted-foreground">({c.relationship}) · {c.phone}</span>
                            {c.isPrimary && <Badge className="ml-2" variant="secondary">Primary</Badge>}
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => remove.mutate(c.id)} disabled={remove.isPending}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    </div>
                ))}
            </div>
        </section>
    );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="text-sm">{value ?? <span className="text-muted-foreground">—</span>}</dd>
        </div>
    );
}

function ExitEmployeeDialog({ id }: { id: string }) {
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
                    {exit.isError && <p className="text-sm text-red-600">{(exit.error as Error).message}</p>}
                    <Button type="submit" variant="destructive" className="w-full" disabled={exit.isPending}>
                        {exit.isPending ? "Saving..." : "Confirm exit"}
                    </Button>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function RoleSelect({ employee }: { employee: Employee }) {
    const { data: me } = useMe();
    const change = useChangeEmployeeRole(employee.id);
    const isSelf = me?.email === employee.email;

    if (isSelf) return <span className="text-sm">{employee.role}</span>;

    return (
        <div className="flex items-center gap-2">
            <select
                value={employee.role}
                disabled={change.isPending}
                onChange={(e) => change.mutate(e.target.value as Employee["role"])}
                className="h-8 rounded-md border bg-transparent px-2 text-sm"
            >
                <option value="EMPLOYEE">Employee</option>
                <option value="MANAGER">Manager</option>
                <option value="HR">HR</option>
                <option value="ADMIN">Admin</option>
            </select>
            {change.isError && <span className="text-xs text-red-600">{(change.error as Error).message}</span>}
        </div>
    );
}

export default function EmployeeDetailPage() {
    const { id } = useParams<{ id: string }>();
    const { data: employee, isLoading, isError } = useEmployee(id);
    const [editing, setEditing] = useState(false);

    if (isLoading) return <p className="p-8 text-sm text-muted-foreground">Loading...</p>;
    if (isError || !employee) return <p className="p-8 text-sm text-red-600">Employee not found.</p>;

    // `phone`, `dateOfBirth` etc. come back null both when unset and when the viewer lacks permission.
    // The UI can't tell those apart, and it shouldn't try to — a dash either way is correct.

    if (editing) {
        return (
            <div className="mx-auto max-w-2xl space-y-4 p-8">
                <h1 className="text-xl font-semibold">Edit {employee.firstName} {employee.lastName}</h1>
                <EditEmployeeForm employee={employee} onDone={() => setEditing(false)} />
            </div>
        );
    }
    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-semibold">{employee.firstName} {employee.lastName}</h1>
                    <p className="text-sm text-muted-foreground">{employee.employeeCode} · {employee.designation.title}</p>
                </div>
                <div className="flex items-center gap-3">
                    <Badge variant={employee.status === "EXITED" ? "secondary" : "default"}>
                        {employee.status.replace("_", " ")}
                    </Badge>
                    {employee.status !== "EXITED" && (
                        <RoleGate allow={HR_ROLES}>
                            <Button variant="outline" size="sm" onClick={() => setEditing(true)}>Edit</Button>
                            <ExitEmployeeDialog id={employee.id} />
                        </RoleGate>
                    )}
                </div>
            </div>

            <section className="space-y-3">
                <h2 className="text-sm font-medium">Work details</h2>
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Field label="Work email" value={employee.email} />
                    <RoleGate allow={["SUPER_ADMIN", "ADMIN"]}>
                        <Field label="Role" value={<RoleSelect employee={employee} />} />
                    </RoleGate>
                    <Field label="Department" value={employee.department.name} />
                    <Field label="Designation" value={employee.designation.title} />
                    <Field label="Location" value={employee.location.name} />
                    <Field label="Team" value={employee.team?.name} />
                    <Field
                        label="Reporting manager"
                        value={employee.manager ? `${employee.manager.firstName} ${employee.manager.lastName}` : undefined}
                    />
                    <Field label="Employment type" value={employee.employmentType?.replace("_", " ")} />
                    <Field label="Joined" value={employee.joinedAt} />
                    <Field label="Probation ends" value={employee.probationEndsAt} />
                </dl>
            </section>

            <section className="space-y-3">
                <h2 className="text-sm font-medium">Personal details</h2>
                <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <Field label="Phone" value={employee.phone} />
                    <Field label="Personal email" value={employee.personalEmail} />
                    <Field label="Date of birth" value={employee.dateOfBirth} />
                    <Field label="Gender" value={employee.gender} />
                </dl>
            </section>
            {/* Show contacts directly after the employee's personal details. */}
            <EmergencyContactsSection employee={employee} />

            <BankDetailsSection employee={employee} />
        </div>
    );
}
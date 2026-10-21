"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Pagination from "@/components/common/Pagination";
import PageHeader from "@/components/common/PageHeader";
import { useAuditLogs } from "@/hooks/audit/useAuditLogs";
import RoleRoute from "@/components/auth/RoleRoute";
import { ADMIN_ROLES } from "@/lib/roles";

// Add an entry here whenever a new module starts writing audit rows.
const ENTITIES = ["Department", "Designation", "Location", "Team",];

const FIELD_LABELS: Record<string, string> = {
    accountLast4: "Account ending",
    accountNumber: "Account number",
    departmentId: "Department ID",
    designationId: "Designation ID",
    employeeCode: "Employee code",
    exitedAt: "Exit date",
    fields: "Updated fields",
    joinedAt: "Join date",
    locationId: "Location ID",
    managerId: "Manager ID",
    parentId: "Parent department ID",
    teamId: "Team ID",
};

const ACTION_LABELS: Record<string, string> = {
    bank_account_set: "Updated bank account",
    create: "Created",
    emergency_contact_add: "Added emergency contact",
    emergency_contact_remove: "Removed emergency contact",
    exit: "Marked as exited",
    role_change: "Changed role",
    update: "Updated",
};

// Turn audit JSON into labeled values while keeping the original API payload unchanged.
function formatFieldLabel(field: string) {
    return FIELD_LABELS[field] ?? field
        .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
        .replaceAll("_", " ")
        .replace(/^./, (letter) => letter.toUpperCase());
}

// Give action codes a concise, readable label in the audit table.
function formatAuditAction(action: string) {
    const operation = action.split(".").slice(1).join("_");
    return ACTION_LABELS[operation] ?? operation
        .replaceAll("_", " ")
        .replace(/^./, (letter) => letter.toUpperCase());
}

function flattenChanges(value: unknown, prefix = ""): Array<{ field: string; value: unknown }> {
    if (Array.isArray(value)) {
        return value.flatMap((item, index) => flattenChanges(item, prefix ? `${prefix} ${index + 1}` : `Detail ${index + 1}`));
    }

    if (value && typeof value === "object") {
        return Object.entries(value).flatMap(([field, nested]) => {
            const key = prefix ? `${prefix} · ${field}` : field;
            return flattenChanges(nested, key);
        });
    }

    return [{ field: prefix || "Details", value }];
}

function formatChangeValue(field: string, value: unknown) {
    if (value === null) return "Not set";
    if (value === true) return "Yes";
    if (value === false) return "No";

    if (typeof value !== "string") return String(value);
    if (field === "accountLast4") return `•••• ${value}`;

    if (/(At|Date)$/.test(field)) {
        const date = new Date(value);
        if (!Number.isNaN(date.getTime())) return date.toLocaleDateString();
    }

    if (/^[A-Z][A-Z0-9_]*$/.test(value)) {
        return value.toLowerCase().replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase());
    }

    return value;
}

function AuditDetails({ changes }: { changes: string | null }) {
    if (!changes) return <span className="text-xs text-muted-foreground">No details recorded</span>;

    let parsed: unknown;
    try {
        parsed = JSON.parse(changes);
    } catch {
        return <p className="max-w-sm whitespace-normal break-words text-sm text-muted-foreground">{changes}</p>;
    }

    if (parsed && typeof parsed === "object" && !Array.isArray(parsed) && Array.isArray((parsed as { fields?: unknown }).fields)) {
        const fields = (parsed as { fields: unknown[] }).fields;
        return (
            <div className="min-w-56">
                <p className="mb-2 text-[10px] font-semibold uppercase text-muted-foreground">Updated fields</p>
                <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {fields.map((field, index) => (
                        <span key={`${String(field)}-${index}`} className="border-b border-primary/40 pb-0.5 text-xs font-medium">
                            {formatFieldLabel(String(field))}
                        </span>
                    ))}
                </div>
            </div>
        );
    }

    const entries = flattenChanges(parsed);
    if (entries.length === 0) return <span className="text-xs text-muted-foreground">No details recorded</span>;

    return (
        <dl className="grid min-w-56 max-w-[36rem] grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
            {entries.map(({ field, value }, index) => {
                const rawValue = value === null ? "Not set" : String(value);
                const isIdentifier = /Id$/.test(field) && typeof value === "string";
                const displayValue = isIdentifier && rawValue.length > 18
                    ? `${rawValue.slice(0, 8)}…${rawValue.slice(-4)}`
                    : formatChangeValue(field, value);

                return (
                    <div key={`${field}-${index}`} className="min-w-0 border-l-2 border-border pl-2">
                        <dt className="truncate text-[10px] font-medium text-muted-foreground">{formatFieldLabel(field)}</dt>
                        <dd title={isIdentifier ? rawValue : undefined} className="mt-0.5 break-words text-xs font-medium">{displayValue}</dd>
                    </div>
                );
            })}
        </dl>
    );
}

// Keep audit filters and event details readable across narrow and wide screens.
function AuditLogTable() {
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [search, setSearch] = useState("");
    const [entity, setEntity] = useState("");
    const { data, isLoading, isError } = useAuditLogs({
        page,
            pageSize,
        search: search || undefined,
        entity: entity || undefined,
    });

    return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <PageHeader title="Audit log" description="Review recent administrative changes and activity." />
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                    <select
                        aria-label="Filter by entity"
                        value={entity}
                        onChange={(e) => { setEntity(e.target.value); setPage(1); }}
                        className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:w-auto"
                    >
                        <option value="">All entities</option>
                        {ENTITIES.map((e) => (
                            <option key={e} value={e}>{e}</option>
                        ))}
                    </select>
                    <Input
                        placeholder="Search action..."
                        aria-label="Search audit activity"
                        className="sm:max-w-xs"
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    />
            </div>

            {isLoading && <p role="status" className="border-l-2 border-primary py-3 pl-4 text-sm text-muted-foreground">Loading activity...</p>}
            {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load the audit log.</p>}

            {data && (
                <>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>When</TableHead>
                                <TableHead>Who</TableHead>
                                <TableHead>Action</TableHead>
                                <TableHead>Details</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.items.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-muted-foreground">No entries found.</TableCell>
                                </TableRow>
                            )}
                            {data.items.map((log) => (
                                <TableRow key={log.id}>
                                    <TableCell className="whitespace-nowrap align-top">
                                        <span className="block text-sm font-medium">{new Date(log.createdAt).toLocaleDateString()}</span>
                                        <span className="mt-0.5 block text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
                                    </TableCell>
                                    <TableCell className="align-top text-sm">{log.actorEmail ?? "System"}</TableCell>
                                    <TableCell className="align-top">
                                        <span className="block text-sm font-semibold">{formatAuditAction(log.action)}</span>
                                        <span className="mt-0.5 block text-xs text-muted-foreground">{log.entity}</span>
                                    </TableCell>
                                    <TableCell className="max-w-[36rem] whitespace-normal align-top">
                                        <AuditDetails changes={log.changes} />
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
                </>
            )}
        </div>
    );
}

export default function AuditLogPage() {
    return (
        <RoleRoute allow={ADMIN_ROLES}>
            <AuditLogTable />
        </RoleRoute>
    );
}
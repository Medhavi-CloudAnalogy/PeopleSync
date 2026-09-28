"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Pagination from "@/components/common/Pagination";
import { useAuditLogs } from "@/hooks/useAuditLogs";
import RoleRoute from "@/components/auth/RoleRoute";
import { ADMIN_ROLES } from "@/lib/roles";
import RoleGate from "@/components/auth/RoleGate";

// Add an entry here whenever a new module starts writing audit rows.
const ENTITIES = ["Department", "Designation", "Location", "Team",];

function AuditLogTable() {
    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [entity, setEntity] = useState("");
    const { data, isLoading, isError } = useAuditLogs({
        page,
        search: search || undefined,
        entity: entity || undefined,
    });

    return (
        <div className="space-y-4 p-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <h1 className="text-xl font-semibold">Audit log</h1>
                <div className="flex items-center gap-3">
                    <select
                        value={entity}
                        onChange={(e) => { setEntity(e.target.value); setPage(1); }}
                        className="h-9 rounded-md border bg-transparent px-3 text-sm"
                    >
                        <option value="">All entities</option>
                        {ENTITIES.map((e) => (
                            <option key={e} value={e}>{e}</option>
                        ))}
                    </select>
                    <Input
                        placeholder="Search action..."
                        className="w-56"
                        value={search}
                        onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                    />
                </div>
            </div>

            {isLoading && <p className="text-sm text-muted-foreground">Loading...</p>}
            {isError && <p className="text-sm text-red-600">Could not load the audit log.</p>}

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
                                    <TableCell className="whitespace-nowrap">{new Date(log.createdAt).toLocaleString()}</TableCell>
                                    <TableCell>{log.actorEmail ?? "-"}</TableCell>
                                    <TableCell>{log.action}</TableCell>
                                    <TableCell className="max-w-md">
                                        <code className="break-all text-xs text-muted-foreground">{log.changes ?? "-"}</code>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                    <Pagination page={page} pageSize={data.pageSize} total={data.total} onPage={setPage} />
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
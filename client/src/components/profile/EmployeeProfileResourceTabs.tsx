"use client";

import { useState } from "react";
import { Laptop, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import StoredDocumentManager from "@/components/documents/StoredDocumentManager";

export function EmployeeDocumentsTab({
    employeeId,
    canManage = false,
}: {
    employeeId: string;
    canManage?: boolean;
}) {
    return (
        <StoredDocumentManager
            target={{ scope: "EMPLOYEE", employeeId }}
            canManage={canManage}
            ownerCanManage={!canManage}
            title="Employee documents"
        />
    );
}

const ASSET_TABS = ["Assigned assets", "Asset requests", "Asset damage charges"] as const;
type AssetTab = (typeof ASSET_TABS)[number];

export function EmployeeAssetsTab() {
    const [tab, setTab] = useState<AssetTab>("Assigned assets");
    const [search, setSearch] = useState("");
    return (
        <section className="space-y-4">
            <nav aria-label="Asset sections" className="flex gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1">
                {ASSET_TABS.map((item) => (
                    <button
                        key={item}
                        type="button"
                        aria-current={tab === item ? "page" : undefined}
                        onClick={() => setTab(item)}
                        className={`shrink-0 rounded-md px-4 py-2 text-sm transition-colors ${tab === item ? "bg-primary/10 font-medium text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                    >
                        {item}
                    </button>
                ))}
            </nav>
            <div>
                <h2 className="text-lg font-semibold">{tab}</h2>
                <p className="mt-1 text-sm text-muted-foreground">Asset management is a static preview and is not connected to the server.</p>
            </div>
            <Card className="gap-0 overflow-hidden rounded-lg border border-border bg-card py-0 shadow-none ring-0">
                <div className="flex flex-col gap-3 border-b border-border p-3 sm:flex-row sm:justify-end">
                    <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                        <Input aria-label="Search assets" placeholder="Search" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-9" />
                    </div>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[44rem] text-left text-sm">
                        <thead className="bg-muted/70 text-[11px] uppercase tracking-wide text-muted-foreground">
                            <tr>
                                <th className="px-4 py-3 font-medium">Asset type</th>
                                <th className="px-4 py-3 font-medium">Asset</th>
                                <th className="px-4 py-3 font-medium">Asset category</th>
                                <th className="px-4 py-3 font-medium">Assigned on</th>
                                <th className="px-4 py-3 font-medium">Acknowledgement</th>
                                <th className="px-4 py-3 font-medium">Condition</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr>
                                <td colSpan={6} className="px-4 py-12 text-center text-muted-foreground">
                                    <Laptop className="mx-auto mb-3 size-8" aria-hidden="true" />
                                    {search ? "No preview assets match your search." : "No asset records are available in this preview."}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p className="border-t border-border px-4 py-3 text-right text-xs text-muted-foreground">0 assets</p>
            </Card>
        </section>
    );
}

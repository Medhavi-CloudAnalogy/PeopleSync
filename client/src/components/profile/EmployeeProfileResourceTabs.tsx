"use client";

import { useState } from "react";
import { FileText, FolderOpen, Laptop, Search } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ProfileCard } from "./EmployeeProfileShared";

const DOCUMENT_FOLDERS = [
    "Identity documents",
    "Resume",
    "Family details",
    "Previous experience",
    "Exit documents",
    "Employment documents",
    "Certificates",
    "Education",
];

export function EmployeeDocumentsTab() {
    const [search, setSearch] = useState("");
    const [selectedFolder, setSelectedFolder] = useState(DOCUMENT_FOLDERS[0]);
    const folders = DOCUMENT_FOLDERS.filter((folder) => folder.toLowerCase().includes(search.toLowerCase()));
    return (
        <section className="space-y-4">
            <div>
                <h2 className="text-lg font-semibold">My documents</h2>
                <p className="mt-1 text-sm text-muted-foreground">Document storage is a preview and is not connected to the server.</p>
            </div>
            <div className="grid gap-4 lg:grid-cols-[17rem_minmax(0,1fr)]">
                <Card className="gap-0 rounded-lg border border-border bg-card py-0 shadow-none ring-0">
                    <div className="border-b border-border p-3">
                        <div className="relative">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                            <Input aria-label="Search document folders" placeholder="Search folders" value={search} onChange={(event) => setSearch(event.target.value)} className="pl-9" />
                        </div>
                        <p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Folders</p>
                    </div>
                    <nav aria-label="Document folders" className="space-y-1 p-2">
                        {folders.map((folder) => (
                            <button
                                key={folder}
                                type="button"
                                onClick={() => setSelectedFolder(folder)}
                                aria-current={selectedFolder === folder ? "page" : undefined}
                                className={`flex w-full items-center gap-3 rounded-md px-3 py-3 text-left text-sm transition-colors ${selectedFolder === folder ? "bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
                            >
                                <FolderOpen className="size-4 shrink-0" aria-hidden="true" />
                                <span className="min-w-0 flex-1 truncate">{folder}</span>
                                <span className="text-xs">0</span>
                            </button>
                        ))}
                        {!folders.length && <p className="p-3 text-sm text-muted-foreground">No matching folders.</p>}
                    </nav>
                </Card>
                <ProfileCard title={selectedFolder}>
                    <div className="flex min-h-64 flex-col items-center justify-center gap-3 text-center">
                        <FileText className="size-10 text-muted-foreground/60" aria-hidden="true" />
                        <div>
                            <p className="text-sm font-semibold">No documents yet</p>
                            <p className="mt-1 text-sm text-muted-foreground">Documents in this folder will appear here when document storage is available.</p>
                        </div>
                    </div>
                </ProfileCard>
            </div>
        </section>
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

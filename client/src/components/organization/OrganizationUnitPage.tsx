"use client";

import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import Pagination from "@/components/common/Pagination";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import OrganizationLifecycleButton from "@/components/organization/OrganizationLifecycleButton";
import RoleGate from "@/components/auth/RoleGate";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrganizationUnits, useSaveOrganizationUnit, type OrganizationUnit } from "@/hooks/organization/useOrganization";
import { HR_ROLES } from "@/lib/roles";

export default function OrganizationUnitPage({
  kind,
  title,
  description,
}: {
  kind: "costCentres" | "businessUnits";
  title: string;
  description: string;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("active");
  const [sort, setSort] = useState("name_asc");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<OrganizationUnit | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const list = useOrganizationUnits(kind, { page, pageSize, search: search || undefined, isActive: active === "active", sort });
  const save = useSaveOrganizationUnit(kind);
  const entity = kind === "costCentres" ? "CostCentre" : "BusinessUnit";

  const reset = () => {
    setEditing(null);
    setName("");
    setCode("");
    save.reset();
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title={title} description={description} />
      <div className="flex flex-wrap items-center gap-3">
        <Input aria-label={`Search ${title}`} placeholder="Search by name or code..." className="max-w-xs" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} />
        <NativeSelect aria-label={`Filter ${title} status`} value={active} onChange={(event) => { setActive(event.target.value); setPage(1); }}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </NativeSelect>
        <NativeSelect aria-label={`Sort ${title}`} value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
          <option value="name_asc">Name A–Z</option><option value="name_desc">Name Z–A</option><option value="created_desc">Newest</option>
        </NativeSelect>
        <RoleGate allow={HR_ROLES}>
          <Dialog open={open} onOpenChange={(value) => { setOpen(value); reset(); }}>
            <DialogTrigger asChild><Button className="ml-auto">Add {title.slice(0, -1)}</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{editing ? `Edit ${title.slice(0, -1)}` : `New ${title.slice(0, -1)}`}</DialogTitle></DialogHeader>
              <form className="space-y-4" onSubmit={(event) => {
                event.preventDefault();
                save.mutate({ id: editing?.id, name: name.trim(), code: code.trim().toUpperCase() }, { onSuccess: () => { setOpen(false); reset(); } });
              }}>
                <div className="space-y-2"><Label htmlFor="unit-name">Name</Label><Input id="unit-name" required minLength={2} maxLength={100} value={name} onChange={(event) => setName(event.target.value)} /></div>
                <div className="space-y-2"><Label htmlFor="unit-code">Code</Label><Input id="unit-code" required minLength={2} maxLength={30} value={code} onChange={(event) => setCode(event.target.value.toUpperCase())} /></div>
                {save.isError && <p role="alert" className="text-sm text-destructive">{save.error.message}</p>}
                <Button type="submit" className="w-full" disabled={save.isPending}>{save.isPending ? "Saving..." : "Save"}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </RoleGate>
      </div>
      {list.isLoading && <ListSkeleton label={`Loading ${title.toLowerCase()}`} />}
      {list.isError && <p role="alert" className="text-sm text-destructive">Could not load {title.toLowerCase()}.</p>}
      {list.data && (
        <>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Code</TableHead><TableHead>Employees</TableHead><RoleGate allow={HR_ROLES}><TableHead className="text-right">Actions</TableHead></RoleGate></TableRow></TableHeader>
            <TableBody>
              {!list.data.items.length && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No matching entries.</TableCell></TableRow>}
              {list.data.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell className="font-mono text-xs">{item.code}</TableCell>
                  <TableCell>{item.employeeCount}</TableCell>
                  <RoleGate allow={HR_ROLES}>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => { setEditing(item); setName(item.name); setCode(item.code); setOpen(true); }}>Edit</Button>
                      <OrganizationLifecycleButton entity={entity} id={item.id} isActive={item.isActive} />
                    </TableCell>
                  </RoleGate>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pagination page={page} pageSize={list.data.pageSize} total={list.data.total} onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(1); }} />
        </>
      )}
    </div>
  );
}

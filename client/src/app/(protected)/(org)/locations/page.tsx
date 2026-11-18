"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import RoleGate from "@/components/auth/RoleGate";
import Pagination from "@/components/common/Pagination";
import PageHeader from "@/components/common/PageHeader";
import { useCreateLocation, useLocations, useUpdateLocation } from "@/hooks/organization/useLocations";
import { ListSkeleton } from "@/components/common/LoadingSkeleton";
import { NativeSelect } from "@/components/ui/native-select";
import OrganizationLifecycleButton from "@/components/organization/OrganizationLifecycleButton";

const empty = { name: "", address: "", city: "", country: "" };

// Keep location management consistent with the shared organization workspace layout.
export default function LocationsPage() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState("active");
  const [sort, setSort] = useState("name_asc");
  const { data, isLoading, isError } = useLocations({ page, pageSize, search: search || undefined, isActive: active === "active", sort });
  const createMutation = useCreateLocation();
  const updateMutation = useUpdateLocation();

  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(empty);
  const create = editingId ? updateMutation : createMutation;

  const set = (key: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  function reset() {
    setForm(empty);
    setEditingId(null);
    createMutation.reset();
    updateMutation.reset();
  }

  function openEdit(l: { id: string; name: string; address: string | null; city: string | null; country: string | null }) {
    reset();
    setEditingId(l.id);
    setForm({ name: l.name, address: l.address ?? "", city: l.city ?? "", country: l.country ?? "" });
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const vars = {
      name: form.name.trim(),
      address: form.address.trim() || undefined,
      city: form.city.trim() || undefined,
      country: form.country.trim() || undefined,
    };
    const onSuccess = () => { setOpen(false); reset(); };
    if (editingId) updateMutation.mutate({ id: editingId, ...vars }, { onSuccess });
    else createMutation.mutate(vars, { onSuccess });
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader title="Locations" description="Keep office and work-site details accurate and easy to find." />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            placeholder="Search..."
            aria-label="Search locations"
            className="sm:max-w-xs"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <NativeSelect aria-label="Filter location status" value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </NativeSelect>
          <NativeSelect aria-label="Sort locations" value={sort} onChange={(event) => { setSort(event.target.value); setPage(1); }}>
            <option value="name_asc">Name A–Z</option><option value="name_desc">Name Z–A</option><option value="created_desc">Newest</option>
          </NativeSelect>
          <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); reset(); }}>
              <DialogTrigger asChild>
                <Button>Add location</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingId ? "Edit location" : "New location"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name</Label>
                    <Input id="name" required minLength={2} maxLength={100} value={form.name} onChange={set("name")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" maxLength={255} value={form.address} onChange={set("address")} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="city">City</Label>
                      <Input id="city" maxLength={100} value={form.city} onChange={set("city")} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="country">Country</Label>
                      <Input id="country" maxLength={100} value={form.country} onChange={set("country")} />
                    </div>
                  </div>
                  {create.isError && <p className="text-sm text-destructive">{(create.error as Error).message}</p>}
                  <Button type="submit" className="w-full" disabled={create.isPending}>
                    {create.isPending ? "Saving..." : editingId ? "Save changes" : "Create"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </RoleGate>
      </div>

      {isLoading && <ListSkeleton label="Loading locations" />}
      {isError && <p role="alert" className="border-l-2 border-destructive py-3 pl-4 text-sm text-destructive">Could not load locations.</p>}

      {data && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Headcount</TableHead>
                <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}><TableHead className="w-24 text-right">Actions</TableHead></RoleGate>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-muted-foreground">No locations found.</TableCell>
                </TableRow>
              )}
              {data.items.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>{l.name}</TableCell>
                  <TableCell>{l.city ?? "-"}</TableCell>
                  <TableCell>{l.country ?? "-"}</TableCell>
                  <TableCell>{l.employeeCount}</TableCell>
                  <RoleGate allow={["SUPER_ADMIN", "ADMIN", "HR"]}>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => openEdit(l)}>Edit</Button>
                      <OrganizationLifecycleButton entity="Location" id={l.id} isActive={l.isActive} />
                    </TableCell>
                  </RoleGate>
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
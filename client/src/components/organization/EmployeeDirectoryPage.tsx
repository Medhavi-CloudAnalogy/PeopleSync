"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, BriefcaseBusiness, Mail, MapPin, Phone, Search, Users } from "lucide-react";
import PageHeader from "@/components/common/PageHeader";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useInfiniteEmployeeDirectory } from "@/hooks/directory/useDirectory";
import { useDepartments } from "@/hooks/organization/useDepartments";
import { useLocations } from "@/hooks/organization/useLocations";
import { useOrganizationUnits } from "@/hooks/organization/useOrganization";

const PAGE_SIZE = 24;

export default function EmployeeDirectoryPage() {
  const router = useRouter();
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState("");
  const [businessUnitId, setBusinessUnitId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [locationId, setLocationId] = useState("");
  const [costCentreId, setCostCentreId] = useState("");
  const filters = {
    search: search || undefined,
    businessUnitId: businessUnitId || undefined,
    departmentId: departmentId || undefined,
    locationId: locationId || undefined,
    costCentreId: costCentreId || undefined,
    sortBy: "NAME" as const,
    sortDir: "ASC" as const,
  };
  const directory = useInfiniteEmployeeDirectory(filters, PAGE_SIZE);
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = directory;
  const departments = useDepartments({ pageSize: 100, isActive: true });
  const locations = useLocations({ pageSize: 100, isActive: true });
  const businessUnits = useOrganizationUnits("businessUnits", { pageSize: 100, isActive: true });
  const costCentres = useOrganizationUnits("costCentres", { pageSize: 100, isActive: true });
  const people = directory.data?.pages.flatMap((page) => page.employeeDirectory.items) ?? [];
  const total = directory.data?.pages[0]?.employeeDirectory.total ?? 0;

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || !hasNextPage || isFetchingNextPage) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void fetchNextPage();
        }
      },
      { rootMargin: "240px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <nav aria-label="Organization pages" className="flex gap-6 border-b border-border text-sm">
        <Link href="/employees/directory" aria-current="page" className="border-b-2 border-primary px-1 pb-3 font-medium text-foreground">
          Employee directory
        </Link>
        <Link href="/org/employees/tree" className="px-1 pb-3 text-muted-foreground hover:text-foreground">
          Organization tree
        </Link>
      </nav>

      <PageHeader title="Employee directory" description="Find and connect with people across the organization." />

      <section aria-label="Directory filters" className="overflow-hidden rounded-md border border-border bg-card">
        <div className="grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
          <NativeSelect aria-label="Filter by business unit" value={businessUnitId} onChange={(event) => setBusinessUnitId(event.target.value)} className="h-13 w-full [&>select]:h-13 [&>select]:rounded-none [&>select]:border-0 [&>select]:bg-card">
            <option value="">All business units</option>
            {businessUnits.data?.items.map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Filter by department" value={departmentId} onChange={(event) => setDepartmentId(event.target.value)} className="h-13 w-full [&>select]:h-13 [&>select]:rounded-none [&>select]:border-0 [&>select]:bg-card">
            <option value="">All departments</option>
            {departments.data?.items.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Filter by location" value={locationId} onChange={(event) => setLocationId(event.target.value)} className="h-13 w-full [&>select]:h-13 [&>select]:rounded-none [&>select]:border-0 [&>select]:bg-card">
            <option value="">All locations</option>
            {locations.data?.items.map((location) => <option key={location.id} value={location.id}>{location.name}</option>)}
          </NativeSelect>
          <NativeSelect aria-label="Filter by cost centre" value={costCentreId} onChange={(event) => setCostCentreId(event.target.value)} className="h-13 w-full [&>select]:h-13 [&>select]:rounded-none [&>select]:border-0 [&>select]:bg-card">
            <option value="">All cost centres</option>
            {costCentres.data?.items.map((centre) => <option key={centre.id} value={centre.id}>{centre.name}</option>)}
          </NativeSelect>
        </div>
        <div className="relative border-t border-border">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            aria-label="Search employees"
            placeholder="Search employees"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="h-13 rounded-none border-0 bg-transparent pl-10 focus-visible:ring-0"
          />
          <div className="border-t border-border px-4 py-2 text-right text-xs text-muted-foreground" aria-live="polite">
            Showing {people.length} of {directory.isLoading ? "…" : total}
          </div>
        </div>
      </section>

      {directory.isLoading && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-48 animate-pulse rounded-md border border-border bg-card" />
          ))}
        </div>
      )}
      {directory.isError && !directory.data && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-card p-4 text-sm">
          <span className="text-destructive">Could not load the employee directory.</span>
          <Button variant="outline" onClick={() => void directory.refetch()}>Try again</Button>
        </div>
      )}
      {!directory.isLoading && !directory.isError && people.length === 0 && (
        <p className="rounded-md border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          No employees match these filters.
        </p>
      )}

      {people.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {people.map((employee) => (
            <button
              key={employee.id}
              type="button"
              onClick={() => router.push(`/employees/${employee.id}`)}
              className="flex min-h-52 w-full items-start gap-4 rounded-md border border-border bg-card p-5 text-left transition-colors hover:border-primary/60 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={`View ${employee.fullName}'s profile`}
            >
              <Avatar size="lg" className="mt-1 size-20 bg-muted" aria-hidden="true">
                {employee.profilePhotoUrl && <AvatarImage src={employee.profilePhotoUrl} alt="" referrerPolicy="no-referrer" />}
                <AvatarFallback className="bg-primary/15 text-xl font-semibold text-foreground">
                  {employee.firstName.slice(0, 1)}{employee.lastName.slice(0, 1)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="min-w-0">
                  <h2 className="truncate font-semibold leading-5">{employee.fullName}</h2>
                  <p className="mt-1 truncate text-sm">{employee.designation}</p>
                </div>
                <div className="space-y-2 text-sm text-muted-foreground">
                  <p className="flex min-w-0 items-center gap-2">
                    <Users className="size-4 shrink-0" />
                    <span className="truncate">Department: {employee.department}{employee.team ? ` > ${employee.team}` : ""}</span>
                  </p>
                  <p className="flex min-w-0 items-center gap-2">
                    <MapPin className="size-4 shrink-0" />
                    <span className="truncate">Location: {employee.location}</span>
                  </p>
                  {employee.businessUnit && (
                    <p className="flex min-w-0 items-center gap-2">
                      <Building2 className="size-4 shrink-0" />
                      <span className="truncate">Business unit: {employee.businessUnit}</span>
                    </p>
                  )}
                  {employee.costCentre && (
                    <p className="flex min-w-0 items-center gap-2">
                      <BriefcaseBusiness className="size-4 shrink-0" />
                      <span className="truncate">Cost centre: {employee.costCentre}</span>
                    </p>
                  )}
                  <p className="flex min-w-0 items-center gap-2">
                    <Mail className="size-4 shrink-0" />
                    <span className="truncate">{employee.workEmail}</span>
                  </p>
                  {employee.phone && (
                    <p className="flex min-w-0 items-center gap-2">
                      <Phone className="size-4 shrink-0" />
                      <span className="truncate">Mobile: {employee.phone}</span>
                    </p>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <div ref={loadMoreRef} className="flex min-h-12 items-center justify-center">
        {directory.isFetchingNextPage && <p role="status" className="text-sm text-muted-foreground">Loading more employees…</p>}
        {directory.isFetchNextPageError && (
          <Button variant="outline" onClick={() => void directory.fetchNextPage()}>Retry loading more employees</Button>
        )}
        {directory.hasNextPage && !directory.isFetchingNextPage && !directory.isFetchNextPageError && (
          <Button variant="outline" onClick={() => void directory.fetchNextPage()}>Load more</Button>
        )}
        {!directory.hasNextPage && people.length > 0 && (
          <p className="text-sm text-muted-foreground">You have reached the end of the directory.</p>
        )}
      </div>
    </div>
  );
}

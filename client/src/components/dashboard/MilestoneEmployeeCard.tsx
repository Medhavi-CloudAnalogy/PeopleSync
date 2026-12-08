"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Mail, MoreHorizontal, Phone, X } from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useDashboardEmployeeDetails } from "@/hooks/dashboard/useDashboardStats";

export type MilestoneEmployee = {
  id: string;
  name: string;
  dateLabel: string;
  tooltipText: string;
  showWish?: boolean;
};

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase() || "?";
}

function ProfileField({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string | null | undefined;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="dashboard-muted text-[10px] font-medium uppercase tracking-wide">{label}</dt>
      <dd className="dashboard-primary-text mt-1 truncate text-sm font-medium" title={value || undefined}>
        {value || "Not available"}
      </dd>
    </div>
  );
}

function EmployeeDetailsPopover({
  employee,
  open,
  onOpenChange,
}: {
  employee: MilestoneEmployee;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data, isLoading, isError } = useDashboardEmployeeDetails(employee.id, open);

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Open ${employee.name} profile details`}
          title="More employee details"
          className="absolute -bottom-1 -right-1 z-10 grid size-6 place-items-center rounded-full border border-border bg-popover text-popover-foreground opacity-0 shadow-sm transition-opacity group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <MoreHorizontal aria-hidden="true" className="size-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="center"
        side="bottom"
        sideOffset={10}
        aria-label={`${employee.name} employee details`}
        className="w-[min(45rem,calc(100vw-1.5rem))] overflow-hidden p-0"
      >
        <div className="flex items-center gap-3 border-b border-border bg-muted/70 px-4 py-3">
          <Avatar className="size-10 border-0">
            <AvatarFallback className="app-theme-accent-surface app-theme-accent text-xs font-semibold">
              {initials(employee.name)}
            </AvatarFallback>
          </Avatar>
          <p className="dashboard-primary-text min-w-0 flex-1 truncate text-base font-semibold" title={employee.name}>
            {employee.name}
          </p>
          <Link
            href={`/employees/${employee.id}`}
            aria-label={`View ${employee.name} profile`}
            title="View employee profile"
            className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowUpRight aria-hidden="true" className="size-5" />
          </Link>
          <button
            type="button"
            aria-label={`Close ${employee.name} details`}
            onClick={() => onOpenChange(false)}
            className="grid size-9 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>

        <div className="space-y-5 p-4 sm:p-5">
          <h3 className="dashboard-muted text-base font-medium">Contact Details</h3>
          {isLoading && <p role="status" className="dashboard-muted text-sm">Loading employee details...</p>}
          {isError && <p role="alert" className="text-sm text-destructive">Could not load employee details.</p>}
          {!isLoading && !isError && data && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <a
                  href={`mailto:${data.email}`}
                  className="dashboard-primary-text flex min-w-0 items-center gap-3 text-sm hover:underline"
                >
                  <Mail aria-hidden="true" className="dashboard-muted size-4 shrink-0" />
                  <span className="break-all">{data.email}</span>
                </a>
                <div className="dashboard-primary-text flex min-w-0 items-center gap-3 text-sm">
                  <Phone aria-hidden="true" className="dashboard-muted size-4 shrink-0" />
                  {data.phone ? (
                    <a href={`tel:${data.phone}`} className="break-all hover:underline">{data.phone}</a>
                  ) : (
                    <span className="dashboard-muted">Phone not available</span>
                  )}
                </div>
              </div>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-6">
                <ProfileField label="Location" value={data.location.name} className="col-span-2" />
                <ProfileField label="Job title" value={data.designation.title} />
                <ProfileField label="Secondary job title" value={null} />
                <ProfileField label="Department" value={data.department.name} />
                <ProfileField label="Business unit" value={data.businessUnit?.name} />
              </dl>
            </>
          )}
          {!isLoading && !isError && !data && (
            <p className="dashboard-muted text-sm">Employee details are unavailable.</p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function MilestoneEmployeeCard({ employee }: { employee: MilestoneEmployee }) {
  const [detailsOpen, setDetailsOpen] = useState(false);

  return (
    <div className="group min-w-0 text-center">
      <div className="relative mx-auto size-[60px]">
        <TooltipProvider delayDuration={100}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`${employee.name}: ${employee.tooltipText}`}
                className="block size-[60px] rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                <Avatar className="size-[60px] border-0">
                  <AvatarFallback className="app-theme-accent-surface app-theme-accent text-sm font-semibold">
                    {initials(employee.name)}
                  </AvatarFallback>
                </Avatar>
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" sideOffset={7} className="max-w-[calc(100vw-2rem)] text-center">
              {employee.tooltipText}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
        <EmployeeDetailsPopover
          employee={employee}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
        />
      </div>
      <p className="dashboard-primary-text mt-2 truncate text-sm font-medium" title={employee.name}>
        {employee.name}
      </p>
      <p className="dashboard-muted mt-0.5 truncate text-sm" title={employee.dateLabel}>
        {employee.showWish ? <span className="app-theme-accent">{employee.dateLabel}</span> : employee.dateLabel}
      </p>
    </div>
  );
}

export function MilestoneEmployeeGrid({ employees }: { employees: MilestoneEmployee[] }) {
  const [expanded, setExpanded] = useState(false);
  const visibleEmployees = expanded ? employees : employees.slice(0, 11);
  const remaining = employees.length - visibleEmployees.length;

  return (
    <div className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-6">
      {visibleEmployees.map((employee) => (
        <MilestoneEmployeeCard key={employee.id} employee={employee} />
      ))}
      {remaining > 0 && (
        <button
          type="button"
          aria-label={`Show ${remaining} more employees`}
          onClick={() => setExpanded(true)}
          className="dashboard-muted mx-auto grid size-[60px] place-items-center rounded-full border border-border text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          +{remaining}
        </button>
      )}
    </div>
  );
}

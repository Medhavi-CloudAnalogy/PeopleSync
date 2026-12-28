"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import PageHeader from "@/components/common/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useMe } from "@/hooks/auth/useMe";
import {
  useDeleteLeaveCalendarDay,
  useLeaveCalendarDays,
  useLeaveCalendarEmployees,
  useMyLeaveCalendarGroup,
  useSaveLeaveCalendarDay,
  useSetEmployeeLeaveCalendarGroup,
  type LeaveCalendarDay,
  type LeaveCalendarGroup,
} from "@/hooks/leave/useLeave";
import { ADMIN_ROLES, HR_ROLES } from "@/lib/roles";
import { LeaveCalendarMonths } from "./LeaveCalendarMonths";

const GROUPS: { value: LeaveCalendarGroup; label: string }[] = [
  { value: "TRAINEE", label: "Trainees" },
  { value: "PERMANENT", label: "Permanent employees" },
];

export default function LeaveCalendarPage() {
  const { data: me } = useMe();
  const [year, setYear] = useState(new Date().getFullYear());
  const [yearInput, setYearInput] = useState(String(new Date().getFullYear()));
  const [selectedGroup, setSelectedGroup] = useState<LeaveCalendarGroup>("PERMANENT");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<LeaveCalendarDay | null>(null);
  const [date, setDate] = useState("");
  const [name, setName] = useState("");

  const canEditCalendar = Boolean(me && ADMIN_ROLES.includes(me.role));
  const canAssignEmployees = Boolean(me && HR_ROLES.includes(me.role));
  const viewerGroup = useMyLeaveCalendarGroup(!canAssignEmployees);
  const group = canAssignEmployees ? selectedGroup : viewerGroup.data;
  const days = useLeaveCalendarDays(year, group, Boolean(group));
  const employees = useLeaveCalendarEmployees(search, canAssignEmployees);
  const saveDay = useSaveLeaveCalendarDay();
  const deleteDay = useDeleteLeaveCalendarDay();
  const assignGroup = useSetEmployeeLeaveCalendarGroup();

  const startEdit = (day: LeaveCalendarDay) => {
    setEditing(day);
    setDate(day.date);
    setName(day.name);
  };

  const clearForm = () => {
    setEditing(null);
    setDate("");
    setName("");
  };

  const submitDay = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!group || !date || !name.trim()) return;
    try {
      await saveDay.mutateAsync({
        id: editing?.id,
        input: { year, date, name: name.trim(), group },
      });
      toast.success(editing ? "Calendar entry updated" : "Calendar entry added");
      clearForm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save calendar entry");
    }
  };

  const removeDay = async (day: LeaveCalendarDay) => {
    if (!window.confirm(`Remove "${day.name}" from the ${day.year} calendar?`)) return;
    try {
      await deleteDay.mutateAsync(day.id);
      toast.success("Calendar entry removed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove calendar entry");
    }
  };

  const changeEmployeeGroup = async (employeeId: string, nextGroup: LeaveCalendarGroup) => {
    try {
      await assignGroup.mutateAsync({ employeeId, group: nextGroup });
      toast.success("Employee calendar assignment updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update employee assignment");
    }
  };

  const groupLabel = GROUPS.find((item) => item.value === group)?.label ?? "assigned";
  const yearStart = `${year}-01-01`;
  const yearEnd = `${year}-12-31`;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <PageHeader
        title="Leave calendar"
        description="Annual company holidays and non-working days for trainees and permanent employees."
        actions={(
          <label className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Year</span>
            <Input
              aria-label="Calendar year"
              type="number"
              min={2000}
              max={2100}
              value={yearInput}
              className="w-28"
              onChange={(event) => setYearInput(event.target.value)}
              onBlur={() => {
                const next = Number(yearInput);
                if (Number.isInteger(next) && next >= 2000 && next <= 2100) {
                  if (next !== year) clearForm();
                  setYear(next);
                } else {
                  setYearInput(String(year));
                }
              }}
            />
          </label>
        )}
      />

      {canAssignEmployees && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-medium">Calendar</span>
          <NativeSelect
            aria-label="Choose leave calendar"
            value={selectedGroup}
            onChange={(event) => {
              setSelectedGroup(event.target.value as LeaveCalendarGroup);
              clearForm();
            }}
          >
            {GROUPS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </NativeSelect>
        </div>
      )}

      {!canAssignEmployees && viewerGroup.isLoading && (
        <p className="text-sm text-muted-foreground">Loading your calendar assignment…</p>
      )}
      {viewerGroup.isError && !canAssignEmployees && (
        <p role="alert" className="text-sm text-destructive">Could not load your calendar assignment.</p>
      )}

      {canEditCalendar && group && (
        <form onSubmit={(event) => void submitDay(event)} className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-[1fr_2fr_auto_auto] sm:items-end">
          <label className="grid gap-1.5 text-sm font-medium">
            Date
            <Input
              type="date"
              required
              min={yearStart}
              max={yearEnd}
              value={date}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Holiday or non-working day
            <Input
              required
              maxLength={120}
              placeholder="For example, Republic Day"
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <Button type="submit" disabled={saveDay.isPending || !date || !name.trim()}>
            {saveDay.isPending ? "Saving…" : editing ? "Save changes" : "Add date"}
          </Button>
          {editing && <Button type="button" variant="outline" onClick={clearForm}>Cancel edit</Button>}
        </form>
      )}

      <section className="space-y-3" aria-label={`${year} ${groupLabel} holiday calendar`}>
        <h2 className="text-lg font-semibold">{year} · {groupLabel}</h2>
        {days.isLoading && <p className="text-sm text-muted-foreground">Loading calendar…</p>}
        {days.isError && (
          <p role="alert" className="rounded-md border border-destructive/30 p-4 text-sm text-destructive">
            Could not load the annual calendar.
          </p>
        )}
        {days.data && (
          <LeaveCalendarMonths
            year={year}
            days={days.data}
            editable={canEditCalendar}
            onEdit={startEdit}
            onDelete={(day) => void removeDay(day)}
          />
        )}
      </section>

      {canAssignEmployees && (
        <section className="space-y-4 border-t border-border pt-6">
          <div>
            <h2 className="text-lg font-semibold">Employee calendar assignments</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              HR and admins assign each employee to the trainee or permanent employee calendar.
            </p>
          </div>
          <Input
            aria-label="Search employees for calendar assignment"
            placeholder="Search by name or employee code"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="max-w-sm"
          />
          {employees.isLoading && <p className="text-sm text-muted-foreground">Loading employees…</p>}
          {employees.isError && <p role="alert" className="text-sm text-destructive">Could not load employee assignments.</p>}
          {employees.data && (
            <div className="overflow-hidden rounded-lg border border-border">
              {employees.data.length ? employees.data.map((employee) => (
                <div key={employee.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 last:border-b-0">
                  <div>
                    <p className="text-sm font-medium">{employee.firstName} {employee.lastName}</p>
                    <p className="text-xs text-muted-foreground">{employee.employeeCode}</p>
                  </div>
                  <NativeSelect
                    aria-label={`Calendar for ${employee.firstName} ${employee.lastName}`}
                    value={employee.group}
                    disabled={assignGroup.isPending}
                    onChange={(event) => void changeEmployeeGroup(employee.id, event.target.value as LeaveCalendarGroup)}
                  >
                    {GROUPS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </NativeSelect>
                </div>
              )) : (
                <p className="bg-card p-4 text-sm text-muted-foreground">No matching employees.</p>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

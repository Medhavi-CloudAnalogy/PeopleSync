"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import SideDrawer from "@/components/common/SideDrawer";
import { type ApplyLeaveInput, useApplyLeave } from "@/hooks/leave/useLeave";
import { calculateDaysText, formatDateDisplay } from "@/lib/leave";

export interface LeaveTypeOption {
  id: string;
  name: string;
  available: string;
}

const FIELD_CLASS =
  "w-full rounded-md border border-border bg-background text-xs text-foreground outline-none transition-colors placeholder:text-muted-foreground/70 focus:border-ring sm:text-sm";

function openDatePicker(input: HTMLInputElement | null) {
  if (!input) return;
  if (typeof input.showPicker === "function") {
    input.showPicker();
  } else {
    input.focus();
    input.click();
  }
}

function DateField({
  label,
  value,
  onChange,
  align,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  align?: "end";
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const open = () => openDatePicker(inputRef.current);
  return (
    <div className={`flex flex-col ${align === "end" ? "items-end" : ""}`}>
      <span className="text-xs font-normal text-muted-foreground">{label}</span>
      <div
        role="button"
        tabIndex={0}
        onClick={open}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            open();
          }
        }}
        className="relative mt-1 cursor-pointer"
      >
        <span className="text-xs font-semibold text-foreground sm:text-sm">
          {value ? formatDateDisplay(value) : "Select date"}
        </span>
        <input
          ref={inputRef}
          type="date"
          aria-label={`${label} Date`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="pointer-events-none absolute inset-0 opacity-0"
        />
      </div>
    </div>
  );
}

function TypeSelect({ options, value, onChange }: { options: LeaveTypeOption[]; value: string; onChange: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((t) => t.id === value)?.name;
  return (
    <div className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between rounded-md border border-border bg-background px-3.5 py-2.5 text-xs text-foreground/80 transition-colors hover:border-border sm:text-sm"
      >
        <span className={selected ? "text-foreground" : "text-muted-foreground"}>{selected || "Select"}</span>
        <ChevronDown className="size-4 text-muted-foreground" />
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-56 overflow-y-auto rounded-md border border-border bg-card py-1 shadow-2xl">
          {options.length === 0 ? (
            <div className="px-3.5 py-2 text-xs text-muted-foreground">No leave types available</div>
          ) : (
            options.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => {
                  onChange(type.id);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between px-3.5 py-2.5 text-left text-xs text-foreground transition-colors hover:bg-muted"
              >
                <span className="font-medium">{type.name}</span>
                <span className="text-[11px] text-muted-foreground">{type.available}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-2 block text-xs font-medium text-foreground sm:text-sm">{label}</label>
      {children}
    </div>
  );
}

export function ApplyLeaveDrawer({
  open,
  onClose,
  leaveTypes,
}: {
  open: boolean;
  onClose: () => void;
  leaveTypes: LeaveTypeOption[];
}) {
  const applyLeave = useApplyLeave();
  const [typeId, setTypeId] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [reason, setReason] = useState("");
  const [notify, setNotify] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const close = () => {
    setError(null);
    onClose();
  };

  const submit = async () => {
    setError(null);
    if (!fromDate || !toDate) return setError("Please select both From and To dates.");
    if (!typeId) return setError("Please select a leave type to apply.");

    const input: ApplyLeaveInput = {
      leaveTypeId: typeId,
      fromDate,
      toDate,
      halfDay: null,
      reason: reason || "Personal Leave",
    };
    try {
      await applyLeave.mutateAsync(input);
      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
        setFromDate("");
        setToDate("");
        setReason("");
        setTypeId("");
        setNotify("");
      }, 1200);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to apply for leave");
    }
  };

  return (
    <SideDrawer
      open={open}
      title="Request Leave"
      onClose={close}
      footer={
        <>
          <button type="button" onClick={close} className="rounded-md px-4 py-2 text-xs font-semibold text-foreground/80 transition-colors hover:text-foreground">
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={applyLeave.isPending || success}
            className="rounded-md bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow transition-all hover:bg-primary/90 active:scale-[0.98] disabled:opacity-50"
          >
            {applyLeave.isPending ? "Requesting..." : "Request"}
          </button>
        </>
      }
    >
      {error && (
        <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
          {error}
        </div>
      )}

      {success ? (
        <div className="my-12 flex flex-col items-center justify-center text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-success/20 text-success">
            <Check className="size-6" />
          </div>
          <h4 className="mt-3 text-base font-semibold text-foreground">Leave Requested Successfully</h4>
          <p className="mt-1 text-xs text-muted-foreground">Your leave application has been submitted for review.</p>
        </div>
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center justify-between">
              <DateField label="From" value={fromDate} onChange={setFromDate} />
              <div className="rounded-full border border-border bg-card px-3.5 py-1 text-xs font-medium text-foreground/80">
                {calculateDaysText(fromDate, toDate)}
              </div>
              <DateField label="To" value={toDate} onChange={setToDate} align="end" />
            </div>
          </div>
          <Field label="Select type of leave you want to apply">
            <TypeSelect options={leaveTypes} value={typeId} onChange={setTypeId} />
          </Field>
          <Field label="Note">
            <textarea rows={4} placeholder="Type here" value={reason} onChange={(e) => setReason(e.target.value)} className={`${FIELD_CLASS} resize-none p-3`} />
          </Field>
          <Field label="Notify">
            <input type="text" placeholder="Search employee" value={notify} onChange={(e) => setNotify(e.target.value)} className={`${FIELD_CLASS} px-3.5 py-2.5`} />
          </Field>
        </>
      )}
    </SideDrawer>
  );
}

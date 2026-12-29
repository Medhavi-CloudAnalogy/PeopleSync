"use client";

import { useState } from "react";
import Pagination from "@/components/common/Pagination";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useMyRegularizations } from "@/hooks/attendance/useRegularization";
import { formatTime } from "@/lib/attendance";
import { formatUserDate } from "@/lib/user-preferences";

const PAGE_SIZE = 10;

function RequestPanel({ title, emptyMessage }: { title: string; emptyMessage: string }) {
  return (
    <Card className="gap-0 overflow-hidden p-0">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h3 className="text-sm font-medium">{title}</h3>
        <span className="text-xs text-muted-foreground">All requests</span>
      </div>
      <p className="m-3 rounded-sm border border-border bg-muted/30 px-3 py-3 text-xs text-muted-foreground">
        {emptyMessage}
      </p>
    </Card>
  );
}

export function AttendanceRequests({ active }: { active: boolean }) {
  const [page, setPage] = useState(1);
  const requests = useMyRegularizations({ page, pageSize: PAGE_SIZE }, active);

  return (
    <div className="space-y-5">
      <RequestPanel
        title="Work From Home / On Duty Requests"
        emptyMessage="No Work From Home / On Duty Requests Available."
      />

      <Card className="gap-0 overflow-hidden p-0">
        <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
          <h3 className="text-sm font-medium">Regularization Requests</h3>
          <span className="text-xs text-muted-foreground">All requests</span>
        </div>
        {requests.isError && (
          <div role="alert" className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 text-sm text-destructive">
            <span>{requests.error instanceof Error ? requests.error.message : "Could not load regularization requests."}</span>
            <Button type="button" size="sm" variant="outline" onClick={() => void requests.refetch()}>Retry</Button>
          </div>
        )}
        <div className="overflow-x-auto">
          <Table
            containerClassName="overflow-visible rounded-none border-0 bg-transparent shadow-none"
            className="w-full min-w-[900px] border-collapse text-left text-sm"
          >
            <TableHeader className="bg-muted/70 text-xs uppercase tracking-wide text-muted-foreground">
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Request</TableHead>
                <TableHead>Note</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Last action by</TableHead>
                <TableHead>Log</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border">
              {requests.isLoading && (
                <TableRow><TableCell colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading requests…</TableCell></TableRow>
              )}
              {requests.isError && (
                <TableRow><TableCell colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Requests could not be loaded.</TableCell></TableRow>
              )}
              {!requests.isLoading && !requests.isError && requests.data?.items.length === 0 && (
                <TableRow><TableCell colSpan={6} className="px-4 py-8 text-center text-muted-foreground">No regularization requests available.</TableCell></TableRow>
              )}
              {!requests.isError && requests.data?.items.map((request) => {
                const reviewer = request.reviewedBy;
                const lastAction = reviewer
                  ? `${reviewer.firstName} ${reviewer.lastName}`
                  : request.status === "PENDING" ? "Awaiting review" : "—";

                return (
                  <TableRow key={request.id}>
                    <TableCell>{formatUserDate(request.date)}</TableCell>
                    <TableCell>Attendance regularization</TableCell>
                    <TableCell className="max-w-56 whitespace-normal">{request.reason}</TableCell>
                    <TableCell>
                      <span className="rounded bg-muted px-2 py-1 text-xs">{request.status}</span>
                    </TableCell>
                    <TableCell>
                      <span>{lastAction}</span>
                      {reviewer && request.reviewedAt && (
                        <span className="block text-xs text-muted-foreground">
                          on {formatUserDate(request.reviewedAt, { timeZone: "Asia/Kolkata" })}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="whitespace-normal">
                      {request.entries.map((entry) => `${formatTime(entry.clockIn)} – ${formatTime(entry.clockOut)}`).join(", ")}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        {requests.data && requests.data.total > 0 && (
          <div className="border-t border-border p-3">
            <Pagination
              page={page}
              pageSize={requests.data.pageSize}
              total={requests.data.total}
              onPage={setPage}
            />
          </div>
        )}
      </Card>

      <RequestPanel
        title="Remote Clock in Requests"
        emptyMessage="No Remote Clock in Requests Available."
      />
    </div>
  );
}

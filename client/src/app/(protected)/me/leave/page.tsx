"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ApplyLeaveDrawer } from "@/components/leave/ApplyLeaveDrawer";
import { BalanceDetailsDialog, CompOffDialog, LeavePolicyDialog } from "@/components/leave/LeaveDialogs";
import { LeaveBalancesSection } from "@/components/leave/LeaveBalancesSection";
import { LeaveHistorySection } from "@/components/leave/LeaveHistorySection";
import { LeavePendingSection } from "@/components/leave/LeavePendingSection";
import { LeaveRequestDrawer } from "@/components/leave/LeaveRequestDrawer";
import { LeaveStatsSection } from "@/components/leave/LeaveStatsSection";
import {
  type LeaveRequest,
  useCancelLeave,
  useLeaveTypes,
  useMyLeaveBalances,
  useMyLeaveGender,
  useMyLeaveRequests,
} from "@/hooks/leave/useLeave";
import {
  DONUT_COLORS,
  type BalanceDetails,
  buildAvailableLeaveTypes,
  buildBalanceCards,
  isGenderEligible,
  monthlyLeaveCounts,
  otherLeaveTypeNames,
  weeklyLeaveCounts,
} from "@/lib/leave";

export default function LeavePage() {
  const [year, setYear] = useState(() => new Date().getFullYear());
  const [applyOpen, setApplyOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [compOffOpen, setCompOffOpen] = useState(false);
  const [balanceDetails, setBalanceDetails] = useState<BalanceDetails | null>(null);
  const [selectedRequest, setSelectedRequest] = useState<LeaveRequest | null>(null);

  // The dashboard's "Request Leave" link arrives with ?apply=1 to open this form directly
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("apply") !== "1") return;
    params.delete("apply");
    const query = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApplyOpen(true);
  }, []);

  const { data: balances, isLoading: balancesLoading } = useMyLeaveBalances(year);
  const { data: leaveTypes } = useLeaveTypes();
  const { data: gender } = useMyLeaveGender();
  // Whole-year requests feed the pending list and the stats charts
  const { data: yearRequests } = useMyLeaveRequests({ year, pageSize: 100 });
  const cancelLeave = useCancelLeave();

  const eligibleTypes = useMemo(
    () => (leaveTypes ?? []).filter((t) => isGenderEligible(t, gender)),
    [leaveTypes, gender],
  );
  const eligibleBalances = useMemo(
    () => (balances ?? []).filter((b) => isGenderEligible(b.leaveType, gender)),
    [balances, gender],
  );
  const applyTypes = useMemo(
    () => buildAvailableLeaveTypes(eligibleBalances, eligibleTypes),
    [eligibleBalances, eligibleTypes],
  );
  const cards = useMemo(() => buildBalanceCards(eligibleBalances, eligibleTypes), [eligibleBalances, eligibleTypes]);
  const otherTypes = useMemo(() => otherLeaveTypeNames(eligibleTypes, cards, gender), [eligibleTypes, cards, gender]);

  const requests = useMemo(() => yearRequests?.items ?? [], [yearRequests]);
  const pending = useMemo(() => requests.filter((r) => r.status === "PENDING"), [requests]);
  const weekly = useMemo(() => weeklyLeaveCounts(requests), [requests]);
  const monthly = useMemo(() => monthlyLeaveCounts(requests), [requests]);
  const consumedTypes = useMemo(
    () =>
      (balances ?? [])
        .filter((b) => b.used > 0)
        .map((b, i) => ({ name: b.leaveType.name, used: b.used, color: DONUT_COLORS[i % DONUT_COLORS.length] })),
    [balances],
  );
  const totalConsumed = useMemo(() => (balances ?? []).reduce((sum, b) => sum + b.used, 0), [balances]);

  const handleCancel = async (id: string) => {
    try {
      await cancelLeave.mutateAsync({ id, reason: "Cancelled by employee" });
      toast.success("Leave request cancelled");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Failed to cancel leave request");
    }
  };

  return (
    <div className="mx-auto w-full max-w-375 space-y-6 px-3 py-5 sm:px-6 lg:px-8">
      <LeavePendingSection
        pending={pending}
        year={year}
        onYearChange={setYear}
        onCancel={handleCancel}
        onRequestLeave={() => setApplyOpen(true)}
        onCompOff={() => setCompOffOpen(true)}
        onPolicy={() => setPolicyOpen(true)}
      />
      <LeaveStatsSection weekly={weekly} monthly={monthly} consumedTypes={consumedTypes} totalConsumed={totalConsumed} />
      <LeaveBalancesSection cards={cards} loading={balancesLoading} otherTypes={otherTypes} onViewDetails={setBalanceDetails} />
      <LeaveHistorySection
        key={year}
        year={year}
        leaveTypes={leaveTypes}
        onSelect={setSelectedRequest}
        onCancel={handleCancel}
      />

      <ApplyLeaveDrawer open={applyOpen} onClose={() => setApplyOpen(false)} leaveTypes={applyTypes} />
      {balanceDetails && <BalanceDetailsDialog details={balanceDetails} onClose={() => setBalanceDetails(null)} />}
      {policyOpen && <LeavePolicyDialog onClose={() => setPolicyOpen(false)} />}
      {compOffOpen && <CompOffDialog onClose={() => setCompOffOpen(false)} />}
      {selectedRequest && <LeaveRequestDrawer key={selectedRequest.id} request={selectedRequest} onClose={() => setSelectedRequest(null)} />}
    </div>
  );
}

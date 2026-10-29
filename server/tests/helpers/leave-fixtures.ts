import type { GraphQLError } from "graphql";
import type { GraphQLContext } from "../../src/graphql/context";

// 2026-06-10 is a Wednesday
export const FIXED_NOW = new Date("2026-06-10T06:00:00.000Z");

export const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as GraphQLError;
  }
  throw new Error("expected the call to fail");
};

export const makeCtx = (prisma: unknown, role: string | null, viewerEmployeeId: string | null = "e1") =>
  ({
    prisma,
    user: role ? { id: "u1", role } : null,
    getViewerEmployeeId: async () => viewerEmployeeId,
  }) as unknown as GraphQLContext;

export const d = (value: string) => new Date(`${value}T00:00:00.000Z`);

export const leaveTypeRow = (over: Record<string, unknown> = {}) => ({
  id: "lt1",
  name: "Casual Leave",
  code: "CL",
  description: null,
  annualQuota: 12,
  isPaid: true,
  isUnlimited: false,
  accrual: "UPFRONT",
  carryForward: false,
  maxCarryForward: null,
  allowHalfDay: true,
  maxConsecutiveDays: null,
  minNoticeDays: 0,
  backdatedLimitDays: null,
  applicableGender: null,
  isActive: true,
  ...over,
});

export const balanceRow = (over: Record<string, unknown> = {}) => ({
  id: "b1",
  employeeId: "e1",
  leaveTypeId: "lt1",
  year: 2026,
  allocated: 12,
  carriedOver: 0,
  used: 0,
  leaveType: leaveTypeRow(),
  ...over,
});

export const requestRow = (over: Record<string, unknown> = {}) => ({
  id: "r1",
  employeeId: "e1",
  leaveTypeId: "lt1",
  leaveType: leaveTypeRow(),
  fromDate: d("2026-06-15"),
  toDate: d("2026-06-17"),
  halfDay: null,
  days: 3,
  reason: "Family trip",
  status: "PENDING",
  reviewNote: null,
  reviewedAt: null,
  reviewedById: null,
  reviewedBy: null,
  createdAt: new Date("2026-06-01T00:00:00.000Z"),
  cancelledAt: null,
  cancelReason: null,
  employee: { id: "e1", employeeCode: "E001", firstName: "Asha", lastName: "Rao", manager: null },
  ...over,
});

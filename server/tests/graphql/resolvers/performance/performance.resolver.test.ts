import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The resolvers index transitively loads config/firebase, which exit the process
// when env vars are missing (as in CI). Mock them so the test is env-independent.
vi.mock("../../../../src/config", () => ({
  default: {
    bankEncryptionKey: Buffer.alloc(32).toString("base64"),
    projectMembershipNotifications: false,
  },
}));
vi.mock("../../../../src/utils/firebase-users", () => ({
  ensureFirebaseUser: vi.fn(),
  deleteFirebaseUser: vi.fn(),
  setFirebaseUserDisabled: vi.fn(),
}));

import { resolvers } from "../../../../src/graphql/resolvers";
import { performanceGoalResolvers } from "../../../../src/graphql/resolvers/performance/goals.resolver";
import { performanceFeedbackResolvers } from "../../../../src/graphql/resolvers/performance/feedback.resolver";
import { createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();

beforeEach(() => {
  reset();
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-03-04T08:00:00.000Z"));
});

afterEach(() => vi.useRealTimers());

describe("performance objectives", () => {
  it("serializes objective dates as calendar dates for timeframe filtering", () => {
    const goal = {
      startsAt: new Date("2026-10-01T00:00:00.000Z"),
      dueAt: new Date("2026-12-31T00:00:00.000Z"),
    };

    expect(resolvers.PerformanceGoal.startsAt(goal)).toBe("2026-10-01");
    expect(resolvers.PerformanceGoal.dueAt(goal)).toBe("2026-12-31");
    const historyEntry = { createdAt: new Date("2026-10-02T03:04:05.000Z") };
    expect(resolvers.GoalHistory.createdAt(historyEntry)).toBe("2026-10-02T03:04:05.000Z");
  });

  it("derives approval state from submission and the latest manager decision", () => {
    expect(resolvers.PerformanceGoal.approvalStatus({ history: [] })).toBe("NOT_REQUIRED");
    expect(resolvers.PerformanceGoal.approvalStatus({
      history: [{ comment: "Objective submitted for manager approval" }],
    })).toBe("PENDING");
    expect(resolvers.PerformanceGoal.approvalStatus({
      history: [
        { comment: "Objective submitted for manager approval" },
        { comment: "Objective approved" },
      ],
    })).toBe("APPROVED");
    expect(resolvers.PerformanceGoal.approvalStatus({
      history: [
        { comment: "Objective submitted for manager approval" },
        { comment: "Objective rejected: update the measure" },
      ],
    })).toBe("REJECTED");
  });

  it("persists success metrics and named key results with validated progress semantics", async () => {
    prisma.performanceGoal.create.mockResolvedValue({
      id: "goal", employeeId: "employee", scope: "INDIVIDUAL", title: "Increase satisfaction", target: "Reach 90",
      priority: "HIGH", startsAt: new Date("2026-03-04T00:00:00.000Z"), dueAt: new Date("2026-04-04T00:00:00.000Z"),
      status: "NOT_STARTED", progress: 0, employee: {}, successMetric: {}, keyResults: [], history: [],
      createdAt: new Date(), updatedAt: new Date(),
    });
    await run(performanceGoalResolvers.Mutation.createGoal, {
      input: {
        title: "Increase satisfaction", target: "Reach 90", priority: "HIGH",
        startsAt: "2026-03-04", dueAt: "2026-04-04",
        successMetric: {
          progressType: "PERCENTAGE", startValue: 70, endValue: 90, direction: "INCREASE_FROM",
          metricName: "Customer satisfaction", autoUpdate: true, dataSource: "SALESFORCE",
        },
        keyResults: ["Collect survey responses", "Review weekly scores"],
      },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    const data = prisma.performanceGoal.create.mock.calls[0][0].data;
    expect(data.successMetric.create).toMatchObject({ startValue: 70, endValue: 90, dataSource: "SALESFORCE" });
    expect(data.history.create.comment).toBe("Objective submitted for manager approval");
    expect(data.keyResults.create).toEqual([
      { name: "Collect survey responses", position: 0 },
      { name: "Review weekly scores", position: 1 },
    ]);
  });

  it("lets a manager assign an active objective to a direct report", async () => {
    prisma.employee.findFirst.mockResolvedValue({ id: "report" });
    prisma.performanceGoal.create.mockResolvedValue({
      id: "goal", employeeId: "report", title: "Improve onboarding", history: [],
    });

    await run(performanceGoalResolvers.Mutation.createGoal, {
      input: {
        employeeId: "report",
        title: "Improve onboarding",
        target: "Reach 90",
        priority: "HIGH",
        startsAt: "2026-03-04",
        dueAt: "2026-04-04",
      },
    }, ctxFor(prisma, "MANAGER", { viewerEmployeeId: "manager" }));

    expect(prisma.performanceGoal.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        employeeId: "report",
        history: { create: expect.objectContaining({ comment: "Goal assigned by manager" }) },
      }),
    }));
  });

  it("preserves completed key results when the parent objective is edited", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "employee",
      scope: "INDIVIDUAL",
      status: "IN_PROGRESS",
      progress: 40,
      startsAt: new Date("2026-03-01T00:00:00.000Z"),
      dueAt: new Date("2026-04-04T00:00:00.000Z"),
      history: [{ comment: "Objective submitted for manager approval" }],
      keyResults: [{ id: "key-result", name: "Finished milestone", completed: true, position: 0 }],
    });
    prisma.performanceGoal.update.mockResolvedValue({ id: "goal" });
    prisma.performanceGoal.findUnique.mockResolvedValue({ id: "goal" });
    prisma.goalKeyResult.findMany.mockResolvedValue([{ name: "Finished milestone", completed: true }]);
    prisma.goalKeyResult.update.mockResolvedValue({ id: "key-result" });
    prisma.goalKeyResult.create.mockResolvedValue({ id: "new-key-result" });
    await run(performanceGoalResolvers.Mutation.updateGoal, {
      id: "goal",
      input: { keyResults: ["Finished milestone", "New milestone"] },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.goalKeyResult.create).toHaveBeenCalledWith({
      data: { goalId: "goal", name: "New milestone", position: 1 },
    });
    expect(prisma.goalKeyResult.deleteMany).not.toHaveBeenCalled();
  });

  it("updates and deletes an accessible key result independently of its parent", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({ id: "goal", scope: "INDIVIDUAL" });
    prisma.goalKeyResult.findFirst.mockResolvedValue({ id: "key-result" });
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      status: "NOT_STARTED",
      progress: 0,
      history: [{ comment: "Objective submitted for manager approval" }],
      keyResults: [{ id: "key-result", completed: false }],
    });
    prisma.goalKeyResult.update.mockResolvedValue({ id: "key-result", name: "New name", completed: true });

    await run(performanceGoalResolvers.Mutation.updateGoalKeyResult, {
      goalId: "goal",
      keyResultId: "key-result",
      input: { name: "New name", completed: true },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));
    await run(performanceGoalResolvers.Mutation.deleteGoalKeyResult, {
      goalId: "goal",
      keyResultId: "key-result",
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.goalKeyResult.update).toHaveBeenCalledWith({
      where: { id: "key-result" },
      data: { name: "New name", completed: true },
    });
    expect(prisma.goalKeyResult.delete).toHaveBeenCalledWith({ where: { id: "key-result" } });
  });

  it("records a check-in note while changing sub-objective progress", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "employee",
      scope: "INDIVIDUAL",
    });
    prisma.goalKeyResult.findFirst.mockResolvedValue({ id: "key-result" });
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      employeeId: "employee",
      status: "IN_PROGRESS",
      progress: 20,
      history: [{ comment: "Objective submitted for manager approval" }],
      keyResults: [{ id: "key-result", completed: false }],
    });
    prisma.goalKeyResult.update.mockResolvedValue({ id: "key-result", completed: false });
    prisma.$queryRaw.mockResolvedValue([{ progress: 65 }]);

    await run(performanceGoalResolvers.Mutation.updateGoalKeyResult, {
      goalId: "goal",
      keyResultId: "key-result",
      input: { progress: 65, comment: "Completed the first API milestone." },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.goalHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        goalId: "goal",
        progress: 20,
        status: "IN_PROGRESS",
        comment: "Completed the first API milestone.",
      }),
    });
    expect(prisma.performanceGoal.update).not.toHaveBeenCalled();
  });

  it("saves independent sub-objective details without changing its parent fields", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({ id: "goal", scope: "INDIVIDUAL" });
    prisma.goalKeyResult.findFirst.mockResolvedValue({ id: "key-result" });
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      status: "NOT_STARTED",
      progress: 0,
      history: [{ comment: "Objective submitted for manager approval" }],
      keyResults: [{ id: "key-result", completed: false }],
    });
    prisma.goalKeyResult.update.mockResolvedValue({
      id: "key-result",
      name: "Design a stable public API",
      completed: false,
    });

    await run(performanceGoalResolvers.Mutation.updateGoalKeyResult, {
      goalId: "goal",
      keyResultId: "key-result",
      input: {
        name: "Design a stable public API",
        description: "Document and validate the API contract.",
        scope: "INDIVIDUAL",
        priority: "HIGH",
        startsAt: "2026-03-10",
        dueAt: "2026-04-10",
        successMetric: {
          progressType: "PERCENTAGE",
          startValue: 0,
          endValue: 100,
          direction: "INCREASE_FROM",
          autoUpdate: false,
        },
      },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.goalKeyResult.update).toHaveBeenCalledWith({
      where: { id: "key-result" },
      data: { name: "Design a stable public API" },
    });
    expect(prisma.$executeRaw).toHaveBeenCalled();
    expect(prisma.performanceGoal.update).not.toHaveBeenCalled();
  });

  it("loads saved sub-objective details with parent defaults for unset fields", async () => {
    prisma.$queryRaw.mockResolvedValue([{
      progress: 65,
      description: "Milestone details",
      scope: "INDIVIDUAL",
      priority: "MEDIUM",
      startsAt: new Date("2026-03-01T00:00:00.000Z"),
      dueAt: new Date("2026-03-31T00:00:00.000Z"),
      progressType: "PERCENTAGE",
      startValue: 0,
      endValue: 100,
      direction: "INCREASE_FROM",
      metricName: null,
      autoUpdate: false,
      dataSource: null,
      employeeId: "employee",
      employeeCode: "E001",
      firstName: "Alex",
      lastName: "Lee",
      departmentId: "department",
      managerId: "manager",
    }]);

    const details = await performanceGoalResolvers.GoalKeyResult.details(
      { id: "key-result" }, {}, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }),
    );

    expect(details).toMatchObject({
      progress: 65,
      description: "Milestone details",
      startsAt: "2026-03-01",
      dueAt: "2026-03-31",
      successMetric: { progressType: "PERCENTAGE", startValue: 0, endValue: 100 },
      employee: { id: "employee", firstName: "Alex", lastName: "Lee" },
    });
  });

  it("averages approved parent progress from sub-objective percentages", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({ id: "goal", scope: "INDIVIDUAL" });
    prisma.goalKeyResult.findFirst.mockResolvedValue({ id: "key-result" });
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      status: "NOT_STARTED",
      progress: 0,
      history: [{ comment: "Objective approved" }],
      keyResults: [{ id: "key-result", completed: false }],
    });
    prisma.goalKeyResult.update.mockResolvedValue({ id: "key-result", completed: true });
    prisma.$queryRaw.mockResolvedValue([{ progress: 100 }, { progress: 0 }]);

    await run(performanceGoalResolvers.Mutation.updateGoalKeyResult, {
      goalId: "goal",
      keyResultId: "key-result",
      input: { completed: true },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.performanceGoal.update).toHaveBeenCalledWith({
      where: { id: "goal" },
      data: { progress: 50, status: "IN_PROGRESS" },
    });
    expect(prisma.goalHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        goalId: "goal",
        progress: 50,
        status: "IN_PROGRESS",
        comment: "Progress recalculated from sub-objectives",
      }),
    });
  });

  it("updates a sub-objective percentage and recalculates approved parent progress", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({ id: "goal", scope: "INDIVIDUAL" });
    prisma.goalKeyResult.findFirst.mockResolvedValue({ id: "key-result" });
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      status: "IN_PROGRESS",
      progress: 20,
      history: [{ comment: "Objective approved" }],
      keyResults: [{ id: "key-result", completed: false }],
    });
    prisma.goalKeyResult.update.mockResolvedValue({
      id: "key-result",
      name: "Milestone",
      completed: false,
    });
    prisma.$queryRaw.mockResolvedValue([{ progress: 60 }, { progress: 20 }]);

    await run(performanceGoalResolvers.Mutation.updateGoalKeyResult, {
      goalId: "goal",
      keyResultId: "key-result",
      input: { progress: 60 },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.$executeRaw).toHaveBeenCalled();
    expect(prisma.performanceGoal.update).toHaveBeenCalledWith({
      where: { id: "goal" },
      data: { progress: 40, status: "IN_PROGRESS" },
    });
    expect(prisma.goalHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        progress: 40,
        comment: "Progress recalculated from sub-objectives",
      }),
    });
  });

  it("retains pending sub-objective progress without updating its parent before approval", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({ id: "goal", scope: "INDIVIDUAL" });
    prisma.goalKeyResult.findFirst.mockResolvedValue({ id: "key-result" });
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      status: "NOT_STARTED",
      progress: 0,
      history: [{ comment: "Objective submitted for manager approval" }],
      keyResults: [{ id: "key-result", completed: false }],
    });
    prisma.goalKeyResult.update.mockResolvedValue({
      id: "key-result",
      name: "Milestone",
      completed: false,
    });
    prisma.$queryRaw.mockResolvedValue([{ progress: 75 }]);

    await run(performanceGoalResolvers.Mutation.updateGoalKeyResult, {
      goalId: "goal",
      keyResultId: "key-result",
      input: { progress: 75 },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.$executeRaw).toHaveBeenCalled();
    expect(prisma.performanceGoal.update).not.toHaveBeenCalled();
  });

  it("lists only submitted objectives awaiting the manager's review", async () => {
    const pending = {
      id: "pending",
      history: [{ comment: "Objective submitted for manager approval" }],
    };
    const rejected = {
      id: "rejected",
      history: [
        { comment: "Objective submitted for manager approval" },
        { comment: "Objective rejected: update the measure" },
      ],
    };
    prisma.performanceGoal.findMany.mockResolvedValue([pending, rejected]);

    const rows = await run(performanceGoalResolvers.Query.pendingGoalApprovals, {},
      ctxFor(prisma, "MANAGER", { viewerEmployeeId: "manager" }));

    expect(rows).toEqual([{
      ...pending,
      changeRequestPending: false,
      deletionRequested: false,
    }]);
    expect(prisma.performanceGoal.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        employee: { managerId: "manager" },
        history: { some: { comment: { in: ["Objective submitted for manager approval", "Objective resubmitted for manager approval"] } } },
      }),
    }));
  });

  it("approves a pending objective and initializes progress from its sub-objectives", async () => {
    const goal = {
      id: "goal",
      employeeId: "employee",
      employee: { id: "employee", managerId: "manager" },
      updatedAt: new Date("2026-03-04T08:00:00.000Z"),
      progress: 0,
      status: "NOT_STARTED",
      history: [{ comment: "Objective submitted for manager approval" }],
      keyResults: [{ completed: true }, { completed: false }],
    };
    prisma.performanceGoal.findUnique.mockResolvedValue(goal);
    prisma.performanceGoal.updateMany.mockResolvedValue({ count: 1 });
    prisma.$queryRaw.mockResolvedValue([{ progress: 100 }, { progress: 0 }]);

    await run(performanceGoalResolvers.Mutation.reviewGoal, {
      id: "goal",
      decision: "APPROVE",
    }, ctxFor(prisma, "MANAGER", { viewerEmployeeId: "manager" }));

    expect(prisma.performanceGoal.updateMany).toHaveBeenCalledWith({
      where: { id: "goal", updatedAt: goal.updatedAt },
      data: { progress: 50, status: "IN_PROGRESS" },
    });
    expect(prisma.goalHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        goalId: "goal",
        actorId: "manager",
        progress: 50,
        status: "IN_PROGRESS",
        comment: "Objective approved",
      }),
    });
    expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ action: "performance.goal.approve" }),
    }));
  });

  it("rejects a pending objective without increasing its progress", async () => {
    const goal = {
      id: "goal",
      employeeId: "employee",
      employee: { id: "employee", managerId: "manager" },
      updatedAt: new Date("2026-03-04T08:00:00.000Z"),
      progress: 0,
      status: "NOT_STARTED",
      history: [{ comment: "Objective submitted for manager approval" }],
      keyResults: [{ completed: true }],
    };
    prisma.performanceGoal.findUnique.mockResolvedValue(goal);
    prisma.performanceGoal.updateMany.mockResolvedValue({ count: 1 });

    await run(performanceGoalResolvers.Mutation.reviewGoal, {
      id: "goal",
      decision: "REJECT",
      note: "Please clarify the measure.",
    }, ctxFor(prisma, "MANAGER", { viewerEmployeeId: "manager" }));

    expect(prisma.performanceGoal.updateMany).toHaveBeenCalledWith({
      where: { id: "goal", updatedAt: goal.updatedAt },
      data: { progress: 0, status: "NOT_STARTED" },
    });
    expect(prisma.goalHistory.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        progress: 0,
        status: "NOT_STARTED",
        comment: "Objective rejected:Please clarify the measure.",
      }),
    });
  });

  it("does not allow employee progress updates to override sub-objective aggregation", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "employee",
      scope: "INDIVIDUAL",
      status: "IN_PROGRESS",
      progress: 50,
      dueAt: new Date("2026-04-04T00:00:00.000Z"),
    });
    prisma.goalHistory.findMany.mockResolvedValue([{ comment: "Objective approved" }]);
    prisma.goalKeyResult.count.mockResolvedValue(2);

    const error = await failure(run(performanceGoalResolvers.Mutation.updateGoalProgress, {
      id: "goal",
      progress: 75,
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" })));

    expect(error.extensions.code).toBe("BAD_USER_INPUT");
    expect(prisma.performanceGoal.update).not.toHaveBeenCalled();
  });

  it("requires a data source when automatic metric updates are enabled", async () => {
    const error = await failure(run(performanceGoalResolvers.Mutation.createGoal, {
      input: {
        title: "Increase satisfaction", target: "Reach 90", priority: "HIGH",
        startsAt: "2026-03-04", dueAt: "2026-04-04",
        successMetric: {
          progressType: "PERCENTAGE", startValue: 70, endValue: 90, direction: "INCREASE_FROM",
          autoUpdate: true,
        },
      },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" })));
    expect(error.extensions.code).toBe("BAD_USER_INPUT");
    expect(prisma.performanceGoal.create).not.toHaveBeenCalled();
  });

  it("closes a goal by completing its progress, including after its due date", async () => {
    prisma.employee.findMany.mockResolvedValue([{ id: "employee", managerId: null }]);
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "employee",
      scope: "INDIVIDUAL",
      status: "IN_PROGRESS",
      progress: 40,
      startsAt: new Date("2026-03-01T00:00:00.000Z"),
      dueAt: new Date("2026-03-03T00:00:00.000Z"),
    });
    prisma.performanceGoal.update.mockResolvedValue({ id: "goal", status: "COMPLETED", progress: 100 });
    prisma.performanceGoal.findUnique.mockResolvedValue({ id: "goal" });

    await run(performanceGoalResolvers.Mutation.updateGoal, {
      id: "goal",
      input: { status: "COMPLETED" },
    }, ctxFor(prisma, "HR", { viewerEmployeeId: "employee" }));

    expect(prisma.performanceGoal.update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ status: "COMPLETED", progress: 100 }),
    }));
    expect(prisma.goalHistory.create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({
        progress: 100,
        status: "COMPLETED",
        comment: "Objective closed",
      }),
    }));
  });

  it("sends approved-objective edits to the manager instead of applying them immediately", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "employee",
      scope: "INDIVIDUAL",
      status: "IN_PROGRESS",
      progress: 25,
      startsAt: new Date("2026-03-01T00:00:00.000Z"),
      dueAt: new Date("2026-04-04T00:00:00.000Z"),
      history: [
        { comment: "Objective submitted for manager approval" },
        { comment: "Objective approved" },
      ],
      keyResults: [],
    });
    prisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "request-1" }]);
    prisma.employee.findUnique.mockResolvedValue({
      manager: { id: "manager", status: "ACTIVE", user: { isActive: true } },
    });

    await run(performanceGoalResolvers.Mutation.updateGoal, {
      id: "goal",
      input: { title: "Updated objective" },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.performanceGoal.update).not.toHaveBeenCalled();
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(3);
  });

  it("keeps an objective when its deletion request is rejected", async () => {
    prisma.$queryRaw.mockResolvedValueOnce([{
      id: "request-1",
      goalId: "goal",
      keyResultId: null,
      type: "DELETE_GOAL",
      payload: null,
      requestedById: "employee",
    }]);
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      title: "Keep this objective",
      employee: { id: "employee", managerId: "manager" },
      history: [],
      keyResults: [],
    });

    await expect(run(performanceGoalResolvers.Mutation.reviewGoalChangeRequest, {
      id: "request-1",
      decision: "REJECT",
      note: "Keep this objective",
    }, ctxFor(prisma, "MANAGER", { viewerEmployeeId: "manager" }))).resolves.toBe(true);

    expect(prisma.performanceGoal.delete).not.toHaveBeenCalled();
    expect(prisma.$executeRaw).toHaveBeenCalled();
  });

  it("submits an owner deletion request without deleting the goal", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal", employeeId: "owner", scope: "INDIVIDUAL", status: "IN_PROGRESS",
    });
    prisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "request-1" }]);
    prisma.employee.findUnique.mockResolvedValue({
      manager: { id: "manager", status: "ACTIVE", user: { isActive: true } },
    });
    await expect(run(performanceGoalResolvers.Mutation.deleteGoal, { id: "goal" },
      ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "owner" }))).resolves.toBe(true);
    expect(prisma.performanceGoal.findFirst).toHaveBeenCalledWith({
      where: { id: "goal", employeeId: "owner" },
      include: { history: true },
    });
    expect(prisma.performanceGoal.delete).not.toHaveBeenCalled();
    expect(prisma.auditLog.create).not.toHaveBeenCalled();
    expect(prisma.$queryRaw).toHaveBeenCalled();
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
  });

  it("adds a task with its own metric and timeframe", async () => {
    prisma.employee.findMany.mockResolvedValue([{ id: "owner", managerId: "manager" }]);
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "owner",
      scope: "INDIVIDUAL",
      status: "IN_PROGRESS",
      progress: 0,
      startsAt: new Date("2026-10-01T00:00:00.000Z"),
      dueAt: new Date("2026-12-31T00:00:00.000Z"),
      history: [{ comment: "Objective approved" }],
      keyResults: [],
    });
    prisma.goalKeyResult.count.mockResolvedValue(0);
    prisma.goalKeyResult.create.mockResolvedValue({ id: "task-1", name: "Improve NPS" });
    prisma.$queryRaw.mockResolvedValueOnce([{ progress: 0 }]);

    await expect(run(performanceGoalResolvers.Mutation.addGoalKeyResult, {
      goalId: "goal",
      input: {
        name: "Improve NPS",
        description: "Raise customer survey scores",
        scope: "INDIVIDUAL",
        priority: "MEDIUM",
        startsAt: "2026-10-01",
        dueAt: "2026-12-31",
        successMetric: {
          progressType: "PERCENTAGE",
          startValue: 0,
          endValue: 100,
          direction: "INCREASE_FROM",
          autoUpdate: false,
        },
      },
    }, ctxFor(prisma, "HR", { viewerEmployeeId: "manager" }))).resolves.toBe(true);

    expect(prisma.goalKeyResult.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        goalId: "goal",
        name: "Improve NPS",
        description: "Raise customer survey scores",
        startsAt: new Date("2026-10-01T00:00:00.000Z"),
        dueAt: new Date("2026-12-31T00:00:00.000Z"),
        startValue: 0,
        endValue: 100,
        progressType: "PERCENTAGE",
        position: 0,
      }),
    });
  });

  it("queues a new task for manager approval when an employee adds it to an approved objective", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "owner",
      scope: "INDIVIDUAL",
      status: "IN_PROGRESS",
      progress: 0,
      history: [
        { comment: "Objective submitted for manager approval" },
        { comment: "Objective approved" },
      ],
      keyResults: [],
    });
    prisma.$queryRaw
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: "request-1" }])
      .mockResolvedValueOnce([]);
    prisma.employee.findUnique.mockResolvedValue({
      manager: { id: "manager", status: "ACTIVE", user: { isActive: true } },
    });

    await expect(run(performanceGoalResolvers.Mutation.addGoalKeyResult, {
      goalId: "goal",
      input: {
        name: "Improve NPS",
        description: null,
        scope: "INDIVIDUAL",
        priority: "MEDIUM",
        startsAt: "2026-10-01",
        dueAt: "2026-12-31",
        successMetric: {
          progressType: "PERCENTAGE",
          startValue: 0,
          endValue: 100,
          direction: "INCREASE_FROM",
          autoUpdate: false,
        },
      },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "owner" }))).resolves.toBe(true);

    expect(prisma.goalKeyResult.create).not.toHaveBeenCalled();
    expect(prisma.$queryRaw).toHaveBeenCalledTimes(3);
  });

  it("creates a queued task when its manager approves the task request", async () => {
    prisma.$queryRaw
      .mockResolvedValueOnce([{
        id: "request-1",
        goalId: "goal",
        keyResultId: null,
        type: "EDIT_KEY_RESULT",
        payload: {
          name: "Improve NPS",
          description: "Raise customer survey scores",
          scope: "INDIVIDUAL",
          priority: "MEDIUM",
          startsAt: "2026-10-01",
          dueAt: "2026-12-31",
          successMetric: {
            progressType: "PERCENTAGE",
            startValue: 0,
            endValue: 100,
            direction: "INCREASE_FROM",
            autoUpdate: false,
          },
        },
        requestedById: "owner",
      }])
      .mockResolvedValueOnce([{ progress: 0 }])
      .mockResolvedValueOnce([]);
    prisma.performanceGoal.findUnique.mockResolvedValue({
      id: "goal",
      title: "Increase customer satisfaction",
      employeeId: "owner",
      scope: "INDIVIDUAL",
      status: "IN_PROGRESS",
      progress: 0,
      employee: { id: "owner", managerId: "manager" },
      history: [
        { comment: "Objective submitted for manager approval" },
        { comment: "Objective approved" },
      ],
      keyResults: [],
    });
    prisma.goalKeyResult.count.mockResolvedValue(0);
    prisma.goalKeyResult.create.mockResolvedValue({ id: "task-1" });

    await expect(run(performanceGoalResolvers.Mutation.reviewGoalChangeRequest, {
      id: "request-1",
      decision: "APPROVE",
    }, ctxFor(prisma, "MANAGER", { viewerEmployeeId: "manager" }))).resolves.toBe(true);

    expect(prisma.goalKeyResult.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        goalId: "goal",
        name: "Improve NPS",
        description: "Raise customer survey scores",
        position: 0,
      }),
    });
  });

  it("does not allow an employee to request deletion before the objective is approved", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal",
      employeeId: "owner",
      scope: "INDIVIDUAL",
      status: "NOT_STARTED",
      history: [{ comment: "Objective submitted for manager approval" }],
    });

    const error = await failure(run(performanceGoalResolvers.Mutation.deleteGoal, { id: "goal" },
      ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "owner" })));

    expect(error.extensions.code).toBe("CONFLICT");
    expect(error.message).toMatch(/must be approved before requesting deletion/i);
    expect(prisma.$queryRaw).not.toHaveBeenCalled();
    expect(prisma.performanceGoal.delete).not.toHaveBeenCalled();
  });
});

describe("performance feedback visibility", () => {
  it("defaults feedback history to the signed-in employee when no employee ID is supplied", async () => {
    prisma.performanceFeedback.findMany.mockResolvedValue([]);

    await run(performanceFeedbackResolvers.Query.feedbackHistory, {},
      ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.performanceFeedback.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { OR: [{ senderId: "employee" }, { recipientId: "employee" }] },
    }));
  });

  it("allows a recipient's reporting manager to view feedback", async () => {
    prisma.employee.findMany.mockResolvedValue([
      { id: "manager", managerId: null },
      { id: "recipient", managerId: "manager" },
    ]);
    prisma.performanceFeedback.findFirst.mockResolvedValue({
      id: "feedback", senderId: "peer", recipientId: "recipient",
      category: "STRENGTH", visibility: "PRIVATE", message: "Helpful teammate",
      createdAt: new Date("2026-03-04T08:00:00.000Z"),
      sender: {}, recipient: {},
    });

    await run(performanceFeedbackResolvers.Query.feedback, { id: "feedback" },
      ctxFor(prisma, "MANAGER", { viewerEmployeeId: "manager" }));
    expect(prisma.performanceFeedback.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        OR: expect.arrayContaining([{ recipientId: { in: ["recipient"] } }]),
      }),
    }));
  });

  it("does not allow unrelated employees to read peer feedback", async () => {
    const error = await failure(run(performanceFeedbackResolvers.Query.feedback, { id: "feedback" },
      ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "unrelated" })));
    expect(error.extensions.code).toBe("NOT_FOUND");
    expect(prisma.performanceFeedback.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "feedback", OR: [{ senderId: "unrelated" }, { recipientId: "unrelated" }] },
    }));
  });
});

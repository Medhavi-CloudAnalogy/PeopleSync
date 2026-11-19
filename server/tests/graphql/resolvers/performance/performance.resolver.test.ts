import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
    expect(data.keyResults.create).toEqual([
      { name: "Collect survey responses", position: 0 },
      { name: "Review weekly scores", position: 1 },
    ]);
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
    });
    prisma.performanceGoal.update.mockResolvedValue({ id: "goal" });
    prisma.performanceGoal.findUnique.mockResolvedValue({ id: "goal" });
    prisma.goalKeyResult.findMany.mockResolvedValue([{ name: "Finished milestone", completed: true }]);

    await run(performanceGoalResolvers.Mutation.updateGoal, {
      id: "goal",
      input: { keyResults: ["Finished milestone", "New milestone"] },
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

    expect(prisma.goalKeyResult.createMany).toHaveBeenCalledWith({
      data: [
        { goalId: "goal", name: "Finished milestone", position: 0, completed: true },
        { goalId: "goal", name: "New milestone", position: 1, completed: false },
      ],
    });
  });

  it("updates and deletes an accessible key result independently of its parent", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({ id: "goal", scope: "INDIVIDUAL" });
    prisma.goalKeyResult.findFirst.mockResolvedValue({ id: "key-result" });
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
    }, ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "employee" }));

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

  it("allows an owner to delete their goal and writes the audit record in the transaction", async () => {
    prisma.performanceGoal.findFirst.mockResolvedValue({
      id: "goal", employeeId: "owner", scope: "INDIVIDUAL", status: "IN_PROGRESS",
    });
    await expect(run(performanceGoalResolvers.Mutation.deleteGoal, { id: "goal" },
      ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "owner" }))).resolves.toBe(true);
    expect(prisma.performanceGoal.findFirst).toHaveBeenCalledWith({ where: { id: "goal", employeeId: "owner" } });
    expect(prisma.performanceGoal.delete).toHaveBeenCalledWith({ where: { id: "goal" } });
    expect(prisma.auditLog.create).toHaveBeenCalledTimes(1);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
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

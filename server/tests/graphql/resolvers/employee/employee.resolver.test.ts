import { beforeEach, describe, expect, it, vi } from "vitest";

const firebase = vi.hoisted(() => ({
  ensureFirebaseUser: vi.fn(),
  deleteFirebaseUser: vi.fn(),
  setFirebaseUserDisabled: vi.fn(),
}));
vi.mock("../../../../src/utils/firebase-users", () => firebase);

import { employeeResolvers } from "../../../../src/graphql/resolvers/employee/employee.resolver";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = employeeResolvers.Query;
const M = employeeResolvers.Mutation;
const F = employeeResolvers.Employee;

const employeeRow = (over: Record<string, unknown> = {}) => ({
  id: "e2",
  userId: "u2",
  employeeCode: "EMP-0002",
  firstName: "Bob",
  lastName: "Ray",
  status: "ACTIVE",
  phone: "555-1234",
  personalEmail: "bob@home.com",
  gender: "MALE",
  employmentType: "FULL_TIME",
  dateOfBirth: new Date("1990-05-17T00:00:00Z"),
  joinedAt: new Date("2024-01-02T00:00:00Z"),
  probationEndsAt: null,
  exitedAt: null,
  managerId: "mgr1",
  departmentId: "d1",
  designationId: "g1",
  locationId: "l1",
  teamId: null,
  user: { email: "bob@x.com", role: "EMPLOYEE" },
  ...over,
});

beforeEach(() => {
  reset();
  Object.values(firebase).forEach((f) => f.mockReset());
  firebase.ensureFirebaseUser.mockResolvedValue({ uid: "fb-1", created: true });
  firebase.deleteFirebaseUser.mockResolvedValue(undefined);
  firebase.setFirebaseUserDisabled.mockResolvedValue(undefined);
});

describe("Employee field resolvers", () => {
  const field = (name: keyof typeof F, row: unknown, role: string | null, opts = {}) =>
    (F[name] as (...a: unknown[]) => unknown)(row, {}, ctxFor(prisma, role, { userId: "viewer-user", ...opts }));

  it("exposes email and role from the linked user", () => {
    expect(F.email(employeeRow() as never)).toBe("bob@x.com");
    expect(F.role(employeeRow({ user: { email: "a@x.com", role: "HR" } }) as never)).toBe("HR");
  });

  it.each(["HR", "ADMIN", "SUPER_ADMIN"])("lets %s read personal fields", async (role) => {
    expect(await field("phone", employeeRow(), role)).toBe("555-1234");
    expect(await field("personalEmail", employeeRow(), role)).toBe("bob@home.com");
  });

  it("lets the employee read their own personal fields", async () => {
    const row = employeeRow({ userId: "viewer-user" });
    expect(await field("phone", row, "EMPLOYEE")).toBe("555-1234");
  });

  it("lets the direct manager read personal fields", async () => {
    expect(await field("phone", employeeRow({ managerId: "e1" }), "MANAGER", { viewerEmployeeId: "e1" })).toBe("555-1234");
  });

  it("hides personal fields from peers and unrelated managers", async () => {
    for (const name of ["phone", "personalEmail", "gender", "employmentType", "dateOfBirth", "joinedAt", "probationEndsAt", "exitedAt"] as const) {
      expect(await field(name, employeeRow(), "EMPLOYEE")).toBeNull();
      expect(await field(name, employeeRow(), "MANAGER", { viewerEmployeeId: "someone-else" })).toBeNull();
    }
  });

  it("hides personal fields from a viewer without an employee profile", async () => {
    expect(await field("phone", employeeRow(), "MANAGER", { viewerEmployeeId: null })).toBeNull();
  });

  it("hides personal fields when not authenticated", async () => {
    expect(await field("phone", employeeRow(), null)).toBeNull();
  });

  it("does not treat a null manager as a match for a viewer with no profile", async () => {
    expect(await field("phone", employeeRow({ managerId: null }), "MANAGER", { viewerEmployeeId: null })).toBeNull();
  });

  it("formats dates as YYYY-MM-DD and keeps null dates null", async () => {
    expect(await field("dateOfBirth", employeeRow(), "HR")).toBe("1990-05-17");
    expect(await field("joinedAt", employeeRow(), "HR")).toBe("2024-01-02");
    expect(await field("probationEndsAt", employeeRow(), "HR")).toBeNull();
    expect(await field("exitedAt", employeeRow({ exitedAt: new Date("2026-03-04T00:00:00Z") }), "HR")).toBe("2026-03-04");
  });
});

describe("employees query", () => {
  const list = (args: unknown = {}, role: string | null = "EMPLOYEE") => run(Q.employees, args, ctxFor(prisma, role));
  const findArgs = () => prisma.employee.findMany.mock.calls[0][0];
  beforeEach(() => {
    prisma.employee.findMany.mockResolvedValue([]);
    prisma.employee.count.mockResolvedValue(0);
  });

  it("requires authentication", async () => {
    expect(await codeOf(list({}, null))).toBe("UNAUTHENTICATED");
  });

  it("hides exited employees and uses page 1 of 20 by default", async () => {
    prisma.employee.count.mockResolvedValue(42);
    const result = await list();
    expect(findArgs()).toMatchObject({
      where: { status: { not: "EXITED" } },
      skip: 0,
      take: 20,
      orderBy: [{ firstName: "asc" }, { lastName: "asc" }],
    });
    expect(result).toMatchObject({ total: 42, page: 1, pageSize: 20 });
  });

  it("returns exited employees only when that status is requested", async () => {
    await list({ status: "EXITED" });
    expect(findArgs().where.status).toBe("EXITED");
  });

  it("filters by department", async () => {
    await list({ departmentId: "d1" });
    expect(findArgs().where.departmentId).toBe("d1");
  });

  it("searches name, code and email case-insensitively with a trimmed term", async () => {
    await list({ search: "  ann  " });
    expect(findArgs().where.OR).toEqual([
      { firstName: { contains: "ann", mode: "insensitive" } },
      { lastName: { contains: "ann", mode: "insensitive" } },
      { employeeCode: { contains: "ann", mode: "insensitive" } },
      { user: { email: { contains: "ann", mode: "insensitive" } } },
    ]);
  });

  it("treats a blank search as no search", async () => {
    await list({ search: "   " });
    expect(findArgs().where.OR).toBeUndefined();
  });

  it("applies page and pageSize", async () => {
    await list({ page: 4, pageSize: 25 });
    expect(findArgs()).toMatchObject({ skip: 75, take: 25 });
  });

  it.each([{ page: 0 }, { pageSize: 0 }, { pageSize: 101 }, { search: "x".repeat(101) }, { status: "FIRED" }])(
    "rejects invalid args %j",
    async (args) => {
      expect(await codeOf(list(args))).toBe("BAD_USER_INPUT");
    },
  );
});

describe("employee query", () => {
  it("requires authentication", () => {
    expect(() => Q.employee(null, { id: "e1" }, ctxFor(prisma, null))).toThrow();
  });

  it("looks the employee up by id", async () => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow());
    expect(await Q.employee(null, { id: "e2" }, ctxFor(prisma, "EMPLOYEE"))).toMatchObject({ id: "e2" });
    expect(prisma.employee.findUnique.mock.calls[0][0].where).toEqual({ id: "e2" });
  });
});

describe("createEmployee", () => {
  const baseInput = (over: Record<string, unknown> = {}) => ({
    email: "New.Hire@X.com ",
    firstName: " Nia ",
    lastName: "Kay",
    departmentId: "d1",
    designationId: "g1",
    locationId: "l1",
    joinedAt: "2026-10-01",
    ...over,
  });
  const create = (input: unknown = baseInput(), role: string | null = "HR", opts = {}) =>
    run(M.createEmployee, { input }, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.department.findFirst.mockResolvedValue({ id: "d1" });
    prisma.designation.findFirst.mockResolvedValue({ id: "g1" });
    prisma.location.findFirst.mockResolvedValue({ id: "l1" });
    prisma.team.findFirst.mockResolvedValue({ id: "t1" });
    prisma.employee.findFirst.mockResolvedValue({ id: "mgr1" });
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.company.findFirst.mockResolvedValue({ id: "c1" });
    prisma.company.update.mockResolvedValue({ employeeSeq: 7 });
    prisma.user.create.mockResolvedValue({ id: "new-user" });
    prisma.employee.create.mockImplementation(async ({ data }) => ({ id: "new-emp", ...data }));
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(create(baseInput(), null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(create(baseInput(), "MANAGER"))).toBe("FORBIDDEN");
    expect(await codeOf(create(baseInput(), "EMPLOYEE"))).toBe("FORBIDDEN");
    expect(firebase.ensureFirebaseUser).not.toHaveBeenCalled();
  });

  it.each([
    ["an invalid email", { email: "nope" }],
    ["a blank first name", { firstName: "  " }],
    ["a missing last name", { lastName: undefined }],
    ["an unknown gender", { gender: "X" }],
    ["an unknown employment type", { employmentType: "SLAVE" }],
    ["a malformed join date", { joinedAt: "01-10-2026" }],
    ["an impossible join date", { joinedAt: "2026-99-99" }],
    ["a missing department", { departmentId: undefined }],
    ["an oversized phone", { phone: "1".repeat(31) }],
  ])("rejects %s before any lookup", async (_n, over) => {
    expect(await codeOf(create(baseInput(over)))).toBe("BAD_USER_INPUT");
    expect(prisma.department.findFirst).not.toHaveBeenCalled();
    expect(firebase.ensureFirebaseUser).not.toHaveBeenCalled();
  });

  it("rejects a missing input object", async () => {
    expect(await codeOf(create(null))).toBe("BAD_USER_INPUT");
  });

  it.each([
    ["department", () => prisma.department.findFirst.mockResolvedValue(null), /department/i],
    ["designation", () => prisma.designation.findFirst.mockResolvedValue(null), /designation/i],
    ["location", () => prisma.location.findFirst.mockResolvedValue(null), /location/i],
  ])("rejects an unknown or inactive %s", async (_n, arrange, message) => {
    arrange();
    const err = await failure(create());
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(message);
    expect(firebase.ensureFirebaseUser).not.toHaveBeenCalled();
  });

  it("only accepts active org records", async () => {
    await create();
    expect(prisma.department.findFirst).toHaveBeenCalledWith({ where: { id: "d1", isActive: true } });
    expect(prisma.designation.findFirst).toHaveBeenCalledWith({ where: { id: "g1", isActive: true } });
    expect(prisma.location.findFirst).toHaveBeenCalledWith({ where: { id: "l1", isActive: true } });
  });

  it("requires the team to belong to the chosen department", async () => {
    prisma.team.findFirst.mockResolvedValue(null);
    expect((await failure(create(baseInput({ teamId: "t9" })))).message).toMatch(/team not found/i);
    expect(prisma.team.findFirst).toHaveBeenCalledWith({ where: { id: "t9", isActive: true, departmentId: "d1" } });
  });

  it("requires the manager to exist and not be exited", async () => {
    prisma.employee.findFirst.mockResolvedValue(null);
    expect((await failure(create(baseInput({ managerId: "m9" })))).message).toMatch(/manager not found/i);
    expect(prisma.employee.findFirst).toHaveBeenCalledWith({ where: { id: "m9", status: { not: "EXITED" } } });
  });

  it("rejects an email that already has a user (lower-cased lookup)", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: "taken" });
    const err = await failure(create());
    expect(err.message).toMatch(/already exists/i);
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: "new.hire@x.com" } });
    expect(firebase.ensureFirebaseUser).not.toHaveBeenCalled();
  });

  it("fails when the company is not set up", async () => {
    prisma.company.findFirst.mockResolvedValue(null);
    await expect(create()).rejects.toThrow(/company is not set up/i);
  });

  it("creates the user and employee with a sequential code and sensible defaults", async () => {
    const result = await create();

    expect(firebase.ensureFirebaseUser).toHaveBeenCalledWith("new.hire@x.com");
    expect(prisma.company.update).toHaveBeenCalledWith({
      where: { id: "c1" },
      data: { employeeSeq: { increment: 1 } },
      select: { employeeSeq: true },
    });
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: { email: "new.hire@x.com", firebaseUid: "fb-1", role: "EMPLOYEE" },
    });
    expect(prisma.employee.create.mock.calls[0][0].data).toEqual({
      employeeCode: "EMP-0007",
      userId: "new-user",
      firstName: "Nia",
      lastName: "Kay",
      personalEmail: null,
      phone: null,
      dateOfBirth: null,
      gender: null,
      departmentId: "d1",
      designationId: "g1",
      locationId: "l1",
      teamId: null,
      managerId: null,
      employmentType: "FULL_TIME",
      joinedAt: new Date("2026-10-01T00:00:00.000Z"),
      probationEndsAt: null,
    });
    expect(result.id).toBe("new-emp");
  });

  it("stores optional fields when supplied", async () => {
    await create(
      baseInput({
        phone: " 555-0100 ",
        personalEmail: "Nia@Home.com",
        dateOfBirth: "1995-02-03",
        gender: "FEMALE",
        teamId: "t1",
        managerId: "mgr1",
        employmentType: "CONTRACT",
        probationEndsAt: "2027-01-01",
      }),
    );
    expect(prisma.employee.create.mock.calls[0][0].data).toMatchObject({
      phone: "555-0100",
      personalEmail: "nia@home.com",
      dateOfBirth: new Date("1995-02-03T00:00:00.000Z"),
      gender: "FEMALE",
      teamId: "t1",
      managerId: "mgr1",
      employmentType: "CONTRACT",
      probationEndsAt: new Date("2027-01-01T00:00:00.000Z"),
    });
  });

  it("pads the employee code to four digits and grows past it", async () => {
    prisma.company.update.mockResolvedValue({ employeeSeq: 12345 });
    await create();
    expect(prisma.employee.create.mock.calls[0][0].data.employeeCode).toBe("EMP-12345");
  });

  it("audits creation without personal data", async () => {
    await create(baseInput({ phone: "555-0100", dateOfBirth: "1995-02-03", personalEmail: "n@home.com" }), "ADMIN", { userId: "admin-1" });
    const audit = prisma.auditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({ actorId: "admin-1", action: "employee.create", entity: "Employee", entityId: "new-emp" });
    const serialized = JSON.stringify(audit.changes);
    expect(serialized).not.toContain("555-0100");
    expect(serialized).not.toContain("1995");
    expect(serialized).not.toContain("n@home.com");
  });

  it("does not touch Firebase cleanup on success", async () => {
    await create();
    expect(firebase.deleteFirebaseUser).not.toHaveBeenCalled();
  });

  it("removes the newly created Firebase user and maps unique violations when the database write fails", async () => {
    prisma.user.create.mockRejectedValue({ code: "P2002" });
    const err = await failure(create());
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(firebase.deleteFirebaseUser).toHaveBeenCalledWith("fb-1");
  });

  it("keeps a pre-existing Firebase user when the database write fails", async () => {
    firebase.ensureFirebaseUser.mockResolvedValue({ uid: "old", created: false });
    prisma.user.create.mockRejectedValue(new Error("db"));
    await expect(create()).rejects.toThrow("db");
    expect(firebase.deleteFirebaseUser).not.toHaveBeenCalled();
  });

  it("cleans up Firebase and rethrows unexpected errors", async () => {
    const boom = new Error("db down");
    prisma.employee.create.mockRejectedValue(boom);
    await expect(create()).rejects.toBe(boom);
    expect(firebase.deleteFirebaseUser).toHaveBeenCalledWith("fb-1");
  });
});

describe("updateEmployee", () => {
  const update = (id: string, input: unknown, role: string | null = "HR", opts = {}) =>
    run(M.updateEmployee, { id, input }, ctxFor(prisma, role, opts));
  const dataUsed = () => prisma.employee.update.mock.calls[0][0].data;

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow());
    prisma.department.findFirst.mockResolvedValue({ id: "d2" });
    prisma.designation.findFirst.mockResolvedValue({ id: "g2" });
    prisma.location.findFirst.mockResolvedValue({ id: "l2" });
    prisma.team.findFirst.mockResolvedValue({ id: "t2" });
    prisma.employee.findFirst.mockResolvedValue({ id: "m2" });
    prisma.employee.update.mockResolvedValue(employeeRow());
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(update("e2", { firstName: "X" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(update("e2", { firstName: "X" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it.each([
    { firstName: "" },
    { lastName: "x".repeat(101) },
    { gender: "robot" },
    { employmentType: "VOLUNTEER" },
    { dateOfBirth: "nope" },
    { personalEmail: "not-an-email" },
  ])("rejects invalid input %j", async (input) => {
    expect(await codeOf(update("e2", input))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect((await failure(update("x", { firstName: "A" }))).message).toMatch(/not found/i);
  });

  it("will not edit an exited employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow({ status: "EXITED" }));
    expect((await failure(update("e2", { firstName: "A" }))).message).toMatch(/exited/i);
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it.each([
    ["department", { departmentId: "x" }, () => prisma.department.findFirst.mockResolvedValue(null), /department/i],
    ["designation", { designationId: "x" }, () => prisma.designation.findFirst.mockResolvedValue(null), /designation/i],
    ["location", { locationId: "x" }, () => prisma.location.findFirst.mockResolvedValue(null), /location/i],
    ["team", { teamId: "x" }, () => prisma.team.findFirst.mockResolvedValue(null), /team/i],
    ["manager", { managerId: "x" }, () => prisma.employee.findFirst.mockResolvedValue(null), /manager/i],
  ])("rejects an unknown %s", async (_n, input, arrange, message) => {
    arrange();
    const err = await failure(update("e2", input));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(message);
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it("validates the team against the new department when both change", async () => {
    await update("e2", { departmentId: "d2", teamId: "t2" });
    expect(prisma.team.findFirst).toHaveBeenCalledWith({ where: { id: "t2", isActive: true, departmentId: "d2" } });
  });

  it("validates the team against the current department otherwise", async () => {
    await update("e2", { teamId: "t2" });
    expect(prisma.team.findFirst).toHaveBeenCalledWith({ where: { id: "t2", isActive: true, departmentId: "d1" } });
  });

  it("prevents making an employee their own manager", async () => {
    prisma.employee.findFirst.mockResolvedValue({ id: "e2" });
    const err = await failure(update("e2", { managerId: "e2" }));
    expect(err.extensions.code).toBe("BAD_USER_INPUT");
    expect(err.message).toMatch(/own manager/i);
  });

  it("prevents reporting cycles", async () => {
    prisma.employee.findFirst.mockResolvedValue({ id: "m2" });
    prisma.employee.findUnique.mockImplementation(async ({ where }) =>
      where.id === "e2" ? employeeRow() : where.id === "m2" ? { managerId: "e2" } : null,
    );
    const err = await failure(update("e2", { managerId: "m2" }));
    expect(err.message).toMatch(/cycle/i);
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it("updates only the supplied scalar fields and connects relations", async () => {
    await update("e2", { firstName: " Rob ", employmentType: "INTERN", departmentId: "d2", managerId: "m2" });
    expect(dataUsed()).toMatchObject({
      firstName: "Rob",
      employmentType: "INTERN",
      department: { connect: { id: "d2" } },
      manager: { connect: { id: "m2" } },
    });
    expect(dataUsed()).not.toHaveProperty("lastName");
    expect(dataUsed()).not.toHaveProperty("designation");
    expect(dataUsed()).not.toHaveProperty("team");
  });

  it("disconnects the manager when null is passed explicitly", async () => {
    await update("e2", { managerId: null });
    expect(dataUsed().manager).toEqual({ disconnect: true });
    expect(prisma.employee.findFirst).not.toHaveBeenCalled();
  });

  it("disconnects the team when null is passed explicitly", async () => {
    await update("e2", { teamId: null });
    expect(dataUsed().team).toEqual({ disconnect: true });
  });

  it("leaves the manager and team alone when omitted", async () => {
    await update("e2", { firstName: "A" });
    expect(dataUsed()).not.toHaveProperty("manager");
    expect(dataUsed()).not.toHaveProperty("team");
  });

  it("converts date fields", async () => {
    await update("e2", { dateOfBirth: "1991-01-02", probationEndsAt: null });
    expect(dataUsed().dateOfBirth).toEqual(new Date("1991-01-02T00:00:00.000Z"));
    expect(dataUsed().probationEndsAt).toBeNull();
  });

  it("audits only the field names, not their values", async () => {
    await update("e2", { firstName: "Secret", phone: "555-9999" }, "HR", { userId: "hr-user" });
    const audit = prisma.auditLog.create.mock.calls[0][0].data;
    expect(audit).toMatchObject({
      actorId: "hr-user",
      action: "employee.update",
      entityId: "e2",
      changes: { fields: ["firstName", "phone"] },
    });
    expect(JSON.stringify(audit)).not.toContain("555-9999");
  });

  it("does not erase the phone number when it is omitted from the update", async () => {
    await update("e2", { firstName: "Rob" });
    expect(dataUsed()).not.toHaveProperty("phone");
  });

  it("clears the phone when null is sent explicitly", async () => {
    await update("e2", { phone: null });
    expect(dataUsed().phone).toBeNull();
  });
});

describe("exitEmployee", () => {
  const exit = (args: unknown, role: string | null = "HR", opts = {}) =>
    run(M.exitEmployee, args, ctxFor(prisma, role, opts));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow());
    prisma.employee.update.mockResolvedValue(employeeRow({ status: "EXITED" }));
    prisma.user.update.mockResolvedValue({});
    prisma.user.findUnique.mockResolvedValue({ id: "u2", firebaseUid: "fb-2" });
  });

  it("requires authentication and an HR role", async () => {
    expect(await codeOf(exit({ id: "e2", exitedAt: "2026-10-28" }, null))).toBe("UNAUTHENTICATED");
    expect(await codeOf(exit({ id: "e2", exitedAt: "2026-10-28" }, "MANAGER"))).toBe("FORBIDDEN");
  });

  it("rejects a malformed exit date", async () => {
    expect(await codeOf(exit({ id: "e2", exitedAt: "tomorrow" }))).toBe("BAD_USER_INPUT");
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(exit({ id: "x", exitedAt: "2026-10-28" }))).toBe("BAD_USER_INPUT");
  });

  it("refuses to exit someone twice", async () => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow({ status: "EXITED" }));
    expect((await failure(exit({ id: "e2", exitedAt: "2026-10-28" }))).message).toMatch(/already exited/i);
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it("marks the employee exited, deactivates the account and audits", async () => {
    const result = await exit({ id: "e2", exitedAt: "2026-10-28" }, "HR", { userId: "hr-user" });

    expect(prisma.employee.update.mock.calls[0][0]).toMatchObject({
      where: { id: "e2" },
      data: { status: "EXITED", exitedAt: new Date("2026-10-28T00:00:00.000Z") },
    });
    expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: "u2" }, data: { isActive: false } });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "hr-user",
      action: "employee.exit",
      changes: { exitedAt: "2026-10-28" },
    });
    expect(result.status).toBe("EXITED");
  });

  it("disables the Firebase account after the transaction", async () => {
    await exit({ id: "e2", exitedAt: "2026-10-28" });
    expect(firebase.setFirebaseUserDisabled).toHaveBeenCalledWith("fb-2", true);
  });

  it("skips Firebase when the user has no linked uid", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: "u2", firebaseUid: null });
    await exit({ id: "e2", exitedAt: "2026-10-28" });
    expect(firebase.setFirebaseUserDisabled).not.toHaveBeenCalled();
  });
});

describe("changeEmployeeRole", () => {
  const change = (args: unknown, role: string | null = "ADMIN", opts = {}) =>
    run(M.changeEmployeeRole, args, ctxFor(prisma, role, { userId: "actor", ...opts }));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow({ user: { email: "bob@x.com", role: "EMPLOYEE" } }));
    prisma.user.update.mockResolvedValue({});
  });

  it("requires authentication", async () => {
    expect(await codeOf(change({ id: "e2", role: "HR" }, null))).toBe("UNAUTHENTICATED");
  });

  it.each(["HR", "MANAGER", "EMPLOYEE"])("is forbidden for %s", async (role) => {
    expect(await codeOf(change({ id: "e2", role: "HR" }, role))).toBe("FORBIDDEN");
  });

  it("never assigns SUPER_ADMIN", async () => {
    expect((await failure(change({ id: "e2", role: "SUPER_ADMIN" }, "SUPER_ADMIN"))).message).toMatch(/super admin/i);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it("fails for an unknown employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);
    expect(await codeOf(change({ id: "x", role: "HR" }))).toBe("BAD_USER_INPUT");
  });

  it("refuses to change the role of an exited employee", async () => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow({ status: "EXITED", user: { role: "EMPLOYEE" } }));
    expect((await failure(change({ id: "e2", role: "HR" }))).message).toMatch(/exited/i);
  });

  it("refuses to let admins change their own role", async () => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow({ userId: "actor", user: { role: "ADMIN" } }));
    expect((await failure(change({ id: "e2", role: "HR" }))).message).toMatch(/own role/i);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it.each(["ADMIN", "SUPER_ADMIN"])("lets %s promote an employee to MANAGER and audits from/to", async (role) => {
    prisma.employee.findUnique
      .mockResolvedValueOnce(employeeRow({ user: { email: "bob@x.com", role: "EMPLOYEE" } }))
      .mockResolvedValueOnce(employeeRow({ user: { email: "bob@x.com", role: "MANAGER" } }));

    const result = await change({ id: "e2", role: "MANAGER" }, role);

    expect(prisma.user.update).toHaveBeenCalledWith({ where: { id: "u2" }, data: { role: "MANAGER" } });
    expect(prisma.auditLog.create.mock.calls[0][0].data).toMatchObject({
      actorId: "actor",
      action: "employee.role_change",
      entityId: "e2",
      changes: { from: "EMPLOYEE", to: "MANAGER" },
    });
    expect(result.user.role).toBe("MANAGER");
  });

  it("does not let an ADMIN change the role of a SUPER_ADMIN", async () => {
    prisma.employee.findUnique.mockResolvedValue(employeeRow({ user: { email: "root@x.com", role: "SUPER_ADMIN" } }));
    await expect(change({ id: "e2", role: "EMPLOYEE" }, "ADMIN")).rejects.toThrow();
    expect(prisma.user.update).not.toHaveBeenCalled();
  });
});

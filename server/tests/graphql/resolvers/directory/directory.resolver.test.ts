import { beforeEach, describe, expect, it, vi } from "vitest";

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

import { typeDefs } from "../../../../src/graphql/schema";
import { resolvers } from "../../../../src/graphql/resolvers";
import { directoryResolvers } from "../../../../src/graphql/resolvers/directory/directory.resolver";
import { codeOf, createPrismaMock, ctxFor, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = directoryResolvers.Query;

const employeeRow = (over: Record<string, unknown> = {}) => ({
  id: "manager-1",
  employeeCode: "EMP-0002",
  firstName: "Morgan",
  lastName: "Lee",
  phone: "555-0100",
  status: "ACTIVE",
  employmentType: "FULL_TIME",
  joinedAt: new Date("2024-01-02T00:00:00Z"),
  managerId: null,
  user: { email: "morgan@example.com" },
  designation: { title: "Lead" },
  department: { name: "Engineering" },
  team: null,
  location: { name: "Remote" },
  manager: null,
  _count: { reports: 0 },
  ...over,
});

beforeEach(() => reset());

describe("directory GraphQL integration", () => {
  it("includes the directory schema and registers its query resolvers", () => {
    expect(typeDefs.join("\n")).toContain("reportingChain(employeeId: ID): [DirectoryEmployee!]!");
    expect(resolvers.Query.employeeDirectory).toBe(directoryResolvers.Query.employeeDirectory);
    expect(resolvers.Query.reportingChain).toBe(directoryResolvers.Query.reportingChain);
  });
});

describe("reportingChain", () => {
  it("requires authentication", async () => {
    expect(await codeOf(run(Q.reportingChain, {}, ctxFor(prisma, null)))).toBe("UNAUTHENTICATED");
  });

  it("returns the manager chain with phone visibility applied", async () => {
    prisma.employee.findUnique
      .mockResolvedValueOnce({ managerId: "viewer-manager" })
      .mockResolvedValueOnce({ managerId: "manager-1", status: "ACTIVE" })
      .mockResolvedValueOnce(employeeRow());

    const result = await run(
      Q.reportingChain,
      { employeeId: "employee-1" },
      ctxFor(prisma, "EMPLOYEE", { viewerEmployeeId: "viewer-1" }),
    );

    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: "manager-1",
      fullName: "Morgan Lee",
      phone: null,
    });
  });

  describe("orgTree", () => {
    it("promotes active employees whose manager exited to tree roots", async () => {
      prisma.employee.findMany.mockResolvedValue([]);

      await run(Q.orgTree, {}, ctxFor(prisma, "EMPLOYEE"));

      expect(prisma.employee.findMany.mock.calls[0][0].where).toEqual({
        status: { not: "EXITED" },
        OR: [{ managerId: null }, { manager: { status: "EXITED" } }],
      });
    });
  });
});

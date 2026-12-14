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

import { profileResolvers } from "../../../../src/graphql/resolvers/profile/profile.resolver";
import { resolvers } from "../../../../src/graphql/resolvers";
import { codeOf, createPrismaMock, ctxFor, failure, run } from "../../../helpers/attorg-mocks";

const { prisma, reset } = createPrismaMock();
const Q = profileResolvers.Query;
const M = profileResolvers.Mutation;

beforeEach(() => {
  reset();
});

describe("Employee.profileDetails", () => {
  it("is registered and provides empty details when the employee has no profile row", async () => {
    const resolver = resolvers.Employee.profileDetails;

    if (typeof resolver !== "function") {
      throw new Error("Employee.profileDetails resolver is not registered");
    }

    const result = await Reflect.apply(resolver, null, [
      { id: "e1", userId: "u1", managerId: null, profileDetails: null },
      {},
      ctxFor(prisma, "EMPLOYEE", { userId: "u1" }),
    ]);

    expect(result).toMatchObject({
      whatILoveAboutJob: null,
      interestsAndHobbies: null,
      totalWorkExperienceBeforeJoining: null,
      skills: [],
      education: [],
      familyMembers: [],
      previousExperience: [],
      jobDetails: {},
    });
  });
});

describe("myProfile", () => {
  const query = (role: string | null, userId = "u1") =>
    run(Q.myProfile, {}, ctxFor(prisma, role, { userId }));

  it("requires authentication", async () => {
    expect(await codeOf(query(null))).toBe("UNAUTHENTICATED");
    expect(prisma.employee.findUnique).not.toHaveBeenCalled();
  });

  it("fetches only the signed-in user's employee profile", async () => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e1" });

    await query("EMPLOYEE", "u1");

    expect(prisma.employee.findUnique).toHaveBeenCalledWith({
      where: { userId: "u1" },
      include: expect.objectContaining({ department: true, designation: true, location: true }),
    });
  });
});

describe("updateMyProfile", () => {
  const update = (input: unknown, role: string | null = "EMPLOYEE", userId = "u1") =>
    run(M.updateMyProfile, { input }, ctxFor(prisma, role, { userId }));

  beforeEach(() => {
    prisma.employee.findUnique.mockResolvedValue({ id: "e1" });
    prisma.employee.update.mockResolvedValue({ id: "e1" });
  });

  it("requires authentication", async () => {
    expect(await codeOf(update({ phone: "555-0101" }, null))).toBe("UNAUTHENTICATED");
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it("updates the employee linked to the signed-in user and audits changed field names only", async () => {
    await update({ phone: " 555-0101 ", dateOfBirth: "1998-02-14", gender: "FEMALE" });

    expect(prisma.employee.findUnique).toHaveBeenNthCalledWith(1, {
      where: { userId: "u1" },
      include: { profileDetails: true },
    });
    expect(prisma.employee.update).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: "e1" },
      data: {
        phone: "555-0101",
        dateOfBirth: new Date("1998-02-14T00:00:00.000Z"),
        gender: "FEMALE",
      },
    }));
    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorId: "u1",
        action: "employee.profile_update",
        entity: "Employee",
        entityId: "e1",
        changes: { fields: ["phone", "dateOfBirth", "gender"] },
      },
    });
  });

  describe("updateEmployeeProfile", () => {
    const update = (role: string | null, input: unknown, userId = "hr-user") =>
      run(M.updateEmployeeProfile, { employeeId: "e2", input }, ctxFor(prisma, role, { userId }));

    it.each(["HR", "ADMIN"])("%s can update another employee's profile", async (role) => {
      prisma.employee.findUnique.mockResolvedValue({ id: "e2" });

      await update(role, {
        previousExperience: [{ companyName: "Example Co", jobTitle: "Engineer" }],
      });

      expect(prisma.employee.findUnique).toHaveBeenCalledWith({
        where: { id: "e2" },
        include: { profileDetails: true },
      });
      expect(prisma.employeeProfileDetails.upsert).toHaveBeenCalledWith(expect.objectContaining({
        where: { employeeId: "e2" },
        update: expect.objectContaining({
          previousExperience: [{ companyName: "Example Co", jobTitle: "Engineer" }],
        }),
      }));
      expect(prisma.auditLog.create).toHaveBeenCalledWith(expect.objectContaining({
        data: expect.objectContaining({
          actorId: "hr-user",
          entity: "Employee",
          entityId: "e2",
        }),
      }));
    });

    it("denies profile edits by employee-role users", async () => {
      expect(await codeOf(update("EMPLOYEE", { currentAddress: "1 Main Street" }))).toBe("FORBIDDEN");
      expect(prisma.employee.findUnique).not.toHaveBeenCalled();
      expect(prisma.employeeProfileDetails.upsert).not.toHaveBeenCalled();
    });
  });

  it("prevents employees from editing job details", async () => {
    expect(await codeOf(update({ jobDetails: { shift: "Day shift" } }))).toBe("FORBIDDEN");
    expect(prisma.employeeProfileDetails.upsert).not.toHaveBeenCalled();
  });

  it("allows HR to persist profile sections and nested job details", async () => {
    await update({
      currentAddress: "12 Garden Street",
      whatILoveAboutJob: "Building helpful products",
      interestsAndHobbies: "Reading and hiking",
      totalWorkExperienceBeforeJoining: "5 years 3 months",
      skills: ["TypeScript", "GraphQL"],
      education: [{ qualification: "B.Tech", institution: "North University" }],
      familyMembers: [{ name: "Sam", relation: "Sibling" }],
      previousExperience: [{ companyName: "Example Co", jobTitle: "Engineer" }],
      jobDetails: { shift: "Day shift", weeklyOffPolicy: "Saturday and Sunday" },
    }, "HR");

    expect(prisma.employeeProfileDetails.upsert).toHaveBeenCalledWith({
      where: { employeeId: "e1" },
      create: expect.objectContaining({
        employeeId: "e1",
        currentAddress: "12 Garden Street",
        whatILoveAboutJob: "Building helpful products",
        interestsAndHobbies: "Reading and hiking",
        totalWorkExperienceBeforeJoining: "5 years 3 months",
        skills: ["TypeScript", "GraphQL"],
        education: [{ qualification: "B.Tech", institution: "North University" }],
        familyMembers: [{ name: "Sam", relation: "Sibling" }],
        previousExperience: [{ companyName: "Example Co", jobTitle: "Engineer" }],
        jobDetails: { shift: "Day shift", weeklyOffPolicy: "Saturday and Sunday" },
      }),
      update: expect.objectContaining({
        currentAddress: "12 Garden Street",
        whatILoveAboutJob: "Building helpful products",
        interestsAndHobbies: "Reading and hiking",
        totalWorkExperienceBeforeJoining: "5 years 3 months",
        skills: ["TypeScript", "GraphQL"],
        jobDetails: { shift: "Day shift", weeklyOffPolicy: "Saturday and Sunday" },
      }),
    });
  });

  it("rejects invalid email and date inputs before writing", async () => {
    expect(await codeOf(update({ personalEmail: "not-an-email" }))).toBe("BAD_USER_INPUT");
    expect(await codeOf(update({ dateOfBirth: "14-02-1998" }))).toBe("BAD_USER_INPUT");
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });

  it("returns a clear error if the signed-in user has no employee profile", async () => {
    prisma.employee.findUnique.mockResolvedValue(null);

    expect((await failure(update({ phone: "555-0101" }))).message).toMatch(/employee profile not found/i);
    expect(prisma.employee.update).not.toHaveBeenCalled();
  });
});

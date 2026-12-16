import { randomUUID } from "node:crypto";
import { GraphQLError } from "graphql";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { employeeProfileInclude } from "../employee/employee.select";
import { canViewPersonal } from "../employee/employee.access";
import { parseInput } from "../../../utils/validation";
import { HR_ROLES, requireAuth, requireRole } from "../../../utils/guards";
import { writeAudit } from "../../../utils/audit";
import {
  PROFILE_PHOTO_CLEANUP_DELAY_MS,
  PROFILE_PHOTO_MAX_BYTES,
  PROFILE_PHOTO_TYPES,
  PROFILE_PHOTO_UPLOAD_TTL_SECONDS,
  signProfilePhotoUpload,
  verifyProfilePhoto,
} from "../../../utils/profile-photo-storage";
import { jobDetailsSchema } from "./profile.validation";

const dateField = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD")
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
  }, "Invalid date");
const optionalText = (max: number) =>
  z.string().trim().max(max).transform((value) => value || null).nullable().optional();

const educationSchema = z.object({
  qualification: z.string().trim().min(1).max(100),
  branch: optionalText(150),
  degree: optionalText(150),
  grade: optionalText(50),
  institution: optionalText(200),
  location: optionalText(150),
  startedAt: optionalText(30),
  completedAt: optionalText(30),
}).strict();

const familyMemberSchema = z.object({
  name: z.string().trim().min(1).max(100),
  relation: z.string().trim().min(1).max(50),
  dateOfBirth: dateField.nullable().optional(),
  contactNumber: optionalText(30),
}).strict();

const experienceSchema = z.object({
  companyName: z.string().trim().min(1).max(150),
  jobTitle: optionalText(150),
  startDate: optionalText(30),
  endDate: optionalText(30),
  totalTenure: optionalText(50),
}).strict();

const updateMyProfileSchema = z.object({
  phone: z.string().trim().max(30).nullable().optional(),
  personalEmail: z.string().trim().toLowerCase().pipe(z.email().max(254)).nullable().optional(),
  dateOfBirth: dateField.nullable().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullable().optional(),
  middleName: optionalText(100),
  displayName: optionalText(150),
  maritalStatus: optionalText(50),
  bloodGroup: optionalText(10),
  physicallyHandicapped: z.boolean().nullable().optional(),
  nationality: optionalText(100),
  workNumber: optionalText(30),
  residenceNumber: optionalText(30),
  currentAddress: optionalText(1000),
  permanentAddress: optionalText(1000),
  professionalSummary: optionalText(2000),
  totalWorkExperienceBeforeJoining: optionalText(100),
  whatILoveAboutJob: optionalText(2000),
  interestsAndHobbies: optionalText(2000),
  skills: z.array(z.string().trim().min(1).max(100)).max(100).nullable().optional(),
  education: z.array(educationSchema).max(30).nullable().optional(),
  familyMembers: z.array(familyMemberSchema).max(20).nullable().optional(),
  previousExperience: z.array(experienceSchema).max(30).nullable().optional(),
  jobDetails: jobDetailsSchema.nullable().optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one profile field to update");

type ProfileRow = Prisma.EmployeeProfileDetailsGetPayload<Record<string, never>>;
type ProfileEmployee = Prisma.EmployeeGetPayload<{ include: typeof employeeProfileInclude }>;
type ProfileEmployeeParent = ProfileEmployee & { profileDetails?: ProfileRow | null };
type UpdateMyProfileInput = z.infer<typeof updateMyProfileSchema>;

const badInput = (message: string) =>
  new GraphQLError(message, { extensions: { code: "BAD_USER_INPUT" } });

const photoUploadInput = z.object({
  contentType: z.enum(PROFILE_PHOTO_TYPES),
  fileSize: z.number().int().min(1).max(PROFILE_PHOTO_MAX_BYTES),
});

const photoKeyInput = z.string().min(1).max(200);

async function profilePhotoOwner(ctx: GraphQLContext) {
  const user = requireAuth(ctx);
  const employee = await ctx.prisma.employee.findUnique({
    where: { userId: user.id },
    select: { id: true, profilePhotoKey: true },
  });
  if (!employee) {
    throw new GraphQLError("No employee profile is linked to this account", { extensions: { code: "FORBIDDEN" } });
  }
  return { ...employee, userId: user.id };
}

type PhotoOwner = Awaited<ReturnType<typeof profilePhotoOwner>>;

async function changePhoto(ctx: GraphQLContext, owner: PhotoOwner, objectKey: string | null) {
  return ctx.prisma.$transaction(async (tx) => {
    const change = await tx.employee.updateMany({
      where: { id: owner.id, profilePhotoKey: owner.profilePhotoKey },
      data: { profilePhotoKey: objectKey },
    });
    if (!change.count) {
      throw new GraphQLError("Your profile photo changed. Refresh and try again.", { extensions: { code: "CONFLICT" } });
    }
    if (objectKey) {
      const claimed = await tx.profilePhotoCleanup.deleteMany({
        where: { objectKey, uploadExpiresAt: { gt: new Date() } },
      });
      if (!claimed.count) throw badInput("This photo upload has expired. Choose the photo again.");
    }
    if (owner.profilePhotoKey) {
      await tx.profilePhotoCleanup.create({
        data: {
          objectKey: owner.profilePhotoKey,
          // Keep the old key occupied until its presigned upload has expired.
          deleteAfter: new Date(Date.now() + PROFILE_PHOTO_CLEANUP_DELAY_MS),
        },
      });
    }
    await writeAudit(tx, owner.userId, {
      action: objectKey ? "employee.profilePhoto.update" : "employee.profilePhoto.remove",
      entity: "Employee",
      entityId: owner.id,
    });
    return true;
  });
}

const toJson = (value: unknown): Prisma.InputJsonValue =>
  JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;

const textValue = (value: string | null | undefined, previous: string | null | undefined) =>
  value === undefined ? previous ?? null : value;

function emptyProfileDetails() {
  return {
    middleName: null,
    displayName: null,
    maritalStatus: null,
    bloodGroup: null,
    physicallyHandicapped: null,
    nationality: null,
    workNumber: null,
    residenceNumber: null,
    currentAddress: null,
    permanentAddress: null,
    professionalSummary: null,
    totalWorkExperienceBeforeJoining: null,
    whatILoveAboutJob: null,
    interestsAndHobbies: null,
    skills: [],
    education: [],
    familyMembers: [],
    previousExperience: [],
    jobDetails: {},
  };
}

async function saveProfileUpdate(
  ctx: GraphQLContext,
  where: Prisma.EmployeeWhereUniqueInput,
  actorId: string,
  input: UpdateMyProfileInput,
) {
  return ctx.prisma.$transaction(async (tx) => {
    const employee = await tx.employee.findUnique({
      where,
      include: { profileDetails: true },
    });
    if (!employee) throw badInput("Employee profile not found");

    const previous = employee.profileDetails;
    const detailsData = {
      middleName: textValue(input.middleName, previous?.middleName),
      displayName: textValue(input.displayName, previous?.displayName),
      maritalStatus: textValue(input.maritalStatus, previous?.maritalStatus),
      bloodGroup: textValue(input.bloodGroup, previous?.bloodGroup),
      physicallyHandicapped: input.physicallyHandicapped === undefined
        ? previous?.physicallyHandicapped ?? null
        : input.physicallyHandicapped,
      nationality: textValue(input.nationality, previous?.nationality),
      workNumber: textValue(input.workNumber, previous?.workNumber),
      residenceNumber: textValue(input.residenceNumber, previous?.residenceNumber),
      currentAddress: textValue(input.currentAddress, previous?.currentAddress),
      permanentAddress: textValue(input.permanentAddress, previous?.permanentAddress),
      professionalSummary: textValue(input.professionalSummary, previous?.professionalSummary),
      totalWorkExperienceBeforeJoining: textValue(
        input.totalWorkExperienceBeforeJoining,
        previous?.totalWorkExperienceBeforeJoining,
      ),
      whatILoveAboutJob: textValue(input.whatILoveAboutJob, previous?.whatILoveAboutJob),
      interestsAndHobbies: textValue(input.interestsAndHobbies, previous?.interestsAndHobbies),
      skills: input.skills === undefined ? previous?.skills ?? [] : input.skills ?? [],
      education: toJson(input.education === undefined ? previous?.education ?? [] : input.education ?? []),
      familyMembers: toJson(input.familyMembers === undefined ? previous?.familyMembers ?? [] : input.familyMembers ?? []),
      previousExperience: toJson(input.previousExperience === undefined ? previous?.previousExperience ?? [] : input.previousExperience ?? []),
      jobDetails: toJson(input.jobDetails === undefined ? previous?.jobDetails ?? {} : input.jobDetails ?? {}),
    };
    await tx.employeeProfileDetails.upsert({
      where: { employeeId: employee.id },
      create: { employeeId: employee.id, ...detailsData },
      update: detailsData,
    });

    const employeeData = {
      ...(input.phone !== undefined && { phone: input.phone || null }),
      ...(input.personalEmail !== undefined && { personalEmail: input.personalEmail || null }),
      ...(input.dateOfBirth !== undefined && {
        dateOfBirth: input.dateOfBirth ? new Date(`${input.dateOfBirth}T00:00:00.000Z`) : null,
      }),
      ...(input.gender !== undefined && { gender: input.gender }),
    };
    if (Object.keys(employeeData).length) {
      await tx.employee.update({ where: { id: employee.id }, data: employeeData });
    }

    await writeAudit(tx, actorId, {
      action: "employee.profile_update",
      entity: "Employee",
      entityId: employee.id,
      changes: { fields: Object.keys(input) },
    });

    return tx.employee.findUnique({
      where: { id: employee.id },
      include: employeeProfileInclude,
    });
  });
}

export const profileResolvers = {
  Employee: {
    profileDetails: async (employee: ProfileEmployeeParent, _args: unknown, ctx: GraphQLContext) => {
      if (!(await canViewPersonal(ctx, employee))) return emptyProfileDetails();
      const details = employee.profileDetails === undefined
        ? await ctx.prisma.employeeProfileDetails.findUnique({ where: { employeeId: employee.id } })
        : employee.profileDetails;
      if (!details) return emptyProfileDetails();

      return {
        ...details,
        education: z.array(educationSchema).parse(details.education ?? []),
        familyMembers: z.array(familyMemberSchema).parse(details.familyMembers ?? []),
        previousExperience: z.array(experienceSchema).parse(details.previousExperience ?? []),
        jobDetails: jobDetailsSchema.parse(details.jobDetails ?? {}),
      };
    },
  },

  Query: {
    myProfile: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      return ctx.prisma.employee.findUnique({
        where: { userId: user.id },
        include: employeeProfileInclude,
      });
    },
  },

  Mutation: {
    createProfilePhotoUploadUrl: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const owner = await profilePhotoOwner(ctx);
      const { contentType, fileSize } = parseInput(photoUploadInput, args);
      const objectKey = `profile-photos/${owner.id}/${randomUUID()}`;
      const signingDate = new Date();
      const uploadExpiresAt = new Date(signingDate.getTime() + PROFILE_PHOTO_UPLOAD_TTL_SECONDS * 1000);
      const uploadUrl = await signProfilePhotoUpload(objectKey, contentType, fileSize, signingDate);
      await ctx.prisma.profilePhotoCleanup.create({
        data: {
          objectKey,
          uploadExpiresAt,
          deleteAfter: new Date(uploadExpiresAt.getTime() + PROFILE_PHOTO_CLEANUP_DELAY_MS),
        },
      });
      return { uploadUrl, objectKey };
    },

    registerProfilePhoto: async (_: unknown, args: { objectKey: string }, ctx: GraphQLContext) => {
      const owner = await profilePhotoOwner(ctx);
      const objectKey = parseInput(photoKeyInput, args.objectKey);
      if (!objectKey.startsWith(`profile-photos/${owner.id}/`)) {
        throw badInput("Upload key does not match your profile");
      }
      if (owner.profilePhotoKey === objectKey) return true;

      const pending = await ctx.prisma.profilePhotoCleanup.findUnique({ where: { objectKey } });
      if (!pending?.uploadExpiresAt || pending.uploadExpiresAt <= new Date()) {
        throw badInput("This photo upload has expired. Choose the photo again.");
      }
      const validPhoto = await verifyProfilePhoto(objectKey).catch((err: unknown) => {
        if (err instanceof Error && err.name === "NoSuchKey") return false;
        throw err;
      });
      if (!validPhoto) throw badInput("Choose a valid JPEG or PNG image up to 2 MB");
      return changePhoto(ctx, owner, objectKey);
    },

    removeProfilePhoto: async (_: unknown, __: unknown, ctx: GraphQLContext) => {
      const owner = await profilePhotoOwner(ctx);
      return owner.profilePhotoKey ? changePhoto(ctx, owner, null) : true;
    },

    updateMyProfile: async (_: unknown, args: { input?: unknown }, ctx: GraphQLContext) => {
      const user = requireAuth(ctx);
      const input: UpdateMyProfileInput = parseInput(updateMyProfileSchema, args.input);
      if (input.jobDetails !== undefined) requireRole(ctx, ...HR_ROLES);

      return saveProfileUpdate(ctx, { userId: user.id }, user.id, input);
    },
    updateEmployeeProfile: async (
      _: unknown,
      args: { employeeId: string; input?: unknown },
      ctx: GraphQLContext,
    ) => {
      const actor = requireRole(ctx, ...HR_ROLES);
      const input: UpdateMyProfileInput = parseInput(updateMyProfileSchema, args.input);
      return saveProfileUpdate(ctx, { id: args.employeeId }, actor.id, input);
    },
  },
};

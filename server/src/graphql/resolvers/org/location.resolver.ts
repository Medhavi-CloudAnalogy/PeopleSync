import { z } from "zod";
import { GraphQLError } from "graphql";
import type { Prisma } from "@prisma/client";
import type { GraphQLContext } from "../../context";
import { requireAuth, requireRole } from "../../../utils/guards";
import { parseInput, pageInput } from "../../../utils/validation";
import { writeAudit } from "../../../utils/audit";

const optionalText = (max: number) =>
  z.string().trim().max(max).nullish().transform((v) => v || null);

const createLocationInput = z.object({
  name: z.string().trim().min(2).max(100),
  address: optionalText(255),
  city: optionalText(100),
  country: optionalText(100),
});

const updateLocationInput = createLocationInput.extend({ id: z.string().min(1).max(50) });

export const locationResolvers = {
  Query: {
    locations: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      requireAuth(ctx);
      const { page, pageSize, search, isActive, sort } = parseInput(pageInput.extend({
        isActive: z.boolean().nullish(),
        sort: z.enum(["name_asc", "name_desc", "created_desc"]).nullish(),
      }), args);

      const where: Prisma.LocationWhereInput = {
        isActive: isActive ?? true,
        ...(search && {
          OR: [
            { name: { contains: search, mode: "insensitive" } },
            { city: { contains: search, mode: "insensitive" } },
          ],
        }),
      };

      const [items, total] = await ctx.prisma.$transaction([
        ctx.prisma.location.findMany({
          where,
          orderBy: sort === "created_desc" ? { createdAt: "desc" } : { name: sort === "name_desc" ? "desc" : "asc" },
          skip: (page - 1) * pageSize,
          take: pageSize,
        }),
        ctx.prisma.location.count({ where }),
      ]);

      return { items, total, page, pageSize };
    },
  },
  Mutation: {
    updateLocation: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const { id, ...data } = parseInput(updateLocationInput, args);

      const existing = await ctx.prisma.location.findFirst({ where: { id, isActive: true } });
      if (!existing) {
        throw new GraphQLError("Location not found", { extensions: { code: "BAD_USER_INPUT" } });
      }

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const location = await tx.location.update({ where: { id }, data });
          await writeAudit(tx, actor.id, {
            action: "location.update",
            entity: "Location",
            entityId: location.id,
            changes: {
              name: { from: existing.name, to: location.name },
              address: { from: existing.address, to: location.address },
              city: { from: existing.city, to: location.city },
              country: { from: existing.country, to: location.country },
            },
          });
          return location;
        });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw new GraphQLError("A location with that name already exists", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        throw e;
      }
    },
    createLocation: async (_: unknown, args: unknown, ctx: GraphQLContext) => {
      const actor = requireRole(ctx, "SUPER_ADMIN", "ADMIN", "HR");
      const input = parseInput(createLocationInput, args);

      try {
        return await ctx.prisma.$transaction(async (tx) => {
          const location = await tx.location.create({ data: input });
          await writeAudit(tx, actor.id, {
            action: "location.create",
            entity: "Location",
            entityId: location.id,
            changes: {
              name: location.name,
              address: location.address,
              city: location.city,
              country: location.country,
            },
          });
          return location;
        });
      } catch (e) {
        if ((e as { code?: string }).code === "P2002") {
          throw new GraphQLError("A location with that name already exists", {
            extensions: { code: "BAD_USER_INPUT" },
          });
        }
        throw e;
      }
    },
  },
};

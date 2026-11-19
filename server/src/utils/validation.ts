import { z } from "zod";
import { GraphQLError } from "graphql";

export function parseInput<T extends z.ZodType>(schema: T, input: unknown): z.infer<T> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new GraphQLError("Invalid input", {
      extensions: {
        code: "BAD_USER_INPUT",
        fields: z.flattenError(result.error).fieldErrors,
      },
    });
  }
  return result.data;
}

// Shared paging and search args. Extend it per module: pageInput.extend({ status: ... })
export const pageInput = z.object({
  page: z.number().int().min(1).nullish().transform((v) => v ?? 1),
  pageSize: z.number().int().min(1).max(100).nullish().transform((v) => v ?? 20),
  search: z.string().trim().max(100).nullish().transform((v) => v || undefined),
});

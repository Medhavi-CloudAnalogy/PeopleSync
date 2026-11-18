import { GraphQLError } from "graphql";
// Walks the manager chain from candidateManagerId upward. Throws if it ever reaches employeeId.
export async function assertNoManagerCycle(
  prisma: { employee: { findUnique: (args: {
    where: { id: string };
    select: { managerId: true };
  }) => PromiseLike<{ managerId: string | null } | null> } },
  employeeId: string,
  candidateManagerId: string
) {
  if (candidateManagerId === employeeId) {
    throw new GraphQLError("An employee cannot be their own manager", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  let currentId: string | null = candidateManagerId;
  const seen = new Set<string>();

  while (currentId) {
    if (currentId === employeeId) {
      throw new GraphQLError("That would create a reporting cycle", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
    if (seen.has(currentId)) break; // corrupt data already; don't loop forever
    seen.add(currentId);

    const next: { managerId: string | null } | null = await prisma.employee.findUnique({
      where: { id: currentId },
      select: { managerId: true },
    });
    currentId = next?.managerId ?? null;
  }
}
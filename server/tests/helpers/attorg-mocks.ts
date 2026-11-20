import type { GraphQLError } from "graphql";
import { vi, type Mock } from "vitest";
import type { GraphQLContext } from "../../src/graphql/context";

type AnyFn = (...args: any[]) => any;

/**
 * A prisma double whose `prisma.model.method` members are created on first use as vi.fn().
 * `$transaction` runs callbacks against the same mock and resolves array forms.
 * `auditLog.create` resolves by default so audited writes work without setup.
 * Call `reset()` in beforeEach: it clears every mock back to these defaults.
 */
export function createPrismaMock() {
  const fns = new Map<string, Mock<AnyFn>>();
  const models = new Map<string, Record<string, Mock<AnyFn>>>();
  const defaults: Record<string, AnyFn> = { "auditLog.create": async () => ({}) };
  const executeRaw = vi.fn(async () => 1);
  const queryRaw = vi.fn(async () => []);

  // eslint-disable-next-line prefer-const
  let prisma: any;
  const transaction = vi.fn(async (arg: unknown) =>
    Array.isArray(arg) ? Promise.all(arg) : (arg as AnyFn)(prisma),
  );

  const modelProxy = (model: string) => {
    let proxy = models.get(model);
    if (proxy) return proxy;
    proxy = new Proxy({} as Record<string, Mock<AnyFn>>, {
      get(_t, method: string) {
        const key = `${model}.${method}`;
        let fn = fns.get(key);
        if (!fn) {
          fn = vi.fn(defaults[key]);
          fns.set(key, fn);
        }
        return fn;
      },
    });
    models.set(model, proxy);
    return proxy;
  };

  prisma = new Proxy({} as Record<string, unknown>, {
    get(_t, prop: string) {
      if (prop === "$transaction") return transaction;
      if (prop === "$executeRaw") return executeRaw;
      if (prop === "$queryRaw") return queryRaw;
      return modelProxy(prop);
    },
  });

  const reset = () => {
    fns.forEach((fn) => fn.mockReset());
    executeRaw.mockReset().mockResolvedValue(1);
    queryRaw.mockReset().mockResolvedValue([]);
    transaction.mockReset().mockImplementation(async (arg: unknown) =>
      Array.isArray(arg) ? Promise.all(arg) : (arg as AnyFn)(prisma),
    );
  };

  return { prisma, reset, transaction };
}

export type PrismaMock = ReturnType<typeof createPrismaMock>["prisma"];

type CtxOptions = {
  userId?: string;
  /** Employee id of the viewer; null means the account has no employee profile. */
  viewerEmployeeId?: string | null;
};

export const ctxFor = (prisma: unknown, role: string | null, opts: CtxOptions = {}) =>
  ({
    prisma,
    user: role ? { id: opts.userId ?? "u1", role } : null,
    ip: "10.0.0.1",
    userAgent: "vitest",
    getViewerEmployeeId: async () => (opts.viewerEmployeeId === undefined ? "e1" : opts.viewerEmployeeId),
  }) as unknown as GraphQLContext;

export const run = (resolver: unknown, args: unknown, ctx: GraphQLContext) =>
  (resolver as (...a: unknown[]) => Promise<any>)(null, args, ctx);

export const failure = async (p: Promise<unknown>) => {
  try {
    await p;
  } catch (e) {
    return e as GraphQLError;
  }
  throw new Error("expected the call to fail");
};

export const codeOf = async (p: Promise<unknown>) => (await failure(p)).extensions.code;

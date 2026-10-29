import { beforeEach, describe, expect, it, vi } from "vitest";

const { auth, logger } = vi.hoisted(() => ({
  auth: {
    createUser: vi.fn(),
    getUserByEmail: vi.fn(),
    deleteUser: vi.fn(),
    updateUser: vi.fn(),
  },
  logger: { error: vi.fn(), info: vi.fn() },
}));

vi.mock("firebase-admin", () => ({ default: {} }));
vi.mock("../../src/config/firebase", () => ({ auth }));
vi.mock("../../src/config/logger", () => ({ default: logger }));

import {
  deleteFirebaseUser,
  ensureFirebaseUser,
  setFirebaseUserDisabled,
} from "../../src/utils/firebase-users";

beforeEach(() => {
  Object.values(auth).forEach((fn) => fn.mockReset());
  logger.error.mockReset();
});

describe("ensureFirebaseUser", () => {
  it("creates an unverified user with a random password", async () => {
    auth.createUser.mockResolvedValue({ uid: "uid-1" });

    const result = await ensureFirebaseUser("a@x.com");

    expect(result).toEqual({ uid: "uid-1", created: true });
    const arg = auth.createUser.mock.calls[0][0];
    expect(arg).toMatchObject({ email: "a@x.com", emailVerified: false });
    expect(arg.password.length).toBeGreaterThanOrEqual(32);
  });

  it("uses a different password for every user", async () => {
    auth.createUser.mockResolvedValue({ uid: "u" });
    await ensureFirebaseUser("a@x.com");
    await ensureFirebaseUser("b@x.com");
    expect(auth.createUser.mock.calls[0][0].password).not.toBe(auth.createUser.mock.calls[1][0].password);
  });

  it("returns the existing user when the email is already registered", async () => {
    auth.createUser.mockRejectedValue({ code: "auth/email-already-exists" });
    auth.getUserByEmail.mockResolvedValue({ uid: "existing" });

    const result = await ensureFirebaseUser("a@x.com");

    expect(result).toEqual({ uid: "existing", created: false });
    expect(auth.getUserByEmail).toHaveBeenCalledWith("a@x.com");
  });

  it("rethrows any other Firebase error", async () => {
    const err = { code: "auth/invalid-email" };
    auth.createUser.mockRejectedValue(err);

    await expect(ensureFirebaseUser("bad")).rejects.toBe(err);
    expect(auth.getUserByEmail).not.toHaveBeenCalled();
  });
});

describe("deleteFirebaseUser", () => {
  it("deletes the user by uid", async () => {
    auth.deleteUser.mockResolvedValue(undefined);
    await deleteFirebaseUser("uid-1");
    expect(auth.deleteUser).toHaveBeenCalledWith("uid-1");
  });

  it("logs instead of throwing when deletion fails", async () => {
    const err = new Error("boom");
    auth.deleteUser.mockRejectedValue(err);

    await expect(deleteFirebaseUser("uid-1")).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith(err);
  });
});

describe("setFirebaseUserDisabled", () => {
  it.each([true, false])("sets disabled=%s on the user", async (disabled) => {
    auth.updateUser.mockResolvedValue(undefined);
    await setFirebaseUserDisabled("uid-1", disabled);
    expect(auth.updateUser).toHaveBeenCalledWith("uid-1", { disabled });
  });

  it("logs instead of throwing when the update fails", async () => {
    const err = new Error("boom");
    auth.updateUser.mockRejectedValue(err);

    await expect(setFirebaseUserDisabled("uid-1", true)).resolves.toBeUndefined();
    expect(logger.error).toHaveBeenCalledWith(err);
  });
});

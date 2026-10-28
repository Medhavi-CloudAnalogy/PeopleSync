import { randomBytes } from "node:crypto";
import { describe, expect, it, vi } from "vitest";

const config = vi.hoisted(() => ({ bankEncryptionKey: "" as string | undefined }));
vi.mock("../../src/config", () => ({ default: config }));

import { decrypt, encrypt, last4 } from "../../src/utils/crypto";

describe("crypto", () => {
  it("round-trips and uses a fresh IV each time", () => {
    config.bankEncryptionKey = randomBytes(32).toString("base64");
    const a = encrypt("1234567890");
    const b = encrypt("1234567890");
    expect(a).not.toBe(b);
    expect(decrypt(a)).toBe("1234567890");
    expect(a.split(".")).toHaveLength(3);
  });
  it("fails on tampered ciphertext", () => {
    config.bankEncryptionKey = randomBytes(32).toString("base64");
    const [iv, tag, data] = encrypt("secret").split(".");
    const flipped = Buffer.from(data, "base64");
    flipped[0] ^= 1;
    expect(() => decrypt([iv, tag, flipped.toString("base64")].join("."))).toThrow();
    expect(() => decrypt("only-one-part")).toThrow("Malformed ciphertext");
  });
  it("rejects a missing or wrongly sized key", () => {
    config.bankEncryptionKey = undefined;
    expect(() => encrypt("x")).toThrow("not set");
    config.bankEncryptionKey = randomBytes(16).toString("base64");
    expect(() => encrypt("x")).toThrow("32 bytes");
  });
  it("last4 returns the final four characters", () => {
    expect(last4("1234567890")).toBe("7890");
  });
});

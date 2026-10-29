import assert from "node:assert/strict";
import test from "node:test";
import { uniqueNotificationRecipients } from "./notifications";

test("notification recipients are de-duplicated", () => {
  assert.deepEqual(uniqueNotificationRecipients(["employee-1", "employee-2", "employee-1"], null), [
    "employee-1",
    "employee-2",
  ]);
});

test("notification recipients exclude the actor", () => {
  assert.deepEqual(uniqueNotificationRecipients(["actor", "manager", "actor"], "actor"), ["manager"]);
});

test("an empty recipient list stays empty", () => {
  assert.deepEqual(uniqueNotificationRecipients([], "actor"), []);
});

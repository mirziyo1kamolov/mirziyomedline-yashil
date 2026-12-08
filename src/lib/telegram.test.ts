import { expect, it } from "vitest";
import { validWebhook } from "./telegram.server";

it("rejects Telegram updates without the matching verification header", () => {
  expect(validWebhook("", "test-credential")).toBe(false);
  expect(validWebhook("forged-header", "test-credential")).toBe(false);
});
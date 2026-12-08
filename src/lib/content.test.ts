import { expect, it } from "vitest";
import { applyContent } from "./content";
import { services } from "./data";

it("keeps an initialized category empty after its last entry is deleted", () => {
  const original = [...services];
  try {
    applyContent({ rows: [], initializedKinds: ["service"] });
    expect(services.length).toBe(0);
  } finally { services.splice(0, services.length, ...original); }
});
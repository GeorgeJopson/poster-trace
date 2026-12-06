import { describe, expect, it } from "vitest";

import { AlreadyRegisteredError } from "@domain/poster/AlreadyRegisteredError";
import { NotFoundError } from "@domain/shared/NotFoundError";
import { ValidationError } from "@domain/shared/ValidationError";

describe.each([
  ["ValidationError", () => new ValidationError("Invalid")],
  ["NotFoundError", () => new NotFoundError("Campaign not found")],
  ["AlreadyRegisteredError", () => new AlreadyRegisteredError()],
])("%s", (name, create) => {
  it("is named after its class, for logs", () => {
    expect(create().name).toBe(name);
  });
});

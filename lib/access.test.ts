import { describe, expect, it } from "vitest";
import {
  accessLevel,
  assertCanEdit,
  assertCanManage,
  assertCanShareWith,
  assertCanView,
  parseShareRole,
} from "@/lib/access";
import { ApiError } from "@/lib/api";

const OWNER = 1;
const COLLABORATOR = 2;
const STRANGER = 3;
const document = { owner_id: OWNER };

/** Asserts the call fails with a specific HTTP status, not just that it throws. */
function expectStatus(status: number, run: () => void) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(status);
    return;
  }
  throw new Error(`Expected a ${status}, but nothing was thrown`);
}

describe("accessLevel", () => {
  it("treats the owner as owner even when a share row also names them", () => {
    expect(accessLevel(document, OWNER, "viewer")).toBe("owner");
  });

  it("returns the role the share granted", () => {
    expect(accessLevel(document, COLLABORATOR, "editor")).toBe("editor");
    expect(accessLevel(document, COLLABORATOR, "viewer")).toBe("viewer");
  });

  it("gives an unshared user no access", () => {
    expect(accessLevel(document, STRANGER, null)).toBe("none");
  });
});

describe("viewing", () => {
  it("admits owners, editors and viewers", () => {
    for (const level of ["owner", "editor", "viewer"] as const) {
      expect(() => assertCanView(level)).not.toThrow();
    }
  });

  it("refuses a stranger", () => {
    expectStatus(404, () => assertCanView("none"));
  });
});

describe("editing content", () => {
  it("admits owners and editors", () => {
    expect(() => assertCanEdit("owner")).not.toThrow();
    expect(() => assertCanEdit("editor")).not.toThrow();
  });

  it("refuses a viewer with 403, because read-only access is still access", () => {
    expectStatus(403, () => assertCanEdit("viewer"));
  });

  it("refuses a stranger with 404, so document ids cannot be probed", () => {
    expectStatus(404, () => assertCanEdit("none"));
  });
});

describe("owner-only actions", () => {
  it("lets the owner rename, delete and share", () => {
    expect(() => assertCanManage("owner", "delete it")).not.toThrow();
  });

  it("refuses an editor with 403, because they can see the document", () => {
    expectStatus(403, () => assertCanManage("editor", "delete it"));
  });

  it("refuses a viewer with 403", () => {
    expectStatus(403, () => assertCanManage("viewer", "delete it"));
  });

  it("refuses a stranger with 404, so document ids cannot be probed", () => {
    // The distinction matters: a 403 here would confirm the document exists.
    expectStatus(404, () => assertCanManage("none", "delete it"));
  });
});

describe("sharing access control", () => {
  it("lets an owner share with somebody else", () => {
    expect(() => assertCanShareWith("owner", OWNER, COLLABORATOR)).not.toThrow();
  });

  it("stops an editor from re-sharing the document", () => {
    expectStatus(403, () =>
      assertCanShareWith("editor", COLLABORATOR, STRANGER)
    );
  });

  it("stops a viewer from sharing the document", () => {
    expectStatus(403, () =>
      assertCanShareWith("viewer", COLLABORATOR, STRANGER)
    );
  });

  it("stops a stranger from sharing a document they cannot see", () => {
    expectStatus(404, () => assertCanShareWith("none", STRANGER, COLLABORATOR));
  });

  it("stops an owner from sharing with themselves", () => {
    expectStatus(400, () => assertCanShareWith("owner", OWNER, OWNER));
  });
});

describe("parseShareRole", () => {
  it("accepts the two valid roles", () => {
    expect(parseShareRole("viewer", "editor")).toBe("viewer");
    expect(parseShareRole("editor", "viewer")).toBe("editor");
  });

  it("falls back when no role is given", () => {
    expect(parseShareRole(undefined, "editor")).toBe("editor");
    expect(parseShareRole(null, "viewer")).toBe("viewer");
  });

  it("rejects anything else, so a typo cannot silently grant edit rights", () => {
    expectStatus(400, () => parseShareRole("admin", "viewer"));
    expectStatus(400, () => parseShareRole(1, "viewer"));
  });
});

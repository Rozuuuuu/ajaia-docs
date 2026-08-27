import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * `lib/db.ts` opens a real connection at import time, so it is replaced here.
 * The mocked `sql` tag records the values it was interpolated with, which is
 * what lets these tests assert *which* owner id reaches the insert.
 */
const interpolations: unknown[][] = [];

vi.mock("@/lib/db", () => ({
  sql: (_strings: TemplateStringsArray, ...values: unknown[]) => {
    interpolations.push(values);
    return Promise.resolve([]);
  },
  one: vi.fn(),
  rows: vi.fn(),
}));

const { one } = await import("@/lib/db");
const { createDocument, normalizeTitle } = await import("@/lib/documents");
const { DEFAULT_TITLE, MAX_TITLE_LENGTH } = await import("@/lib/constants");
const { ApiError } = await import("@/lib/api");

const storedDocument = {
  id: 7,
  title: "Notes",
  content: "",
  owner_id: 1,
  created_at: "2026-08-27T00:00:00.000Z",
  updated_at: "2026-08-27T00:00:00.000Z",
};

beforeEach(() => {
  interpolations.length = 0;
  vi.mocked(one).mockReset().mockResolvedValue(storedDocument);
});

describe("normalizeTitle", () => {
  it("falls back to the default when no title is given", () => {
    expect(normalizeTitle(undefined)).toBe(DEFAULT_TITLE);
    expect(normalizeTitle(null)).toBe(DEFAULT_TITLE);
  });

  it("falls back to the default for a blank title", () => {
    expect(normalizeTitle("   ")).toBe(DEFAULT_TITLE);
  });

  it("trims surrounding whitespace", () => {
    expect(normalizeTitle("  Q3 plan  ")).toBe("Q3 plan");
  });

  it("rejects a title that is not a string", () => {
    expect(() => normalizeTitle(42)).toThrow(ApiError);
  });

  it("rejects a title longer than the column allows", () => {
    const tooLong = "x".repeat(MAX_TITLE_LENGTH + 1);
    try {
      normalizeTitle(tooLong);
      throw new Error("Expected a 400");
    } catch (error) {
      expect((error as InstanceType<typeof ApiError>).status).toBe(400);
    }
  });

  it("accepts a title exactly at the limit", () => {
    const exact = "x".repeat(MAX_TITLE_LENGTH);
    expect(normalizeTitle(exact)).toBe(exact);
  });
});

describe("createDocument", () => {
  it("stores the owner id it was given, ignoring any owner in the input", () => {
    // The route derives this from the authenticated user; a client cannot
    // smuggle an owner_id through the request body.
    return createDocument(1, {
      title: "Notes",
      // @ts-expect-error - proving an extra owner_id in the payload is ignored
      owner_id: 999,
    }).then(() => {
      const values = interpolations.at(-1);
      expect(values).toEqual(["Notes", "", 1]);
      expect(values).not.toContain(999);
    });
  });

  it("applies the default title when none is supplied", async () => {
    await createDocument(4, {});
    expect(interpolations.at(-1)).toEqual([DEFAULT_TITLE, "", 4]);
  });

  it("returns the stored row", async () => {
    await expect(createDocument(1, { title: "Notes" })).resolves.toEqual(
      storedDocument
    );
  });

  it("rejects an invalid title before touching the database", async () => {
    await expect(createDocument(1, { title: 42 })).rejects.toThrow(ApiError);
    expect(interpolations).toHaveLength(0);
  });
});

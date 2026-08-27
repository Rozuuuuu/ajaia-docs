/** Shared HTTP plumbing for the route handlers: typed failures, validation, wrapping. */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export const badRequest = (message: string) => new ApiError(400, message);
export const unauthorized = (message: string) => new ApiError(401, message);
export const forbidden = (message: string) => new ApiError(403, message);
export const notFound = (message: string) => new ApiError(404, message);
export const conflict = (message: string) => new ApiError(409, message);

/**
 * Wraps a handler so every route reports failures the same way: an `ApiError`
 * becomes its own status and message, anything else becomes a 500 with the
 * details kept server-side rather than leaked to the client.
 */
export async function route(
  handler: () => Promise<Response>
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof ApiError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("[api] unhandled error", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 }
    );
  }
}

/** Parses a positive integer route param, e.g. `/api/documents/12`. */
export function parseId(raw: string, label = "id"): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw badRequest(`Invalid ${label}: expected a positive integer.`);
  }
  return id;
}

/** Reads a JSON body, turning malformed JSON into a 400 rather than a 500. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw badRequest("Request body must be valid JSON.");
  }
}

export function requireString(
  body: unknown,
  field: string,
  { maxLength }: { maxLength: number }
): string {
  const value = (body as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") {
    throw badRequest(`Missing required field: ${field}.`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw badRequest(`${field} cannot be empty.`);
  }
  if (trimmed.length > maxLength) {
    throw badRequest(`${field} must be ${maxLength} characters or fewer.`);
  }
  return trimmed;
}

/**
 * Like `requireString`, but an empty value is valid and whitespace is kept —
 * an empty document body is a legitimate state, and editor content is markup.
 */
export function requireText(
  body: unknown,
  field: string,
  { maxLength }: { maxLength: number }
): string {
  const value = (body as Record<string, unknown> | null)?.[field];
  if (typeof value !== "string") {
    throw badRequest(`${field} must be a string.`);
  }
  if (value.length > maxLength) {
    throw badRequest(`${field} must be ${maxLength} characters or fewer.`);
  }
  return value;
}

export function hasField(body: unknown, field: string): boolean {
  return (
    typeof body === "object" &&
    body !== null &&
    Object.prototype.hasOwnProperty.call(body, field)
  );
}

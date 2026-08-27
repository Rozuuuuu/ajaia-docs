/**
 * Shared between the server (`lib/auth.ts`) and the browser (`lib/api-client.ts`).
 * It lives on its own so the client bundle never imports the database module.
 */
export const USER_HEADER = "x-user-id";

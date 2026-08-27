// Applies db/schema.sql to the database in DATABASE_URL.
//   npm run db:migrate            apply the schema
//   npm run db:migrate -- --reset drop the tables first, then apply
//
// The Neon HTTP driver runs one statement per request, so the file is split on
// statement boundaries and the statements are sent as a single transaction.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error(
    "DATABASE_URL is not set. Run this via `npm run db:migrate`, which loads .env.local."
  );
  process.exit(1);
}

const sql = neon(connectionString);
const schema = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8");

const statements = schema
  .split(";")
  .map((statement) => statement.trim())
  .filter(Boolean);

try {
  if (process.argv.includes("--reset")) {
    console.log("Dropping existing tables...");
    await sql.query(
      "DROP TABLE IF EXISTS document_shares, documents, users CASCADE"
    );
  }

  await sql.transaction(statements.map((statement) => sql.query(statement)));
  console.log(`Applied ${statements.length} statements from db/schema.sql.`);

  const users = await sql.query("SELECT id, email, name FROM users ORDER BY id");
  console.table(users);
} catch (error) {
  console.error("Migration failed:", error.message);
  console.error(
    "If the tables already exist, re-run with: npm run db:migrate -- --reset"
  );
  process.exit(1);
}

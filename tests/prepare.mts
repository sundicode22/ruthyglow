import "./setup";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";

const url = new URL(process.env.DATABASE_URL!);
const name = url.pathname.slice(1);
if (!name.endsWith("_test")) throw new Error("The test database name must end with _test");
url.pathname = "/postgres";
const admin = new Client({ connectionString: url.toString() });
await admin.connect();
await admin.query(`drop database if exists "${name}" with (force)`);
await admin.query(`create database "${name}"`);
await admin.end();
const { db } = await import("@/server/db");
await migrate(db, { migrationsFolder: "server/db/migrations" });
process.exit(0);

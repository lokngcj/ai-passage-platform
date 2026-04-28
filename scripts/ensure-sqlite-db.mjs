import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

const envPath = resolve(process.cwd(), ".env");

if (!existsSync(envPath)) {
  process.exit(0);
}

const envFile = readFileSync(envPath, "utf8");
const databaseUrlLine = envFile
  .split(/\r?\n/)
  .find((line) => line.trim().startsWith("DATABASE_URL="));

if (!databaseUrlLine) {
  process.exit(0);
}

const rawUrl = databaseUrlLine
  .slice(databaseUrlLine.indexOf("=") + 1)
  .trim()
  .replace(/^["']|["']$/g, "");

if (!rawUrl.startsWith("file:")) {
  process.exit(0);
}

const sqlitePath = rawUrl.slice("file:".length);
const absolutePath = resolve(process.cwd(), "prisma", sqlitePath);

mkdirSync(dirname(absolutePath), { recursive: true });

if (!existsSync(absolutePath)) {
  writeFileSync(absolutePath, "");
}

import { execSync } from "child_process";
import fs from "fs";
import path from "path";

export async function setup() {
  const testDbPath = path.resolve(process.cwd(), "test.db");
  execSync(`npx prisma db push`, {
    env: { ...process.env, DATABASE_URL: `file:${testDbPath}` },
    stdio: "pipe",
  });
}

export async function teardown() {
  const testDbPath = path.resolve(process.cwd(), "test.db");
  if (fs.existsSync(testDbPath)) fs.unlinkSync(testDbPath);
}

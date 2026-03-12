import { PrismaClient } from "@/generated/prisma/client";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import path from "path";

const testDbPath = path.resolve(process.cwd(), "test.db");
const adapter = new PrismaBetterSqlite3({ url: testDbPath });
export const testPrisma = new PrismaClient({ adapter });

export async function clearDb() {
  await testPrisma.comment.deleteMany();
  await testPrisma.cookLog.deleteMany();
  await testPrisma.recipe.deleteMany();
}

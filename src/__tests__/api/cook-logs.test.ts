import { describe, it, expect, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";
import { testPrisma, clearDb } from "./testDb";

vi.mock("@/lib/prisma", async () => {
  const { PrismaClient } = await import("@/generated/prisma/client");
  const { PrismaBetterSqlite3 } = await import("@prisma/adapter-better-sqlite3");
  const { resolve } = await import("path");
  const adapter = new PrismaBetterSqlite3({ url: resolve(process.cwd(), "test.db") });
  return { prisma: new PrismaClient({ adapter }) };
});

import { POST } from "@/app/api/recipes/[id]/cook-logs/route";
import { DELETE } from "@/app/api/cook-logs/[id]/route";

const BASE = "http://localhost:3000";

describe("POST /api/recipes/[id]/cook-logs", () => {
  beforeEach(() => clearDb());

  it("creates a cook log for a recipe", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Curry", ingredients: "spices", instructions: "cook" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}/cook-logs`, {
      method: "POST",
      body: JSON.stringify({ notes: "Turned out great", rating: "5" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.notes).toBe("Turned out great");
    expect(data.rating).toBe(5);
    expect(data.recipeId).toBe(recipe.id);
  });

  it("creates a cook log with a specific date", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Risotto", ingredients: "rice", instructions: "stir" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}/cook-logs`, {
      method: "POST",
      body: JSON.stringify({ cookedAt: "2026-01-15" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(new Date(data.cookedAt).getFullYear()).toBe(2026);
  });

  it("creates a cook log with no rating or notes", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Toast", ingredients: "bread", instructions: "toast" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}/cook-logs`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    const res = await POST(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.rating).toBeNull();
    expect(data.notes).toBeNull();
  });
});

describe("DELETE /api/cook-logs/[id]", () => {
  beforeEach(() => clearDb());

  it("deletes a cook log", async () => {
    const recipe = await testPrisma.recipe.create({
      data: {
        title: "Stew",
        ingredients: "meat, veggies",
        instructions: "slow cook",
        cookLogs: { create: { notes: "needs more salt" } },
      },
      include: { cookLogs: true },
    });
    const logId = recipe.cookLogs[0].id;
    const req = new NextRequest(`${BASE}/api/cook-logs/${logId}`, { method: "DELETE" });
    const res = await DELETE(req, { params: Promise.resolve({ id: logId }) });
    expect(res.status).toBe(200);

    const count = await testPrisma.cookLog.count();
    expect(count).toBe(0);
  });
});

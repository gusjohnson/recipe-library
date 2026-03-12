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

import { POST } from "@/app/api/recipes/[id]/comments/route";
import { DELETE } from "@/app/api/comments/[id]/route";

const BASE = "http://localhost:3000";

describe("POST /api/recipes/[id]/comments", () => {
  beforeEach(() => clearDb());

  it("adds a comment to a recipe", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Pizza", ingredients: "dough, cheese", instructions: "bake" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}/comments`, {
      method: "POST",
      body: JSON.stringify({ content: "Absolutely delicious!" }),
    });
    const res = await POST(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.content).toBe("Absolutely delicious!");
    expect(data.recipeId).toBe(recipe.id);
  });

  it("returns 400 when content is missing", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Omelette", ingredients: "eggs", instructions: "fry" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}/comments`, {
      method: "POST",
      body: JSON.stringify({}),
    });
    const res = await POST(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(400);
  });
});

describe("DELETE /api/comments/[id]", () => {
  beforeEach(() => clearDb());

  it("deletes a comment", async () => {
    const recipe = await testPrisma.recipe.create({
      data: {
        title: "Burger",
        ingredients: "beef, bun",
        instructions: "grill",
        comments: { create: { content: "So good!" } },
      },
      include: { comments: true },
    });
    const commentId = recipe.comments[0].id;
    const req = new NextRequest(`${BASE}/api/comments/${commentId}`, { method: "DELETE" });
    const res = await DELETE(req, { params: Promise.resolve({ id: commentId }) });
    expect(res.status).toBe(200);

    const count = await testPrisma.comment.count();
    expect(count).toBe(0);
  });
});

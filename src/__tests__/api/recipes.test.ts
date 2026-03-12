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

import { GET, POST } from "@/app/api/recipes/route";
import { GET as GET_ONE, PUT, DELETE } from "@/app/api/recipes/[id]/route";

const BASE = "http://localhost:3000";

describe("GET /api/recipes", () => {
  beforeEach(() => clearDb());

  it("returns an empty array when no recipes exist", async () => {
    const res = await GET();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toEqual([]);
  });

  it("returns all recipes", async () => {
    await testPrisma.recipe.create({
      data: { title: "Pasta", ingredients: "noodles", instructions: "boil" },
    });
    const res = await GET();
    const data = await res.json();
    expect(data).toHaveLength(1);
    expect(data[0].title).toBe("Pasta");
  });
});

describe("POST /api/recipes", () => {
  beforeEach(() => clearDb());

  it("creates a recipe with valid data", async () => {
    const req = new NextRequest(`${BASE}/api/recipes`, {
      method: "POST",
      body: JSON.stringify({
        title: "Tacos",
        ingredients: "beef, tortillas, cheese",
        instructions: "cook beef, assemble",
      }),
    });
    const res = await POST(req);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.title).toBe("Tacos");
    expect(data.id).toBeDefined();
  });

  it("returns 400 when required fields are missing", async () => {
    const req = new NextRequest(`${BASE}/api/recipes`, {
      method: "POST",
      body: JSON.stringify({ title: "Incomplete" }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
  });
});

describe("GET /api/recipes/[id]", () => {
  beforeEach(() => clearDb());

  it("returns a recipe by id with relations", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Soup", ingredients: "water, veggies", instructions: "simmer" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}`);
    const res = await GET_ONE(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.title).toBe("Soup");
    expect(data.cookLogs).toEqual([]);
    expect(data.comments).toEqual([]);
  });

  it("returns 404 for unknown id", async () => {
    const req = new NextRequest(`${BASE}/api/recipes/nonexistent`);
    const res = await GET_ONE(req, { params: Promise.resolve({ id: "nonexistent" }) });
    expect(res.status).toBe(404);
  });
});

describe("PUT /api/recipes/[id]", () => {
  beforeEach(() => clearDb());

  it("updates a recipe", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Old Title", ingredients: "x", instructions: "y" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}`, {
      method: "PUT",
      body: JSON.stringify({ title: "New Title", ingredients: "x", instructions: "y" }),
    });
    const res = await PUT(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.title).toBe("New Title");
  });
});

describe("DELETE /api/recipes/[id]", () => {
  beforeEach(() => clearDb());

  it("deletes a recipe", async () => {
    const recipe = await testPrisma.recipe.create({
      data: { title: "Delete Me", ingredients: "x", instructions: "y" },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}`, { method: "DELETE" });
    const res = await DELETE(req, { params: Promise.resolve({ id: recipe.id }) });
    expect(res.status).toBe(200);

    const count = await testPrisma.recipe.count();
    expect(count).toBe(0);
  });

  it("cascades to cook logs and comments on delete", async () => {
    const recipe = await testPrisma.recipe.create({
      data: {
        title: "Cascade Test",
        ingredients: "x",
        instructions: "y",
        cookLogs: { create: { notes: "great" } },
        comments: { create: { content: "yum" } },
      },
    });
    const req = new NextRequest(`${BASE}/api/recipes/${recipe.id}`, { method: "DELETE" });
    await DELETE(req, { params: Promise.resolve({ id: recipe.id }) });

    const logs = await testPrisma.cookLog.count();
    const comments = await testPrisma.comment.count();
    expect(logs).toBe(0);
    expect(comments).toBe(0);
  });
});

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const recipes = await prisma.recipe.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { cookLogs: true, comments: true } },
      cookLogs: { orderBy: { cookedAt: "desc" }, take: 1 },
    },
  });
  return NextResponse.json(recipes);
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, description, ingredients, instructions, tags, source } = body;

  if (!title || !ingredients || !instructions) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  const recipe = await prisma.recipe.create({
    data: { title, description, ingredients, instructions, tags, source },
  });
  return NextResponse.json(recipe, { status: 201 });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const recipe = await prisma.recipe.findUnique({
    where: { id },
    include: {
      cookLogs: { orderBy: { cookedAt: "desc" } },
      comments: { orderBy: { createdAt: "desc" } },
      aiPrompts: { where: { mode: "enhance" }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!recipe) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(recipe);
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await req.json();
  const { title, description, ingredients, instructions, tags, source } = body;

  const recipe = await prisma.recipe.update({
    where: { id },
    data: { title, description, ingredients, instructions, tags, source },
  });
  return NextResponse.json(recipe);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.recipe.delete({ where: { id } });
  return NextResponse.json({ success: true });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const plans = await prisma.mealPlan.findMany({
    include: { recipe: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ plans });
}

export async function POST(req: NextRequest) {
  const { recipeId } = await req.json();

  const plan = await prisma.mealPlan.create({
    data: { recipeId },
    include: { recipe: true },
  });
  return NextResponse.json(plan, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { recipeId } = await req.json();

  await prisma.mealPlan.deleteMany({
    where: { recipeId },
  });
  return NextResponse.json({ ok: true });
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

function getCurrentWeek() {
  const now = new Date();
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((day + 6) % 7));
  return monday.toISOString().split("T")[0];
}

export async function GET() {
  const weekOf = getCurrentWeek();
  const plans = await prisma.mealPlan.findMany({
    where: { weekOf },
    include: { recipe: true },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ weekOf, plans });
}

export async function POST(req: NextRequest) {
  const { recipeId } = await req.json();
  const weekOf = getCurrentWeek();

  const count = await prisma.mealPlan.count({ where: { weekOf } });
  if (count >= 3) {
    return NextResponse.json(
      { error: "You already have 3 recipes planned for this week." },
      { status: 400 }
    );
  }

  const plan = await prisma.mealPlan.create({
    data: { weekOf, recipeId },
    include: { recipe: true },
  });
  return NextResponse.json(plan, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const { recipeId } = await req.json();
  const weekOf = getCurrentWeek();

  await prisma.mealPlan.deleteMany({
    where: { weekOf, recipeId },
  });
  return NextResponse.json({ ok: true });
}

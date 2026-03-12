import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: recipeId } = await params;
  const body = await req.json();
  const { notes, rating, cookedAt } = body;

  const cookLog = await prisma.cookLog.create({
    data: {
      recipeId,
      notes,
      rating: rating ? parseInt(rating) : null,
      cookedAt: cookedAt ? new Date(cookedAt) : new Date(),
    },
  });
  return NextResponse.json(cookLog, { status: 201 });
}

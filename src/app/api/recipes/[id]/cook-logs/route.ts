import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: recipeId } = await params;
  const body = await req.json();
  const { notes, rating, cookedAt } = body;

  try {
    const parsedDate = cookedAt ? new Date(cookedAt + "T00:00:00") : new Date();
    if (isNaN(parsedDate.getTime())) {
      return NextResponse.json({ error: "Invalid date" }, { status: 400 });
    }

    const cookLog = await prisma.cookLog.create({
      data: {
        recipeId,
        notes: notes || null,
        rating: rating ? parseInt(rating) : null,
        cookedAt: parsedDate,
      },
    });
    return NextResponse.json(cookLog, { status: 201 });
  } catch (e) {
    console.error("Failed to create cook log:", e);
    return NextResponse.json({ error: "Failed to save cook log" }, { status: 500 });
  }
}

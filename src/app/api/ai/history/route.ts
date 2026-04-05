import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const limit = Number(req.nextUrl.searchParams.get("limit") ?? 50);
  const prompts = await prisma.aIPrompt.findMany({
    orderBy: { createdAt: "desc" },
    take: limit,
    include: { recipe: { select: { id: true, title: true } } },
  });
  return NextResponse.json(prompts);
}

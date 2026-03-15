import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ tag: string }> }
) {
  const { tag } = await params;
  const decodedTag = decodeURIComponent(tag).toLowerCase();

  const allRecipes = await prisma.recipe.findMany({
    where: { tags: { not: null } },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { cookLogs: true, comments: true } },
      cookLogs: { orderBy: { cookedAt: "desc" }, take: 1 },
    },
  });

  const filtered = allRecipes.filter((recipe) =>
    recipe.tags!
      .split(",")
      .some((t) => t.trim().toLowerCase() === decodedTag)
  );

  return NextResponse.json(filtered);
}

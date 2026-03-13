import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { prisma } from "@/lib/prisma";

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { mode, message, recipe } = body;

  if (mode === "enhance" && recipe) {
    const systemPrompt = `You are a helpful culinary assistant. The user wants to enhance or improve an existing recipe.
Provide specific, actionable suggestions for improving the recipe. Format your response clearly with sections as appropriate. Use markdown.`;
    const userMessage = `Here is my recipe for "${recipe.title}":

Ingredients:
${recipe.ingredients}

Instructions:
${recipe.instructions}

${message || "Please suggest ways to enhance or improve this recipe."}`;

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      config: { systemInstruction: systemPrompt },
      contents: userMessage,
    });

    return NextResponse.json({ text: response.text });
  } else {
    const existingRecipes = await prisma.recipe.findMany({
      select: { title: true, tags: true },
      orderBy: { createdAt: "desc" },
    });

    const libraryContext = existingRecipes.length > 0
      ? `\n\nThe user already has these recipes in their library:\n${existingRecipes.map((r) => `- ${r.title}${r.tags ? ` (${r.tags})` : ""}`).join("\n")}\n\nAvoid suggesting recipes they already have. Aim for variety and complement their existing collection.`
      : "";

    const systemPrompt = `You are a helpful culinary assistant who specializes in suggesting new recipes.
Return a complete recipe as structured JSON. The markdown field should be a nicely formatted markdown version of the full recipe.
Ingredients and instructions should be plain text suitable for storage (ingredients one per line, instructions numbered steps).${libraryContext}`;
    const userMessage = message || "Suggest me an interesting recipe to try.";

    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            ingredients: { type: Type.STRING },
            instructions: { type: Type.STRING },
            tags: { type: Type.STRING },
            markdown: { type: Type.STRING },
          },
          required: ["title", "ingredients", "instructions", "markdown"],
        },
      },
      contents: userMessage,
    });

    const parsed = JSON.parse(response.text ?? "{}");
    return NextResponse.json({ text: parsed.markdown, recipe: parsed });
  }
}

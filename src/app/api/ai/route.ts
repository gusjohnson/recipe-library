import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";
import { prisma } from "@/lib/prisma";

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

const PRIMARY_MODEL = "gemini-2.5-pro";
const FALLBACK_MODEL = "gemini-2.5-flash";

async function generateWithFallback(config: Omit<Parameters<typeof client.models.generateContent>[0], "model">) {
  for (const model of [PRIMARY_MODEL, FALLBACK_MODEL]) {
    try {
      console.log(`[AI] Using model: ${model}`);
      const result = await client.models.generateContent({ ...config, model });
      console.log(`[AI] Success with ${model}`);
      return result;
    } catch (err: unknown) {
      const status = (err as { status?: number }).status ?? (err as { code?: number }).code;
      console.warn(`[AI] ${model} failed with status ${status}`);
      if (status === 429 && model === PRIMARY_MODEL) continue;
      throw err;
    }
  }
  throw new Error("All models failed");
}

function normalizeRecipeText(text: string, type: "ingredients" | "instructions"): string {
  let result = text
    // Replace literal \n (escaped in JSON) with actual newlines
    .replace(/\\n/g, "\n")
    // Remove markdown bullet prefixes (- or *) at start of lines
    .replace(/^[\s]*[-*]\s+/gm, "")
    // Collapse multiple blank lines into one
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // If the text has very few newlines relative to its length, it's likely
  // concatenated without line breaks — try to split it
  const lineCount = result.split("\n").length;
  if (result.length > 100 && lineCount <= 2) {
    if (type === "instructions") {
      // Split on numbered steps like "1." "2." etc.
      result = result.replace(/(\d+)\.\s*/g, "\n$1. ").trim();
    } else {
      // Split ingredients on measurement patterns at word boundaries
      // Match where a number/fraction starts a new ingredient
      result = result.replace(/(?<=[a-z)\]])(\d+(?:\/\d+)?(?:\.\d+)?\s*(?:lbs?|oz|cups?|tbsp|tsp|tablespoons?|teaspoons?|cloves?|cans?|pounds?|ounces?|pinch|dash|bunch|head|stalk|sprigs?|slices?)\b)/gi, "\n$1");
      // Also split on common standalone ingredient starters (capitalized words after lowercase)
      result = result.replace(/(?<=[a-z)\]])([A-Z][a-z])/g, "\n$1");
    }
    result = result.trim();
  }

  return result;
}

export async function POST(req: NextRequest) {
  try {
  const body = await req.json();
  const { mode, message, recipe, passedRecipes } = body;

  if (mode === "enhance" && recipe) {
    const systemPrompt = `You are a helpful culinary assistant. The user wants to enhance or improve an existing recipe.
Provide specific, actionable suggestions for improving the recipe. Format your response clearly with sections as appropriate. Use markdown.`;
    const userMessage = `Here is my recipe for "${recipe.title}":

Ingredients:
${recipe.ingredients}

Instructions:
${recipe.instructions}

${message || "Please suggest ways to enhance or improve this recipe."}`;

    console.log("[AI] Enhance system prompt:", systemPrompt);
    console.log("[AI] Enhance user message:", userMessage);

    const response = await generateWithFallback({
      config: { systemInstruction: systemPrompt },
      contents: userMessage,
    });

    const text = response.text ?? "";
    await prisma.aIPrompt.create({
      data: {
        mode: "enhance",
        prompt: message || "Please suggest ways to enhance or improve this recipe.",
        response: text,
        recipeId: recipe.id,
      },
    });

    return NextResponse.json({ text });
  } else {
    const existingRecipes = await prisma.recipe.findMany({
      select: { title: true, tags: true },
      orderBy: { createdAt: "desc" },
    });

    const libraryContext = existingRecipes.length > 0
      ? `\n\nThe user already has these recipes in their library:\n${existingRecipes.map((r) => `- ${r.title}${r.tags ? ` (${r.tags})` : ""}`).join("\n")}\n\nAvoid suggesting recipes they already have. Aim for variety and complement their existing collection.`
      : "";

    const passedContext = passedRecipes?.length > 0
      ? `\n\nThe user has already seen and passed on these suggestions in this session:\n${passedRecipes.map((t: string) => `- ${t}`).join("\n")}\n\nDo NOT suggest these recipes or close variations of them. Suggest something distinctly different.`
      : "";

    const systemPrompt = `You are a helpful culinary assistant who specializes in suggesting new recipes.
Return a complete recipe as structured JSON. The markdown field should be a nicely formatted markdown version of the full recipe.
Ingredients and instructions should be plain text suitable for storage (ingredients one per line, instructions as numbered steps). Use actual newline characters in the ingredients and instructions fields, NOT markdown bullet points or dashes.${libraryContext}${passedContext}`;
    const userMessage = message || "Suggest me an interesting recipe to try.";

    console.log("[AI] System prompt:", systemPrompt);
    console.log("[AI] User message:", userMessage);
    console.log("[AI] Passed recipes:", passedRecipes);

    const response = await generateWithFallback({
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
    parsed.ingredients = normalizeRecipeText(parsed.ingredients, "ingredients");
    parsed.instructions = normalizeRecipeText(parsed.instructions, "instructions");

    await prisma.aIPrompt.create({
      data: {
        mode: "suggest",
        prompt: userMessage,
        response: parsed.markdown,
        recipeData: JSON.stringify({
          title: parsed.title,
          description: parsed.description,
          ingredients: parsed.ingredients,
          instructions: parsed.instructions,
          tags: parsed.tags,
        }),
      },
    });

    return NextResponse.json({ text: parsed.markdown, recipe: parsed });
  }
  } catch (err: unknown) {
    const status = (err as { status?: number }).status;
    if (status === 429) {
      return NextResponse.json(
        { error: "AI rate limit reached. Please wait a minute and try again." },
        { status: 429 }
      );
    }
    console.error("[AI] Unexpected error:", err);
    return NextResponse.json(
      { error: "Something went wrong with the AI request." },
      { status: 500 }
    );
  }
}

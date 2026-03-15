import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type } from "@google/genai";

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(req: NextRequest) {
  const { url } = await req.json();

  if (!url || typeof url !== "string") {
    return NextResponse.json({ error: "URL is required" }, { status: 400 });
  }

  // Fetch the page content
  let html: string;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; RecipeLibrary/1.0)",
      },
    });
    clearTimeout(timeout);

    if (!res.ok) {
      return NextResponse.json(
        { error: `Failed to fetch URL (${res.status})` },
        { status: 422 }
      );
    }

    html = await res.text();
  } catch {
    return NextResponse.json(
      { error: "Could not fetch URL. Check that it is accessible." },
      { status: 422 }
    );
  }

  // Strip HTML tags to get text content, limit size for the AI
  const text = html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30000);

  if (text.length < 50) {
    return NextResponse.json(
      { error: "Page content too short to extract a recipe." },
      { status: 422 }
    );
  }

  // Ask Gemini to extract the recipe
  try {
    const response = await client.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: `You are a recipe extraction assistant. Given the text content of a webpage, extract the recipe into structured fields.
If the page does not contain a recipe, set isRecipe to false.
For ingredients, list one per line. For instructions, write numbered steps.
For tags, provide a comma-separated list of relevant tags (e.g. cuisine type, meal type, key ingredients, dietary info).`,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isRecipe: { type: Type.BOOLEAN },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            ingredients: { type: Type.STRING },
            instructions: { type: Type.STRING },
            tags: { type: Type.STRING },
          },
          required: ["isRecipe", "title", "ingredients", "instructions"],
        },
      },
      contents: `Extract the recipe from this webpage content:\n\n${text}`,
    });

    const parsed = JSON.parse(response.text ?? "{}");

    if (!parsed.isRecipe) {
      return NextResponse.json(
        { error: "This page does not appear to contain a recipe." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      recipe: {
        title: parsed.title,
        description: parsed.description || "",
        ingredients: parsed.ingredients,
        instructions: parsed.instructions,
        tags: parsed.tags || "",
        source: url,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
      return NextResponse.json(
        { error: "Rate limited. Please wait and try again." },
        { status: 429 }
      );
    }
    return NextResponse.json(
      { error: "AI extraction failed. Try again." },
      { status: 500 }
    );
  }
}

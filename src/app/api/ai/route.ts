import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";

const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { mode, message, recipe } = body;

  let systemPrompt: string;
  let userMessage: string;

  if (mode === "enhance" && recipe) {
    systemPrompt = `You are a helpful culinary assistant. The user wants to enhance or improve an existing recipe.
Provide specific, actionable suggestions for improving the recipe. Format your response clearly with sections as appropriate.`;
    userMessage = `Here is my recipe for "${recipe.title}":

Ingredients:
${recipe.ingredients}

Instructions:
${recipe.instructions}

${message || "Please suggest ways to enhance or improve this recipe."}`;
  } else {
    systemPrompt = `You are a helpful culinary assistant who specializes in suggesting new recipes.
When suggesting recipes, provide the full recipe including a title, description, ingredients list, and step-by-step instructions.
Format ingredients and instructions clearly.`;
    userMessage = message || "Suggest me an interesting recipe to try.";
  }

  const response = await client.models.generateContent({
    model: "gemini-2.5-flash",
    config: { systemInstruction: systemPrompt },
    contents: userMessage,
  });

  return NextResponse.json({ response: response.text });
}

import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import "dotenv/config";

const adapter = new PrismaLibSql({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN,
});
const prisma = new PrismaClient({ adapter });

function normalizeRecipeText(text: string, type: "ingredients" | "instructions"): string {
  let result = text
    .replace(/\\n/g, "\n")
    .replace(/^[\s]*[-*]\s+/gm, "")
    // Fix broken decimals like "1.\n5" → "1.5"
    .replace(/(\d+)\.\n(\d+)/g, "$1.$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // If the text has very few newlines relative to its length, it's likely
  // concatenated without line breaks — try to split it
  const lineCount = result.split("\n").length;
  if (result.length > 100 && lineCount <= 2) {
    if (type === "instructions") {
      result = result.replace(/(\d+)\.\s*/g, "\n$1. ").trim();
    } else {
      result = result.replace(/(?<=[a-z)\]])(\d+(?:\/\d+)?(?:\.\d+)?\s*(?:lbs?|oz|cups?|tbsp|tsp|tablespoons?|teaspoons?|cloves?|cans?|pounds?|ounces?|pinch|dash|bunch|head|stalk|sprigs?|slices?)\b)/gi, "\n$1");
      result = result.replace(/(?<=[a-z)\]])([A-Z][a-z])/g, "\n$1");
    }
    result = result.trim();
  }

  return result;
}

async function main() {
  const recipes = await prisma.recipe.findMany();
  console.log(`Found ${recipes.length} recipes to check.\n`);

  let updated = 0;

  for (const recipe of recipes) {
    const newIngredients = normalizeRecipeText(recipe.ingredients, "ingredients");
    const newInstructions = normalizeRecipeText(recipe.instructions, "instructions");

    if (newIngredients !== recipe.ingredients || newInstructions !== recipe.instructions) {
      await prisma.recipe.update({
        where: { id: recipe.id },
        data: {
          ingredients: newIngredients,
          instructions: newInstructions,
        },
      });
      console.log(`Updated: ${recipe.title}`);
      console.log(`  Ingredients changed: ${newIngredients !== recipe.ingredients}`);
      console.log(`  Instructions changed: ${newInstructions !== recipe.instructions}`);
      updated++;
    } else {
      console.log(`OK: ${recipe.title}`);
    }
  }

  console.log(`\nDone. Updated ${updated} of ${recipes.length} recipes.`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

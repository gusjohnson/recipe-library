"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Suspense } from "react";

interface Recipe {
  id: string;
  title: string;
  ingredients: string;
  instructions: string;
}

function AIAssistantContent() {
  const searchParams = useSearchParams();
  const recipeId = searchParams.get("recipeId");

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState(recipeId ?? "");
  const [mode, setMode] = useState<"suggest" | "enhance">(recipeId ? "enhance" : "suggest");
  const [message, setMessage] = useState("");
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("/api/recipes")
      .then((r) => r.json())
      .then(setRecipes);
  }, []);

  const selectedRecipe = recipes.find((r) => r.id === selectedRecipeId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setResponse("");

    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        message,
        recipe: mode === "enhance" ? selectedRecipe : undefined,
      }),
    });

    const data = await res.json();
    setResponse(data.response);
    setLoading(false);
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/" className="text-stone-400 hover:text-stone-600 text-sm">← Back</Link>
        <h1 className="text-2xl font-bold">AI Assistant</h1>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mb-6">
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setMode("suggest")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "suggest"
                ? "bg-amber-700 text-white"
                : "border border-stone-300 hover:bg-stone-50"
            }`}
          >
            Suggest New Recipe
          </button>
          <button
            onClick={() => setMode("enhance")}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "enhance"
                ? "bg-amber-700 text-white"
                : "border border-stone-300 hover:bg-stone-50"
            }`}
          >
            Enhance Existing Recipe
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "enhance" && (
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Select Recipe</label>
              <select
                value={selectedRecipeId}
                onChange={(e) => setSelectedRecipeId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              >
                <option value="">Choose a recipe...</option>
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>{r.title}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              {mode === "suggest" ? "What kind of recipe are you looking for?" : "What would you like help with?"}
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              placeholder={
                mode === "suggest"
                  ? "e.g. A quick weeknight pasta dish, something spicy, a vegetarian dinner..."
                  : "e.g. Make it healthier, suggest wine pairings, adapt for a vegetarian..."
              }
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading || (mode === "enhance" && !selectedRecipeId)}
            className="bg-amber-700 text-white px-6 py-2 rounded-lg font-medium hover:bg-amber-800 transition-colors disabled:opacity-50"
          >
            {loading ? "Thinking..." : "Ask AI"}
          </button>
        </form>
      </div>

      {loading && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 text-stone-400 text-sm">
          Claude is thinking...
        </div>
      )}

      {response && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6">
          <h2 className="font-semibold text-stone-700 mb-3 text-sm uppercase tracking-wide">Response</h2>
          <pre className="text-sm text-stone-700 whitespace-pre-wrap font-sans leading-relaxed">{response}</pre>
        </div>
      )}
    </div>
  );
}

export default function AIPage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading...</p>}>
      <AIAssistantContent />
    </Suspense>
  );
}

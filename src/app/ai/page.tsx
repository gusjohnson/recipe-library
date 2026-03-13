"use client";

import { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";

interface Recipe {
  id: string;
  title: string;
  ingredients: string;
  instructions: string;
}

interface SuggestedRecipe {
  title: string;
  description?: string;
  ingredients: string;
  instructions: string;
  tags?: string;
}

function AIAssistantContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const recipeId = searchParams.get("recipeId");

  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState(recipeId ?? "");
  const [mode, setMode] = useState<"suggest" | "enhance">(recipeId ? "enhance" : "suggest");
  const [message, setMessage] = useState("");
  const [responseText, setResponseText] = useState("");
  const [suggestedRecipe, setSuggestedRecipe] = useState<SuggestedRecipe | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/recipes")
      .then((r) => r.json())
      .then(setRecipes);
  }, []);

  const selectedRecipe = recipes.find((r) => r.id === selectedRecipeId);

  async function runAI(messageOverride?: string) {
    setLoading(true);
    setResponseText("");
    setSuggestedRecipe(null);

    const res = await fetch("/api/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode,
        message: messageOverride ?? message,
        recipe: mode === "enhance" ? selectedRecipe : undefined,
      }),
    });

    const data = await res.json();
    setResponseText(data.text ?? "");
    if (data.recipe) setSuggestedRecipe(data.recipe);
    setLoading(false);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    runAI();
  }

  async function handleSaveRecipe() {
    if (!suggestedRecipe) return;
    setSaving(true);
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(suggestedRecipe),
    });
    if (res.ok) {
      const saved = await res.json();
      router.push(`/recipes/${saved.id}`);
    } else {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-6">AI Assistant</h1>

      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mb-6">
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => { setMode("suggest"); setResponseText(""); setSuggestedRecipe(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "suggest" ? "bg-amber-700 text-white" : "border border-stone-300 hover:bg-stone-50"
            }`}
          >
            Suggest New Recipe
          </button>
          <button
            onClick={() => { setMode("enhance"); setResponseText(""); setSuggestedRecipe(null); }}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "enhance" ? "bg-amber-700 text-white" : "border border-stone-300 hover:bg-stone-50"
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

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading || (mode === "enhance" && !selectedRecipeId)}
              className="bg-amber-700 text-white px-6 py-2 rounded-lg font-medium hover:bg-amber-800 transition-colors disabled:opacity-50"
            >
              {loading ? "Thinking..." : "Ask AI"}
            </button>
            {mode === "suggest" && (
              <button
                type="button"
                onClick={() => { setMessage(""); runAI(""); }}
                disabled={loading}
                className="px-6 py-2 rounded-lg font-medium border border-stone-300 hover:bg-stone-50 transition-colors disabled:opacity-50"
              >
                Surprise me
              </button>
            )}
          </div>
        </form>
      </div>

      {loading && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 text-stone-400 text-sm">
          Thinking...
        </div>
      )}

      {responseText && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-stone-700 text-sm uppercase tracking-wide">Response</h2>
            <div className="flex gap-2">
              <button
                onClick={() => runAI()}
                disabled={loading}
                className="text-sm px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-50 transition-colors disabled:opacity-50"
              >
                {loading ? "Thinking..." : "Regenerate"}
              </button>
              {suggestedRecipe && (
                <button
                  onClick={handleSaveRecipe}
                  disabled={saving}
                  className="bg-amber-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-amber-800 transition-colors disabled:opacity-50"
                >
                  {saving ? "Saving..." : "Save Recipe"}
                </button>
              )}
            </div>
          </div>
          <div className="prose prose-stone prose-sm max-w-none">
            <ReactMarkdown>{responseText}</ReactMarkdown>
          </div>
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

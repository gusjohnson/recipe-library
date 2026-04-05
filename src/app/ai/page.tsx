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

interface AIPromptHistory {
  id: string;
  mode: string;
  prompt: string;
  response: string;
  recipeData: string | null;
  createdAt: string;
  recipe: { id: string; title: string } | null;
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
  const [passedRecipes, setPassedRecipes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<AIPromptHistory[]>([]);
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  function loadHistory() {
    fetch("/api/ai/history?limit=50")
      .then((r) => r.json())
      .then(setHistory);
  }

  useEffect(() => {
    fetch("/api/recipes")
      .then((r) => r.json())
      .then(setRecipes);
    loadHistory();
  }, []);

  const selectedRecipe = recipes.find((r) => r.id === selectedRecipeId);

  async function runAI(messageOverride?: string) {
    // Track the current suggestion as "passed" if regenerating
    if (suggestedRecipe?.title) {
      setPassedRecipes((prev) => [...prev, suggestedRecipe.title]);
    }

    setLoading(true);
    setResponseText("");
    setSuggestedRecipe(null);
    setError("");

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          message: messageOverride ?? message,
          recipe: mode === "enhance" ? selectedRecipe : undefined,
          passedRecipes: mode === "suggest" ? passedRecipes : undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "AI request failed. Please try again.");
      setResponseText(data.text ?? "");
      if (data.recipe) setSuggestedRecipe(data.recipe);
      loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
    setLoading(false);
  }

  const [savingHistoryId, setSavingHistoryId] = useState<string | null>(null);

  async function handleSaveFromHistory(h: AIPromptHistory) {
    if (!h.recipeData) return;
    setSavingHistoryId(h.id);
    const recipe = JSON.parse(h.recipeData);
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(recipe),
    });
    if (res.ok) {
      const saved = await res.json();
      router.push(`/recipes/${saved.id}`);
    }
    setSavingHistoryId(null);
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
        <div className="flex gap-2 mb-4" role="group" aria-label="AI mode">
          <button
            onClick={() => { setMode("suggest"); setResponseText(""); setSuggestedRecipe(null); setError(""); }}
            aria-pressed={mode === "suggest"}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "suggest" ? "bg-green-700 text-white" : "border border-stone-300 hover:bg-stone-50"
            }`}
          >
            Suggest New Recipe
          </button>
          <button
            onClick={() => { setMode("enhance"); setResponseText(""); setSuggestedRecipe(null); setError(""); }}
            aria-pressed={mode === "enhance"}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "enhance" ? "bg-green-700 text-white" : "border border-stone-300 hover:bg-stone-50"
            }`}
          >
            Enhance Existing Recipe
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "enhance" && (
            <div>
              <label htmlFor="ai-recipe-select" className="block text-sm font-medium text-stone-700 mb-1">Select Recipe</label>
              <select
                id="ai-recipe-select"
                value={selectedRecipeId}
                onChange={(e) => setSelectedRecipeId(e.target.value)}
                required
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              >
                <option value="">Choose a recipe...</option>
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>{r.title}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="ai-message" className="block text-sm font-medium text-stone-700 mb-1">
              {mode === "suggest" ? "What kind of recipe are you looking for?" : "What would you like help with?"}
            </label>
            <textarea
              id="ai-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (!loading && !(mode === "enhance" && !selectedRecipeId)) {
                    runAI();
                  }
                }
              }}
              rows={3}
              placeholder={
                mode === "suggest"
                  ? "e.g. A quick weeknight pasta dish, something spicy, a vegetarian dinner..."
                  : "e.g. Make it healthier, suggest wine pairings, adapt for a vegetarian..."
              }
              className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading || (mode === "enhance" && !selectedRecipeId)}
              className="bg-green-700 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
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

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {responseText && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-stone-700 text-sm uppercase tracking-wide">{mode === "suggest" ? "Suggested Recipe" : "Enhancement Ideas"}</h2>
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
                  className="bg-green-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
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
      {/* Prompt History */}
      {history.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mt-6">
          <h2 className="font-semibold text-stone-700 text-sm uppercase tracking-wide mb-4">Recent Prompts</h2>
          <div className="space-y-3">
            {history.map((h) => (
              <div key={h.id} className="border-b border-stone-100 pb-3 last:border-0 last:pb-0">
                <button
                  onClick={() => setExpandedHistoryId(expandedHistoryId === h.id ? null : h.id)}
                  className="w-full text-left flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${
                        h.mode === "enhance" ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"
                      }`}>
                        {h.mode === "enhance" ? "Enhance" : "Suggest"}
                      </span>
                      {h.recipe && (
                        <span className="text-xs text-stone-400 truncate">{h.recipe.title}</span>
                      )}
                    </div>
                    <p className="text-sm text-stone-700 line-clamp-1">{h.prompt}</p>
                    <p className="text-xs text-stone-400 mt-0.5">{new Date(h.createdAt).toLocaleString()}</p>
                  </div>
                  <span className="text-stone-400 text-xs shrink-0 mt-1">
                    {expandedHistoryId === h.id ? "Hide" : "Show"}
                  </span>
                </button>
                {expandedHistoryId === h.id && (
                  <div className="mt-3">
                    {h.mode === "suggest" && h.recipeData && (
                      <div className="mb-3">
                        <button
                          onClick={() => handleSaveFromHistory(h)}
                          disabled={savingHistoryId === h.id}
                          className="bg-green-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
                        >
                          {savingHistoryId === h.id ? "Saving..." : "Save Recipe"}
                        </button>
                      </div>
                    )}
                    <div className="prose prose-stone prose-sm max-w-none">
                      <ReactMarkdown>{h.response}</ReactMarkdown>
                    </div>
                  </div>
                )}
              </div>
            ))}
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

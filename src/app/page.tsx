"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const GREETINGS = [
  "Hungry for inspiration?",
  "Let's get cooking!",
  "What are we making today?",
  "Time to stir things up!",
  "Something delicious this way comes...",
  "Ready to whip something up?",
];

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  tags: string | null;
  createdAt: string;
  _count: { cookLogs: number; comments: number };
  cookLogs: { cookedAt: string; rating: number | null }[];
}

interface MealPlanEntry {
  id: string;
  recipeId: string;
  recipe: { id: string; title: string };
}

export default function HomePage() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<"recent" | "alpha" | "most-made" | "last-cooked" | "highest-rated">("recent");
  const [mealPlan, setMealPlan] = useState<MealPlanEntry[]>([]);
  const [mealPlanOpen, setMealPlanOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [greeting, setGreeting] = useState("");
  useEffect(() => {
    setGreeting(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
  }, []);

  function loadRecipes() {
    setLoading(true);
    setError("");
    fetch("/api/recipes")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load recipes");
        return r.json();
      })
      .then((data) => {
        setRecipes(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }

  function loadMealPlan() {
    fetch("/api/meal-plan")
      .then((r) => r.json())
      .then((data) => setMealPlan(data.plans ?? []));
  }

  async function toggleMealPlan(recipeId: string) {
    const isPlanned = mealPlan.some((p) => p.recipeId === recipeId);
    const res = await fetch("/api/meal-plan", {
      method: isPlanned ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId }),
    });
    if (!res.ok && !isPlanned) {
      const data = await res.json();
      alert(data.error || "Failed to update meal plan");
      return;
    }
    loadMealPlan();
  }

  useEffect(() => {
    loadRecipes();
    loadMealPlan();
  }, []);

  const filtered = recipes.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      (r.description ?? "").toLowerCase().includes(q) ||
      (r.tags ?? "").toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sort) {
      case "alpha":
        return a.title.localeCompare(b.title);
      case "most-made":
        return b._count.cookLogs - a._count.cookLogs;
      case "last-cooked": {
        const aDate = a.cookLogs[0]?.cookedAt ?? "";
        const bDate = b.cookLogs[0]?.cookedAt ?? "";
        return bDate.localeCompare(aDate);
      }
      case "highest-rated": {
        const aRating = a.cookLogs[0]?.rating ?? 0;
        const bRating = b.cookLogs[0]?.rating ?? 0;
        return bRating - aRating;
      }
      case "recent":
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-stone-800">My Recipes</h1>
        <div className="flex gap-2">
          {recipes.length > 0 && (
            <button
              onClick={() => {
                const random = recipes[Math.floor(Math.random() * recipes.length)];
                router.push(`/recipes/${random.id}`);
              }}
              className="px-4 py-2 rounded-lg text-sm font-medium border border-stone-300 hover:bg-stone-50 transition-colors"
            >
              Pick Random
            </button>
          )}
          <Link
            href="/recipes/new"
            className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800 transition-colors"
          >
            + New Recipe
          </Link>
        </div>
      </div>
      <p className="text-stone-400 text-sm mb-6">{greeting}</p>

      {recipes.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 mb-6">
          <button
            onClick={() => setMealPlanOpen(!mealPlanOpen)}
            className="w-full flex items-center justify-between p-5"
          >
            <h2 className="font-semibold text-stone-800">This Week&apos;s Meals</h2>
            <div className="flex items-center gap-2">
              <span className="text-xs text-stone-400">{mealPlan.length}/3 selected</span>
              <span className={`text-stone-400 text-sm transition-transform ${mealPlanOpen ? "rotate-180" : ""}`}>&#9660;</span>
            </div>
          </button>
          {mealPlanOpen && (
            <div className="px-5 pb-5">
              {mealPlan.length === 0 ? (
                <p className="text-stone-400 text-sm">No meals planned yet. Hit the + button on a recipe to add it.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {mealPlan.map((entry) => (
                    <div key={entry.id} className="flex items-center justify-between bg-green-50 rounded-lg px-4 py-2.5">
                      <Link href={`/recipes/${entry.recipe.id}`} className="text-sm font-medium text-stone-800 hover:text-green-700 transition-colors">
                        {entry.recipe.title}
                      </Link>
                      <button
                        onClick={() => toggleMealPlan(entry.recipeId)}
                        className="text-xs text-stone-400 hover:text-red-500 transition-colors"
                        aria-label={`Remove ${entry.recipe.title} from this week`}
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 mb-6">
        <label htmlFor="recipe-search" className="sr-only">Search recipes</label>
        <input
          id="recipe-search"
          type="text"
          placeholder="Search for something tasty..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400"
        />
        <label htmlFor="recipe-sort" className="sr-only">Sort recipes</label>
        <select
          id="recipe-sort"
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
          className="px-3 py-2 border border-stone-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
        >
          <option value="recent">Recently Added</option>
          <option value="alpha">A-Z</option>
          <option value="most-made">Most Made</option>
          <option value="last-cooked">Last Cooked</option>
          <option value="highest-rated">Highest Rated</option>
        </select>
      </div>

      {error ? (
        <div className="text-center py-16">
          <p className="text-red-600 mb-2">{error}</p>
          <button
            onClick={loadRecipes}
            className="text-sm text-green-700 hover:underline"
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <p className="text-stone-500 text-center py-16">Rummaging through the pantry...</p>
      ) : sorted.length === 0 && search ? (
        <div className="text-center py-16 text-stone-400">
          <p className="text-lg mb-1">Nothing matching &ldquo;{search}&rdquo;</p>
          <p className="text-sm">Try a different search, or maybe it&apos;s time for a new recipe?</p>
        </div>
      ) : sorted.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-4">🍳</p>
          <p className="text-lg text-stone-600 font-medium mb-2">Your kitchen is empty!</p>
          <p className="text-stone-400 text-sm mb-6">Let&apos;s fix that. Add a recipe by hand, or let the AI assistant help you get started.</p>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/ai"
              className="bg-green-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-green-800 transition-colors"
            >
              Ask the AI Assistant
            </Link>
            <Link
              href="/recipes/new"
              className="px-5 py-2.5 rounded-lg text-sm font-medium border border-stone-300 hover:bg-stone-50 transition-colors"
            >
              Add Manually
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid gap-4">
          {sorted.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="bg-white rounded-xl shadow-sm border border-stone-200 p-5 hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 block"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-stone-800">{recipe.title}</h2>
                  {recipe.description && (
                    <p className="text-stone-500 text-sm mt-1 line-clamp-2">{recipe.description}</p>
                  )}
                  {recipe.tags && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {recipe.tags.split(",").map((tag) => (
                        <span
                          key={tag}
                          role="link"
                          tabIndex={0}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            router.push(`/tags/${encodeURIComponent(tag.trim())}`);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              router.push(`/tags/${encodeURIComponent(tag.trim())}`);
                            }
                          }}
                          className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full hover:bg-green-200 transition-colors cursor-pointer"
                        >
                          {tag.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-start gap-3 ml-4 shrink-0">
                  <div className="text-right text-xs text-stone-400">
                    <div>Made {recipe._count.cookLogs}x</div>
                    {recipe.cookLogs[0] && (
                      <div>
                        Last: {new Date(recipe.cookLogs[0].cookedAt).toLocaleDateString()}
                      </div>
                    )}
                    {recipe.cookLogs[0]?.rating && (
                      <div className="text-amber-400" aria-label={`Rating: ${recipe.cookLogs[0].rating} out of 5`}>
                        {"★".repeat(recipe.cookLogs[0].rating)}
                      </div>
                    )}
                  </div>
                  <button
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleMealPlan(recipe.id);
                    }}
                    aria-label={mealPlan.some((p) => p.recipeId === recipe.id) ? `Remove ${recipe.title} from this week` : `Add ${recipe.title} to this week`}
                    title={mealPlan.some((p) => p.recipeId === recipe.id) ? "Remove from this week" : "Add to this week"}
                    className={`text-sm font-bold w-7 h-7 flex items-center justify-center rounded-full border-2 transition-colors ${
                      mealPlan.some((p) => p.recipeId === recipe.id)
                        ? "border-green-700 bg-green-700 text-white"
                        : "border-stone-300 text-stone-300 hover:border-green-600 hover:text-green-600"
                    }`}
                  >
                    {mealPlan.some((p) => p.recipeId === recipe.id) ? "✓" : "+"}
                  </button>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

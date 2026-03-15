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

export default function HomePage() {
  const router = useRouter();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [greeting, setGreeting] = useState("");
  useEffect(() => {
    setGreeting(GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);
  }, []);

  useEffect(() => {
    fetch("/api/recipes")
      .then((r) => r.json())
      .then((data) => {
        setRecipes(data);
        setLoading(false);
      });
  }, []);

  const filtered = recipes.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      (r.description ?? "").toLowerCase().includes(q) ||
      (r.tags ?? "").toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h1 className="text-2xl font-bold text-stone-800">My Recipes</h1>
        <Link
          href="/recipes/new"
          className="bg-rose-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-rose-800 transition-colors"
        >
          + New Recipe
        </Link>
      </div>
      <p className="text-stone-400 text-sm mb-6">{greeting}</p>

      <input
        type="text"
        placeholder="Search for something tasty..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full mb-6 px-4 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-rose-400"
      />

      {loading ? (
        <p className="text-stone-500 text-center py-16">Rummaging through the pantry...</p>
      ) : filtered.length === 0 && search ? (
        <div className="text-center py-16 text-stone-400">
          <p className="text-lg mb-1">Nothing matching &ldquo;{search}&rdquo;</p>
          <p className="text-sm">Try a different search, or maybe it&apos;s time for a new recipe?</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-4">🍳</p>
          <p className="text-lg text-stone-600 font-medium mb-2">Your kitchen is empty!</p>
          <p className="text-stone-400 text-sm mb-6">Let&apos;s fix that. Add a recipe by hand, or let the AI assistant help you get started.</p>
          <div className="flex items-center justify-center gap-3">
            <Link
              href="/ai"
              className="bg-rose-700 text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-rose-800 transition-colors"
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
          {filtered.map((recipe) => (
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
                        <button
                          key={tag}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            router.push(`/tags/${encodeURIComponent(tag.trim())}`);
                          }}
                          className="bg-rose-100 text-rose-800 text-xs px-2 py-0.5 rounded-full hover:bg-rose-200 transition-colors cursor-pointer"
                        >
                          {tag.trim()}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-right text-xs text-stone-400 ml-4 shrink-0">
                  <div>Made {recipe._count.cookLogs}x</div>
                  {recipe.cookLogs[0] && (
                    <div>
                      Last: {new Date(recipe.cookLogs[0].cookedAt).toLocaleDateString()}
                    </div>
                  )}
                  {recipe.cookLogs[0]?.rating && (
                    <div>{"★".repeat(recipe.cookLogs[0].rating)}</div>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

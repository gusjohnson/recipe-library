"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-stone-800">My Recipes</h1>
        <Link
          href="/recipes/new"
          className="bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-amber-800 transition-colors"
        >
          + New Recipe
        </Link>
      </div>

      <input
        type="text"
        placeholder="Search recipes..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full mb-6 px-4 py-2 border border-stone-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-amber-400"
      />

      {loading ? (
        <p className="text-stone-500">Loading...</p>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-stone-400">
          <p className="text-lg mb-2">No recipes yet.</p>
          <Link href="/recipes/new" className="text-amber-700 underline">
            Add your first recipe
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {filtered.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="bg-white rounded-xl shadow-sm border border-stone-200 p-5 hover:shadow-md transition-shadow block"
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
                          className="bg-amber-100 text-amber-800 text-xs px-2 py-0.5 rounded-full hover:bg-amber-200 transition-colors cursor-pointer"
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

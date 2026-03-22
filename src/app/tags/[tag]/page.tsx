"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  tags: string | null;
  createdAt: string;
  _count: { cookLogs: number; comments: number };
  cookLogs: { cookedAt: string; rating: number | null }[];
}

export default function TagPage() {
  const { tag } = useParams<{ tag: string }>();
  const router = useRouter();
  const decodedTag = decodeURIComponent(tag);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  function loadRecipes() {
    setLoading(true);
    setError("");
    fetch(`/api/tags/${encodeURIComponent(decodedTag)}`)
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

  useEffect(() => {
    loadRecipes();
  }, [decodedTag]);

  return (
    <div>
      <Link href="/" className="text-stone-400 hover:text-stone-600 text-sm inline-block mb-2">
        ← All Recipes
      </Link>
      <h1 className="text-2xl font-bold text-stone-800 mb-6">
        Recipes tagged{" "}
        <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xl">
          {decodedTag}
        </span>
      </h1>

      {error ? (
        <div className="text-center py-16">
          <p className="text-red-600 mb-2">{error}</p>
          <button onClick={loadRecipes} className="text-sm text-green-700 hover:underline">Try again</button>
        </div>
      ) : loading ? (
        <p className="text-stone-500">Loading...</p>
      ) : recipes.length === 0 ? (
        <p className="text-stone-400">No recipes with this tag.</p>
      ) : (
        <div className="grid gap-4">
          {recipes.map((recipe) => (
            <Link
              key={recipe.id}
              href={`/recipes/${recipe.id}`}
              className="bg-white rounded-xl shadow-sm border border-stone-200 p-5 hover:shadow-md transition-shadow block"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-stone-800">
                    {recipe.title}
                  </h2>
                  {recipe.description && (
                    <p className="text-stone-500 text-sm mt-1 line-clamp-2">
                      {recipe.description}
                    </p>
                  )}
                  {recipe.tags && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {recipe.tags.split(",").map((t) => (
                        <span
                          key={t}
                          role="link"
                          tabIndex={0}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            router.push(`/tags/${encodeURIComponent(t.trim())}`);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              e.stopPropagation();
                              router.push(`/tags/${encodeURIComponent(t.trim())}`);
                            }
                          }}
                          className={`text-xs px-2 py-0.5 rounded-full cursor-pointer ${
                            t.trim().toLowerCase() === decodedTag.toLowerCase()
                              ? "bg-green-200 text-green-900 font-medium"
                              : "bg-green-100 text-green-800 hover:bg-green-200 transition-colors"
                          }`}
                        >
                          {t.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div className="text-right text-xs text-stone-400 ml-4 shrink-0">
                  <div>Made {recipe._count.cookLogs}x</div>
                  {recipe.cookLogs[0] && (
                    <div>
                      Last:{" "}
                      {new Date(
                        recipe.cookLogs[0].cookedAt
                      ).toLocaleDateString()}
                    </div>
                  )}
                  {recipe.cookLogs[0]?.rating && (
                    <div className="text-amber-400" aria-label={`Rating: ${recipe.cookLogs[0].rating} out of 5`}>
                      {"★".repeat(recipe.cookLogs[0].rating)}
                    </div>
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

"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function NewRecipeForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    title: "",
    description: "",
    ingredients: "",
    instructions: "",
    tags: "",
    source: "",
  });

  useEffect(() => {
    if (searchParams.get("import") === "true") {
      const stored = sessionStorage.getItem("importedRecipe");
      if (stored) {
        try {
          const recipe = JSON.parse(stored);
          setForm({
            title: recipe.title || "",
            description: recipe.description || "",
            ingredients: recipe.ingredients || "",
            instructions: recipe.instructions || "",
            tags: recipe.tags || "",
            source: recipe.source || "",
          });
        } catch {
          // ignore parse errors
        }
        sessionStorage.removeItem("importedRecipe");
      }
    }
  }, [searchParams]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      const recipe = await res.json();
      router.push(`/recipes/${recipe.id}`);
    } else {
      setError("Failed to save recipe. Please try again.");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl">
      <Link href="/" className="text-stone-400 hover:text-stone-600 text-sm inline-block mb-2">← Back</Link>
      <h1 className="text-2xl font-bold mb-6">New Recipe</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
        <div>
          <label htmlFor="new-title" className="block text-sm font-medium text-stone-700 mb-1">Title *</label>
          <input
            id="new-title"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
          />
        </div>
        <div>
          <label htmlFor="new-description" className="block text-sm font-medium text-stone-700 mb-1">Description</label>
          <input
            id="new-description"
            name="description"
            value={form.description}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
          />
        </div>
        <div>
          <label htmlFor="new-ingredients" className="block text-sm font-medium text-stone-700 mb-1">Ingredients *</label>
          <textarea
            id="new-ingredients"
            name="ingredients"
            value={form.ingredients}
            onChange={handleChange}
            required
            rows={6}
            placeholder="The good stuff, one per line"
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="new-instructions" className="block text-sm font-medium text-stone-700 mb-1">Instructions *</label>
          <textarea
            id="new-instructions"
            name="instructions"
            value={form.instructions}
            onChange={handleChange}
            required
            rows={8}
            placeholder="Walk us through the magic..."
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 font-mono text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="new-tags" className="block text-sm font-medium text-stone-700 mb-1">Tags</label>
            <input
              id="new-tags"
              name="tags"
              value={form.tags}
              onChange={handleChange}
              placeholder="e.g. pasta, italian, quick"
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>
          <div>
            <label htmlFor="new-source" className="block text-sm font-medium text-stone-700 mb-1">Source</label>
            <input
              id="new-source"
              name="source"
              value={form.source}
              onChange={handleChange}
              placeholder="URL or book name"
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>
        </div>
        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="bg-green-700 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Recipe"}
          </button>
          <Link
            href="/"
            className="px-6 py-2 rounded-lg font-medium border border-stone-300 hover:bg-stone-50 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default function NewRecipePage() {
  return (
    <Suspense fallback={<p className="text-stone-500">Loading...</p>}>
      <NewRecipeForm />
    </Suspense>
  );
}

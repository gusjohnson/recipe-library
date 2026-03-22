"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";

export default function EditRecipePage() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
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
    fetch(`/api/recipes/${id}`)
      .then((r) => r.json())
      .then((data) => {
        setForm({
          title: data.title ?? "",
          description: data.description ?? "",
          ingredients: data.ingredients ?? "",
          instructions: data.instructions ?? "",
          tags: data.tags ?? "",
          source: data.source ?? "",
        });
        setLoading(false);
      });
  }, [id]);

  function handleChange(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const res = await fetch(`/api/recipes/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      router.push(`/recipes/${id}`);
    } else {
      setError("Failed to save changes. Please try again.");
      setSaving(false);
    }
  }

  if (loading) return <p className="text-stone-500">Loading...</p>;

  return (
    <div className="max-w-2xl">
      <Link href={`/recipes/${id}`} className="text-stone-400 hover:text-stone-600 text-sm inline-block mb-2">← Back</Link>
      <h1 className="text-2xl font-bold mb-6">Edit Recipe</h1>
      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-red-700 text-sm">{error}</p>
          </div>
        )}
        <div>
          <label htmlFor="edit-title" className="block text-sm font-medium text-stone-700 mb-1">Title *</label>
          <input
            id="edit-title"
            name="title"
            value={form.title}
            onChange={handleChange}
            required
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
          />
        </div>
        <div>
          <label htmlFor="edit-description" className="block text-sm font-medium text-stone-700 mb-1">Description</label>
          <input
            id="edit-description"
            name="description"
            value={form.description}
            onChange={handleChange}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
          />
        </div>
        <div>
          <label htmlFor="edit-ingredients" className="block text-sm font-medium text-stone-700 mb-1">Ingredients *</label>
          <textarea
            id="edit-ingredients"
            name="ingredients"
            value={form.ingredients}
            onChange={handleChange}
            required
            rows={6}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 font-mono text-sm"
          />
        </div>
        <div>
          <label htmlFor="edit-instructions" className="block text-sm font-medium text-stone-700 mb-1">Instructions *</label>
          <textarea
            id="edit-instructions"
            name="instructions"
            value={form.instructions}
            onChange={handleChange}
            required
            rows={8}
            className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 font-mono text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="edit-tags" className="block text-sm font-medium text-stone-700 mb-1">Tags</label>
            <input
              id="edit-tags"
              name="tags"
              value={form.tags}
              onChange={handleChange}
              placeholder="e.g. pasta, italian, quick"
              className="w-full px-3 py-2 border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400"
            />
          </div>
          <div>
            <label htmlFor="edit-source" className="block text-sm font-medium text-stone-700 mb-1">Source</label>
            <input
              id="edit-source"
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
            {saving ? "Saving..." : "Save Changes"}
          </button>
          <Link
            href={`/recipes/${id}`}
            className="px-6 py-2 rounded-lg font-medium border border-stone-300 hover:bg-stone-50 transition-colors"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

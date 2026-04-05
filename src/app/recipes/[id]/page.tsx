"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import ReactMarkdown from "react-markdown";

interface CookLog {
  id: string;
  cookedAt: string;
  rating: number | null;
  notes: string | null;
}

interface Comment {
  id: string;
  content: string;
  createdAt: string;
}

interface Enhancement {
  id: string;
  prompt: string;
  response: string;
  createdAt: string;
}

interface Recipe {
  id: string;
  title: string;
  description: string | null;
  ingredients: string;
  instructions: string;
  tags: string | null;
  source: string | null;
  createdAt: string;
  cookLogs: CookLog[];
  comments: Comment[];
  aiPrompts: Enhancement[];
}

export default function RecipeDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Cook log form
  const [showLogForm, setShowLogForm] = useState(false);
  const [logForm, setLogForm] = useState({ cookedAt: "", rating: "", notes: "" });
  const [savingLog, setSavingLog] = useState(false);

  // Comment form
  const [commentText, setCommentText] = useState("");
  const [savingComment, setSavingComment] = useState(false);

  // Meal plan
  const [isPlanned, setIsPlanned] = useState(false);
  const [togglingPlan, setTogglingPlan] = useState(false);

  // Enhancements
  const [expandedEnhancement, setExpandedEnhancement] = useState<string | null>(null);

  // Delete confirmation
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmDeleteType, setConfirmDeleteType] = useState<"log" | "comment" | "recipe" | null>(null);

  function loadRecipe() {
    setError("");
    fetch(`/api/recipes/${id}`)
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load recipe");
        return r.json();
      })
      .then((data) => {
        setRecipe(data);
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
      .then((data) => {
        setIsPlanned((data.plans ?? []).some((p: { recipeId: string }) => p.recipeId === id));
      });
  }

  async function toggleMealPlan() {
    setTogglingPlan(true);
    const res = await fetch("/api/meal-plan", {
      method: isPlanned ? "DELETE" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ recipeId: id }),
    });
    if (res.ok || isPlanned) {
      loadMealPlan();
    }
    setTogglingPlan(false);
  }

  useEffect(() => { loadRecipe(); loadMealPlan(); }, [id]);

  async function handleDelete() {
    await fetch(`/api/recipes/${id}`, { method: "DELETE" });
    router.push("/");
  }

  async function handleLogSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSavingLog(true);
    const res = await fetch(`/api/recipes/${id}/cook-logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(logForm),
    });
    if (res.ok) {
      setLogForm({ cookedAt: "", rating: "", notes: "" });
      setShowLogForm(false);
      loadRecipe();
    }
    setSavingLog(false);
  }

  async function handleDeleteLog(logId: string) {
    await fetch(`/api/cook-logs/${logId}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    setConfirmDeleteType(null);
    loadRecipe();
  }

  async function handleCommentSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSavingComment(true);
    await fetch(`/api/recipes/${id}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: commentText }),
    });
    setCommentText("");
    setSavingComment(false);
    loadRecipe();
  }

  async function handleDeleteComment(commentId: string) {
    await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
    setConfirmDeleteId(null);
    setConfirmDeleteType(null);
    loadRecipe();
  }

  if (loading) return <p className="text-stone-500 text-center py-16">Preheating the oven...</p>;
  if (error) return (
    <div className="text-center py-16">
      <p className="text-red-600 mb-2">{error}</p>
      <button onClick={loadRecipe} className="text-sm text-green-700 hover:underline">Try again</button>
    </div>
  );
  if (!recipe) return <p className="text-stone-500 text-center py-16">Hmm, that recipe seems to have vanished. Maybe it got eaten?</p>;

  return (
    <div className="max-w-2xl">
      <Link href="/" className="text-stone-400 hover:text-stone-600 text-sm inline-block mb-2">← All Recipes</Link>
      <h1 className="text-2xl font-bold text-stone-800 mb-3">{recipe.title}</h1>
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={toggleMealPlan}
          disabled={togglingPlan}
          className={`text-sm px-3 py-1.5 rounded-lg border transition-colors disabled:opacity-50 ${
            isPlanned
              ? "border-green-700 bg-green-700 text-white hover:bg-green-800"
              : "border-green-300 text-green-700 hover:bg-green-50"
          }`}
        >
          {isPlanned ? "Pinned" : "Pin"}
        </button>
        <Link
          href={`/ai?recipeId=${id}`}
          className="text-sm px-3 py-1.5 rounded-lg border border-green-300 text-green-700 hover:bg-green-50 transition-colors"
        >
          Enhance with AI
        </Link>
        <Link
          href={`/recipes/${id}/edit`}
          className="text-sm px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-50 transition-colors"
        >
          Edit
        </Link>
        {confirmDeleteType === "recipe" ? (
          <span className="flex items-center gap-2 text-sm">
            <span className="text-red-600">Delete this recipe?</span>
            <button
              onClick={handleDelete}
              className="px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 transition-colors"
            >
              Yes, delete
            </button>
            <button
              onClick={() => setConfirmDeleteType(null)}
              className="px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-50 transition-colors"
            >
              Cancel
            </button>
          </span>
        ) : (
          <button
            onClick={() => setConfirmDeleteType("recipe")}
            className="text-sm px-3 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
          >
            Delete
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mb-6">
        {recipe.description && <p className="text-stone-500 mb-4">{recipe.description}</p>}
        {recipe.tags && (
          <div className="flex flex-wrap gap-1 mb-4">
            {recipe.tags.split(",").map((tag) => (
              <Link
                key={tag}
                href={`/tags/${encodeURIComponent(tag.trim())}`}
                className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full hover:bg-green-200 transition-colors"
              >
                {tag.trim()}
              </Link>
            ))}
          </div>
        )}
        {recipe.source && (
          <p className="text-xs text-stone-400 mb-4">Source: {recipe.source}</p>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h2 className="font-semibold text-stone-700 mb-2 text-sm uppercase tracking-wide">Ingredients</h2>
            <div className="text-sm text-stone-600 whitespace-pre-wrap leading-relaxed">{recipe.ingredients}</div>
          </div>
          <div>
            <h2 className="font-semibold text-stone-700 mb-2 text-sm uppercase tracking-wide">Instructions</h2>
            <div className="text-sm text-stone-600 whitespace-pre-wrap leading-relaxed">{recipe.instructions}</div>
          </div>
        </div>
      </div>

      {/* Enhancement Ideas */}
      {recipe.aiPrompts.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mb-6">
          <h2 className="font-semibold text-stone-800 mb-4">Enhancement Ideas ({recipe.aiPrompts.length})</h2>
          <div className="space-y-3">
            {recipe.aiPrompts.map((e) => (
              <div key={e.id} className="border-b border-stone-100 pb-3 last:border-0 last:pb-0">
                <button
                  onClick={() => setExpandedEnhancement(expandedEnhancement === e.id ? null : e.id)}
                  className="w-full text-left flex items-start justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-medium text-stone-700">{e.prompt}</p>
                    <p className="text-xs text-stone-400 mt-0.5">{new Date(e.createdAt).toLocaleString()}</p>
                  </div>
                  <span className="text-stone-400 text-xs shrink-0 mt-1">
                    {expandedEnhancement === e.id ? "Hide" : "Show"}
                  </span>
                </button>
                {expandedEnhancement === e.id && (
                  <div className="prose prose-stone prose-sm max-w-none mt-3 pl-0">
                    <ReactMarkdown>{e.response}</ReactMarkdown>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Cook Log */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-stone-800">Cook Log ({recipe.cookLogs.length})</h2>
          <button
            onClick={() => setShowLogForm(!showLogForm)}
            className="text-sm bg-green-700 text-white px-3 py-1.5 rounded-lg hover:bg-green-800 transition-colors"
          >
            + Log a Cook
          </button>
        </div>

        {showLogForm && (
          <form onSubmit={handleLogSubmit} className="mb-4 p-4 bg-green-50 rounded-lg space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="log-date" className="block text-xs font-medium text-stone-600 mb-1">Date *</label>
                <input
                  id="log-date"
                  type="date"
                  value={logForm.cookedAt}
                  onChange={(e) => setLogForm({ ...logForm, cookedAt: e.target.value })}
                  required
                  className="w-full px-3 py-1.5 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                />
              </div>
              <div>
                <label htmlFor="log-rating" className="block text-xs font-medium text-stone-600 mb-1">Rating</label>
                <select
                  id="log-rating"
                  value={logForm.rating}
                  onChange={(e) => setLogForm({ ...logForm, rating: e.target.value })}
                  className="w-full px-3 py-1.5 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                  <option value="">No rating</option>
                  <option value="1">★ (1)</option>
                  <option value="2">★★ (2)</option>
                  <option value="3">★★★ (3)</option>
                  <option value="4">★★★★ (4)</option>
                  <option value="5">★★★★★ (5)</option>
                </select>
              </div>
            </div>
            <div>
              <label htmlFor="log-notes" className="block text-xs font-medium text-stone-600 mb-1">Notes</label>
              <textarea
                id="log-notes"
                value={logForm.notes}
                onChange={(e) => setLogForm({ ...logForm, notes: e.target.value })}
                rows={2}
                placeholder="Nailed it? Burned it? Tell the tale..."
                className="w-full px-3 py-1.5 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={savingLog}
                className="bg-green-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-800 disabled:opacity-50"
              >
                {savingLog ? "Saving..." : "Save"}
              </button>
              <button
                type="button"
                onClick={() => setShowLogForm(false)}
                className="px-4 py-1.5 rounded-lg text-sm border border-stone-300 hover:bg-stone-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {recipe.cookLogs.length === 0 ? (
          <p className="text-stone-400 text-sm">You haven&apos;t made this one yet — give it a go!</p>
        ) : (
          <div className="space-y-3">
            {recipe.cookLogs.map((log) => (
              <div key={log.id} className="flex items-start justify-between border-b border-stone-100 pb-3 last:border-0 last:pb-0">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{new Date(log.cookedAt).toLocaleDateString()}</span>
                    {log.rating && <span className="text-amber-500 text-sm" aria-label={`Rating: ${log.rating} out of 5`}>{"★".repeat(log.rating)}</span>}
                  </div>
                  {log.notes && <p className="text-sm text-stone-500 mt-0.5">{log.notes}</p>}
                </div>
                {confirmDeleteId === log.id && confirmDeleteType === "log" ? (
                  <span className="flex items-center gap-2 ml-4 shrink-0">
                    <button
                      onClick={() => handleDeleteLog(log.id)}
                      className="text-xs text-white bg-red-600 px-2 py-1 rounded hover:bg-red-700"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => { setConfirmDeleteId(null); setConfirmDeleteType(null); }}
                      className="text-xs text-stone-500 hover:text-stone-700"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => { setConfirmDeleteId(log.id); setConfirmDeleteType("log"); }}
                    className="text-xs text-red-400 hover:text-red-600 ml-4"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Comments */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6">
        <h2 className="font-semibold text-stone-800 mb-4">Comments ({recipe.comments.length})</h2>

        <form onSubmit={handleCommentSubmit} className="mb-4 flex gap-2">
          <label htmlFor="comment-input" className="sr-only">Add a comment</label>
          <input
            id="comment-input"
            type="text"
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            placeholder="Jot down a thought..."
            className="flex-1 px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
          />
          <button
            type="submit"
            disabled={savingComment || !commentText.trim()}
            className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800 disabled:opacity-50"
          >
            Post
          </button>
        </form>

        {recipe.comments.length === 0 ? (
          <p className="text-stone-400 text-sm">No notes yet. How did it taste? Any tweaks for next time?</p>
        ) : (
          <div className="space-y-3">
            {recipe.comments.map((comment) => (
              <div key={comment.id} className="flex items-start justify-between border-b border-stone-100 pb-3 last:border-0 last:pb-0">
                <div>
                  <p className="text-sm text-stone-700">{comment.content}</p>
                  <p className="text-xs text-stone-400 mt-0.5">{new Date(comment.createdAt).toLocaleString()}</p>
                </div>
                {confirmDeleteId === comment.id && confirmDeleteType === "comment" ? (
                  <span className="flex items-center gap-2 ml-4 shrink-0">
                    <button
                      onClick={() => handleDeleteComment(comment.id)}
                      className="text-xs text-white bg-red-600 px-2 py-1 rounded hover:bg-red-700"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => { setConfirmDeleteId(null); setConfirmDeleteType(null); }}
                      className="text-xs text-stone-500 hover:text-stone-700"
                    >
                      Cancel
                    </button>
                  </span>
                ) : (
                  <button
                    onClick={() => { setConfirmDeleteId(comment.id); setConfirmDeleteType("comment"); }}
                    className="text-xs text-red-400 hover:text-red-600 ml-4"
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

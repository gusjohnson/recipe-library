"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { parseBookmarksHtml, BookmarkEntry } from "@/lib/parse-bookmarks";

interface ImportedRecipe {
  title: string;
  description: string;
  ingredients: string;
  instructions: string;
  tags: string;
  source: string;
}

interface BulkItem {
  url: string;
  title: string;
  likelyRecipe: boolean;
  status: "pending" | "importing" | "success" | "error" | "saved";
  recipe?: ImportedRecipe;
  error?: string;
  selected: boolean;
}

export default function ImportPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"url" | "bookmarks">("url");

  // Single URL import state
  const [url, setUrl] = useState("");
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState("");
  const [importedRecipe, setImportedRecipe] = useState<ImportedRecipe | null>(null);
  const [saving, setSaving] = useState(false);

  // Bulk import state
  const [bookmarks, setBookmarks] = useState<BulkItem[]>([]);
  const [bulkRunning, setBulkRunning] = useState(false);
  const [bulkProgress, setBulkProgress] = useState({ done: 0, total: 0 });
  const [savingAll, setSavingAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef(false);

  // Single URL import
  async function handleUrlImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    setImportError("");
    setImportedRecipe(null);

    try {
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json();
      if (data.error) {
        setImportError(data.error);
      } else {
        setImportedRecipe(data.recipe);
      }
    } catch {
      setImportError("Import failed. Please try again.");
    }
    setImporting(false);
  }

  async function handleSaveRecipe() {
    if (!importedRecipe) return;
    setSaving(true);
    const res = await fetch("/api/recipes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(importedRecipe),
    });
    if (res.ok) {
      const saved = await res.json();
      router.push(`/recipes/${saved.id}`);
    } else {
      setSaving(false);
    }
  }

  function handleEditBeforeSaving() {
    if (!importedRecipe) return;
    sessionStorage.setItem("importedRecipe", JSON.stringify(importedRecipe));
    router.push("/recipes/new?import=true");
  }

  // Bookmarks import
  function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const entries = parseBookmarksHtml(reader.result as string);
      setBookmarks(
        entries.map((entry: BookmarkEntry) => ({
          ...entry,
          status: "pending" as const,
          selected: entry.likelyRecipe,
        }))
      );
    };
    reader.readAsText(file);
  }

  function toggleAll(checked: boolean) {
    setBookmarks((prev) =>
      prev.map((b) => (b.status === "pending" ? { ...b, selected: checked } : b))
    );
  }

  async function handleBulkImport() {
    const selected = bookmarks.filter((b) => b.selected && b.status === "pending");
    if (selected.length === 0) return;

    setBulkRunning(true);
    abortRef.current = false;
    setBulkProgress({ done: 0, total: selected.length });

    const DELAY_MS = 6000;
    const MAX_RETRIES = 3;

    for (let i = 0; i < selected.length; i++) {
      if (abortRef.current) break;

      const item = selected[i];
      setBookmarks((prev) =>
        prev.map((b) => (b.url === item.url ? { ...b, status: "importing" } : b))
      );

      let success = false;
      for (let attempt = 0; attempt < MAX_RETRIES && !success; attempt++) {
        try {
          const res = await fetch("/api/import", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: item.url }),
          });

          // Retry on rate limit
          if (res.status === 429) {
            const backoff = DELAY_MS * (attempt + 1);
            await new Promise((r) => setTimeout(r, backoff));
            continue;
          }

          const data = await res.json();

          if (data.error) {
            setBookmarks((prev) =>
              prev.map((b) =>
                b.url === item.url ? { ...b, status: "error", error: data.error } : b
              )
            );
          } else {
            setBookmarks((prev) =>
              prev.map((b) =>
                b.url === item.url ? { ...b, status: "success", recipe: data.recipe } : b
              )
            );
          }
          success = true;
        } catch {
          if (attempt === MAX_RETRIES - 1) {
            setBookmarks((prev) =>
              prev.map((b) =>
                b.url === item.url ? { ...b, status: "error", error: "Network error" } : b
              )
            );
          } else {
            await new Promise((r) => setTimeout(r, DELAY_MS * (attempt + 1)));
          }
        }
      }

      setBulkProgress({ done: i + 1, total: selected.length });

      // Delay between requests to stay within Gemini rate limits
      if (i < selected.length - 1 && !abortRef.current) {
        await new Promise((r) => setTimeout(r, DELAY_MS));
      }
    }

    setBulkRunning(false);
  }

  async function handleSaveAll() {
    const toSave = bookmarks.filter((b) => b.status === "success" && b.recipe);
    if (toSave.length === 0) return;
    setSavingAll(true);

    for (const item of toSave) {
      try {
        await fetch("/api/recipes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(item.recipe),
        });
        setBookmarks((prev) =>
          prev.map((b) => (b.url === item.url ? { ...b, status: "saved" } : b))
        );
      } catch {
        // skip failed saves
      }
    }

    setSavingAll(false);
  }

  async function handleSaveSingle(item: BulkItem) {
    if (!item.recipe) return;
    try {
      await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.recipe),
      });
      setBookmarks((prev) =>
        prev.map((b) => (b.url === item.url ? { ...b, status: "saved" } : b))
      );
    } catch {
      // skip
    }
  }

  const successCount = bookmarks.filter((b) => b.status === "success").length;
  const savedCount = bookmarks.filter((b) => b.status === "saved").length;
  const pendingSelected = bookmarks.filter((b) => b.selected && b.status === "pending").length;

  return (
    <div className="max-w-2xl">
      <Link href="/" className="text-stone-400 hover:text-stone-600 text-sm inline-block mb-2">
        ← All Recipes
      </Link>
      <h1 className="text-2xl font-bold text-stone-800 mb-6">Import Recipes</h1>

      {/* Mode tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mb-6">
        <div className="flex gap-2 mb-4" role="group" aria-label="Import mode">
          <button
            onClick={() => setMode("url")}
            aria-pressed={mode === "url"}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "url"
                ? "bg-green-700 text-white"
                : "border border-stone-300 hover:bg-stone-50"
            }`}
          >
            From URL
          </button>
          <button
            onClick={() => setMode("bookmarks")}
            aria-pressed={mode === "bookmarks"}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              mode === "bookmarks"
                ? "bg-green-700 text-white"
                : "border border-stone-300 hover:bg-stone-50"
            }`}
          >
            From Bookmarks File
          </button>
        </div>

        {mode === "url" && (
          <form onSubmit={handleUrlImport} className="space-y-4">
            <div>
              <label htmlFor="import-url" className="block text-sm font-medium text-stone-700 mb-1">
                Recipe URL
              </label>
              <input
                id="import-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                required
                placeholder="https://www.example.com/recipe/..."
                className="w-full px-3 py-2 border border-stone-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-400"
              />
            </div>
            <button
              type="submit"
              disabled={importing}
              className="bg-green-700 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
            >
              {importing ? "Importing..." : "Import Recipe"}
            </button>
          </form>
        )}

        {mode === "bookmarks" && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Bookmarks HTML File
              </label>
              <p className="text-xs text-stone-400 mb-2">
                Export bookmarks from your browser (Chrome: Bookmarks Manager &gt; Export bookmarks)
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept=".html,.htm"
                onChange={handleFileSelect}
                className="text-sm text-stone-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border file:border-stone-300 file:text-sm file:font-medium file:bg-white file:text-stone-700 hover:file:bg-stone-50 file:cursor-pointer file:transition-colors"
              />
            </div>

            {bookmarks.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <p className="text-sm text-stone-600">
                    Found {bookmarks.length} bookmarks
                    {" "}
                    <span className="text-stone-400">
                      ({bookmarks.filter((b) => b.likelyRecipe).length} look like recipes)
                    </span>
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => toggleAll(true)}
                      className="text-xs text-green-700 hover:underline"
                    >
                      Select all
                    </button>
                    <button
                      onClick={() => toggleAll(false)}
                      className="text-xs text-stone-500 hover:underline"
                    >
                      Deselect all
                    </button>
                  </div>
                </div>

                <div className="max-h-64 overflow-y-auto border border-stone-200 rounded-lg divide-y divide-stone-100">
                  {bookmarks.map((item, i) => (
                    <label
                      key={i}
                      className="flex items-center gap-3 px-3 py-2 hover:bg-stone-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.selected}
                        disabled={item.status !== "pending"}
                        onChange={(e) =>
                          setBookmarks((prev) =>
                            prev.map((b, j) =>
                              j === i ? { ...b, selected: e.target.checked } : b
                            )
                          )
                        }
                        className="accent-green-700"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-stone-700 truncate">
                          {item.title || item.url}
                        </p>
                        <p className="text-xs text-stone-400 truncate">{item.url}</p>
                      </div>
                      {item.status === "importing" && (
                        <span className="text-xs text-green-600 shrink-0">Importing...</span>
                      )}
                      {item.status === "success" && (
                        <span className="text-xs text-green-600 shrink-0">Done</span>
                      )}
                      {item.status === "error" && (
                        <span className="text-xs text-red-500 shrink-0" title={item.error}>
                          Failed
                        </span>
                      )}
                      {item.status === "saved" && (
                        <span className="text-xs text-green-700 font-medium shrink-0">Saved</span>
                      )}
                    </label>
                  ))}
                </div>

                <div className="flex gap-2">
                  {!bulkRunning ? (
                    <button
                      onClick={handleBulkImport}
                      disabled={pendingSelected === 0}
                      className="bg-green-700 text-white px-6 py-2 rounded-lg font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
                    >
                      Import {pendingSelected} Selected
                    </button>
                  ) : (
                    <button
                      onClick={() => {
                        abortRef.current = true;
                      }}
                      className="px-6 py-2 rounded-lg font-medium border border-red-300 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Stop ({bulkProgress.done}/{bulkProgress.total})
                    </button>
                  )}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Single URL import error */}
      {mode === "url" && importError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6">
          <p className="text-red-700 text-sm">{importError}</p>
        </div>
      )}

      {/* Single URL import result */}
      {mode === "url" && importedRecipe && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-stone-800">Imported Recipe</h2>
            <div className="flex gap-2">
              <button
                onClick={handleEditBeforeSaving}
                className="text-sm px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-50 transition-colors"
              >
                Edit First
              </button>
              <button
                onClick={handleSaveRecipe}
                disabled={saving}
                className="bg-green-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Recipe"}
              </button>
            </div>
          </div>

          <h3 className="text-lg font-semibold text-stone-800 mb-1">
            {importedRecipe.title}
          </h3>
          {importedRecipe.description && (
            <p className="text-stone-500 text-sm mb-3">{importedRecipe.description}</p>
          )}
          {importedRecipe.tags && (
            <div className="flex flex-wrap gap-1 mb-3">
              {importedRecipe.tags.split(",").map((tag) => (
                <span
                  key={tag}
                  className="bg-green-100 text-green-800 text-xs px-2 py-0.5 rounded-full"
                >
                  {tag.trim()}
                </span>
              ))}
            </div>
          )}
          <p className="text-xs text-stone-400 mb-4">
            Source: {importedRecipe.source}
          </p>

          <div className="grid md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold text-stone-700 mb-2 text-sm uppercase tracking-wide">
                Ingredients
              </h4>
              <pre className="text-sm text-stone-600 whitespace-pre-wrap font-sans leading-relaxed">
                {importedRecipe.ingredients}
              </pre>
            </div>
            <div>
              <h4 className="font-semibold text-stone-700 mb-2 text-sm uppercase tracking-wide">
                Instructions
              </h4>
              <pre className="text-sm text-stone-600 whitespace-pre-wrap font-sans leading-relaxed">
                {importedRecipe.instructions}
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* Bulk import results */}
      {mode === "bookmarks" && (successCount > 0 || savedCount > 0) && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-stone-800">
              Results ({successCount} imported, {savedCount} saved)
            </h2>
            {successCount > 0 && (
              <button
                onClick={handleSaveAll}
                disabled={savingAll}
                className="bg-green-700 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-800 transition-colors disabled:opacity-50"
              >
                {savingAll ? "Saving..." : `Save All (${successCount})`}
              </button>
            )}
          </div>

          <div className="space-y-3">
            {bookmarks
              .filter((b) => b.status === "success" || b.status === "saved")
              .map((item, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between border-b border-stone-100 pb-3 last:border-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-stone-800">
                      {item.recipe?.title}
                    </p>
                    {item.recipe?.tags && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {item.recipe.tags.split(",").map((tag) => (
                          <span
                            key={tag}
                            className="bg-green-100 text-green-800 text-[10px] px-1.5 py-0.5 rounded-full"
                          >
                            {tag.trim()}
                          </span>
                        ))}
                      </div>
                    )}
                    <p className="text-xs text-stone-400 truncate mt-1">{item.url}</p>
                  </div>
                  {item.status === "success" && (
                    <button
                      onClick={() => handleSaveSingle(item)}
                      className="text-sm text-green-700 hover:underline ml-3 shrink-0"
                    >
                      Save
                    </button>
                  )}
                  {item.status === "saved" && (
                    <span className="text-sm text-green-700 font-medium ml-3 shrink-0">
                      Saved
                    </span>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Loading state for single import */}
      {mode === "url" && importing && (
        <div className="bg-white rounded-xl shadow-sm border border-stone-200 p-6 text-stone-400 text-sm">
          Fetching and extracting recipe...
        </div>
      )}

      {/* Bulk progress bar */}
      {bulkRunning && (
        <div className="mt-4">
          <div
            className="w-full bg-stone-200 rounded-full h-2"
            role="progressbar"
            aria-valuenow={bulkProgress.done}
            aria-valuemin={0}
            aria-valuemax={bulkProgress.total}
            aria-label={`Importing ${bulkProgress.done} of ${bulkProgress.total}`}
          >
            <div
              className="bg-green-600 h-2 rounded-full transition-all"
              style={{
                width: `${(bulkProgress.done / bulkProgress.total) * 100}%`,
              }}
            />
          </div>
          <p className="text-xs text-stone-500 mt-1 text-center">
            Importing {bulkProgress.done} of {bulkProgress.total}...
          </p>
        </div>
      )}
    </div>
  );
}

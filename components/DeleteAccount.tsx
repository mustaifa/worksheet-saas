"use client";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState } from "react";

/** Self-service account deletion with a typed confirmation. */
export default function DeleteAccount() {
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function remove() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: typed.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "We couldn't delete your account just now. Please try again.");
      await signOut({ callbackUrl: "/?account=deleted" });
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <main className="max-w-xl mx-auto px-4 sm:px-6 py-12">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Delete my account</h1>
      <p className="mt-3 text-slate-700 dark:text-slate-300">
        This permanently deletes your account and everything in it: family profiles, saved worksheets, and all Aethel Bloom
        routines, photos, voice recordings and practice notes. It can't be undone.
      </p>
      <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
        Deleted data leaves our live database at once and can remain in our database provider&apos;s short-term restore history
        until it expires. <Link href="/privacy" className="underline">Privacy Policy</Link>
      </p>
      <label className="block mt-6">
        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Type DELETE to confirm</span>
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2"
        />
      </label>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 dark:bg-red-950 text-red-700 dark:text-red-300 px-4 py-3">{error}</p>}
      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          disabled={typed.trim() !== "DELETE" || busy}
          onClick={remove}
          className="min-h-[44px] px-5 rounded-xl bg-red-600 text-white font-semibold disabled:opacity-50"
        >
          {busy ? "Deleting…" : "Delete my account"}
        </button>
        <Link href="/dashboard" className="min-h-[44px] px-5 rounded-xl border border-slate-300 dark:border-slate-700 font-semibold inline-flex items-center">
          Cancel
        </Link>
      </div>
    </main>
  );
}

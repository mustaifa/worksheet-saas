"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type PickerChild = { id: string; name: string; avatar: string; birthMonth: string | null };

const KEY = "bloom-child";

/** Loads the parent's children and remembers the last chosen one on this device. */
export function useChildren() {
  const [children, setChildren] = useState<PickerChild[] | null>(null);
  const [childId, setChildIdState] = useState<string>("");

  useEffect(() => {
    fetch("/api/bloom/children")
      .then((r) => (r.ok ? r.json() : { children: [] }))
      .then((d) => {
        const list: PickerChild[] = d.children || [];
        setChildren(list);
        let saved = "";
        try {
          saved = localStorage.getItem(KEY) || "";
        } catch {}
        setChildIdState(list.some((c) => c.id === saved) ? saved : list[0]?.id || "");
      })
      .catch(() => setChildren([]));
  }, []);

  const setChildId = (id: string) => {
    setChildIdState(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {}
  };

  return { children, childId, setChildId, child: children?.find((c) => c.id === childId) || null };
}

export default function ChildPicker({
  children,
  childId,
  onChange,
  label,
  emptyText,
  addText,
}: {
  children: PickerChild[] | null;
  childId: string;
  onChange: (id: string) => void;
  label: string;
  emptyText: string;
  addText: string;
}) {
  if (children === null) return <p className="text-slate-500">…</p>;
  if (!children.length)
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4">
        <p className="text-slate-700 dark:text-slate-300">{emptyText}</p>
        <Link href="/dashboard/family" className="inline-block mt-3 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-sm font-semibold">{addText}</Link>
      </div>
    );
  return (
    <div className="flex flex-wrap items-center gap-2" role="radiogroup" aria-label={label}>
      {children.map((c) => (
        <button
          key={c.id}
          role="radio"
          aria-checked={c.id === childId}
          onClick={() => onChange(c.id)}
          className={`px-3 py-1.5 rounded-full border text-sm ${c.id === childId ? "bg-emerald-600 border-emerald-600 text-white" : "border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200"}`}
        >
          <span aria-hidden>{c.avatar}</span> {c.name}
        </button>
      ))}
    </div>
  );
}

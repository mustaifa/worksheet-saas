"use client";
import { useEffect, useState } from "react";
import { BLOOM_LANG_KEY, type BloomLang } from "@/lib/bloom/i18n";
import { isPicture } from "@/lib/bloom/pictures";
import { templatePictureFor } from "@/lib/bloom/templates";

export type BloomStep = {
  id?: string;
  text: string;
  textAr: string;
  photoId: string | null;
  audioId: string | null;
  picture: string | null;
  skipped: boolean;
};

export type BloomChild = { id: string; name: string; avatar: string; language: string };

export type BloomRoutine = {
  id: string;
  title: string;
  titleAr: string;
  childId: string | null;
  templateKey: string | null;
  updatedAt: string;
  steps: BloomStep[];
  child: BloomChild | null;
};

export const mediaUrl = (id: string) => `/api/bloom/media/${encodeURIComponent(id)}`;

export function titleIn(r: Pick<BloomRoutine, "title" | "titleAr">, lang: BloomLang) {
  return lang === "ar" ? r.titleAr || r.title : r.title || r.titleAr;
}

/** The step's picture: saved choice, else the matching starter-template picture. */
export function pictureOf(s: Pick<BloomStep, "picture" | "text" | "textAr">, templateKey: string | null): string | null {
  if (isPicture(s.picture)) return s.picture;
  return templatePictureFor(templateKey, s.text, s.textAr);
}

export function stepIn(s: Pick<BloomStep, "text" | "textAr">, lang: BloomLang) {
  return lang === "ar" ? s.textAr || s.text : s.text || s.textAr;
}

/** Interface language: saved choice, else the browser's language. */
const BLOOM_LANG_EVENT = "bloom-lang-change";

/** Bloom's language choice, kept in sync between the header and the page. */
export function useBloomLang(): [BloomLang, (l: BloomLang) => void] {
  const [lang, setLang] = useState<BloomLang>("en");
  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(BLOOM_LANG_KEY); } catch { /* storage blocked */ }
    if (saved === "en" || saved === "ar") setLang(saved);
    else if (typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("ar")) setLang("ar");
    const onChange = (e: Event) => {
      const l = (e as CustomEvent<BloomLang>).detail;
      if (l === "en" || l === "ar") setLang(l);
    };
    window.addEventListener(BLOOM_LANG_EVENT, onChange);
    return () => window.removeEventListener(BLOOM_LANG_EVENT, onChange);
  }, []);
  const change = (l: BloomLang) => {
    setLang(l);
    try { localStorage.setItem(BLOOM_LANG_KEY, l); } catch { /* storage blocked: lasts this visit */ }
    window.dispatchEvent(new CustomEvent(BLOOM_LANG_EVENT, { detail: l }));
  };
  return [lang, change];
}

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: "no-store", ...init });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  return data as T;
}

/** Resizes a photo to at most 800 px and compresses it (WebP, JPEG fallback) under ~380 KB. */
export async function compressPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not read that photo."));
      el.src = url;
    });
    const scale = Math.min(1, 800 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process that photo.");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const encode = (type: string, q: number) =>
      new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, q));
    for (const q of [0.82, 0.7, 0.55, 0.4]) {
      let blob = await encode("image/webp", q);
      if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", q); // older Safari
      if (blob && blob.size <= 380 * 1024) return blob;
    }
    throw new Error("That photo is too large even after compressing.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function uploadMedia(kind: "photo" | "audio", blob: Blob): Promise<string> {
  const type = (blob.type || (kind === "photo" ? "image/jpeg" : "audio/webm")).split(";")[0];
  const res = await fetch(`/api/bloom/media?kind=${kind}`, { method: "POST", headers: { "Content-Type": type }, body: blob });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Upload failed.");
  return data.media.id as string;
}

/** Picks a recording format the browser supports (Opus/WebM, or MP4 on iPhone). */
export function pickAudioType(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

export const MAX_RECORD_MS = 15_000;

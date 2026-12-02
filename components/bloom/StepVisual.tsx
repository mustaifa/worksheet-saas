"use client";
import { pictureUrl } from "@/lib/bloom/pictures";
import { mediaUrl, pictureOf, type BloomStep } from "./client";

/**
 * What a step shows: the family's own photo first, else a bright picture
 * from the library, else the step number.
 */
export default function StepVisual({
  step, templateKey, number, alt = "", photoClass = "w-full h-full object-cover", pictureClass = "w-3/4 h-3/4 object-contain", numberClass = "text-6xl font-bold text-slate-300 dark:text-slate-600",
}: {
  step: Pick<BloomStep, "photoId" | "picture" | "text" | "textAr">;
  templateKey: string | null;
  number: number;
  alt?: string;
  photoClass?: string;
  pictureClass?: string;
  numberClass?: string;
}) {
  if (step.photoId) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={mediaUrl(step.photoId)} alt={alt} className={photoClass} />;
  }
  const pic = pictureOf(step, templateKey);
  if (pic) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={pictureUrl(pic)} alt={alt} className={pictureClass} draggable={false} />;
  }
  return <span className={numberClass} aria-hidden>{number}</span>;
}

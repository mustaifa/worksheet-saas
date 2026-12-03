import type { Metadata } from "next";
import PracticeMode from "@/components/bloom/PracticeMode";

export const metadata: Metadata = { title: { absolute: "Practise · Aethel Bloom" }, robots: { index: false, follow: false } };

export default function BloomPracticePage({ params }: { params: { id: string } }) {
  return <PracticeMode id={params.id} />;
}

import type { Metadata } from "next";
import PrintView from "@/components/bloom/PrintView";

export const metadata: Metadata = { title: { absolute: "Print routine · Aethel Bloom" }, robots: { index: false, follow: false } };

export default function BloomPrintPage({ params }: { params: { id: string } }) {
  return <PrintView id={params.id} />;
}

import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BloomHome from "@/components/bloom/BloomHome";

export const metadata: Metadata = {
  title: "Aethel Bloom — Picture Routines for Children with Special Needs (English & Arabic)",
  description:
    "Build calm, step-by-step picture routines with your own photos and your own voice. Practise brushing teeth, dressing, bedtime and more at home. English and Arabic. Free, no ads.",
  alternates: { canonical: "/bloom" },
};

export default function BloomPage() {
  return (
    <>
      <Navbar />
      <BloomHome />
      <Footer />
    </>
  );
}

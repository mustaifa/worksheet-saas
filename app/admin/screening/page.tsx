import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Navbar from "@/components/Navbar";
import AdminScreening from "@/components/admin/AdminScreening";

export const dynamic = "force-dynamic";
export const metadata = { title: "Screening governance", robots: { index: false, follow: false } };

export default async function AdminScreeningPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login?callbackUrl=/admin/screening");
  const me = await prisma.user.findUnique({ where: { id: (session.user as { id?: string }).id }, select: { role: true } });

  return (
    <main>
      <Navbar />
      {me?.role !== "admin" ? (
        <div className="max-w-xl mx-auto px-6 py-24 text-center">
          <h1 className="text-xl font-bold">Access denied</h1>
          <p className="text-slate-600 mt-2">This page is for admin accounts only.</p>
        </div>
      ) : (
        <AdminScreening />
      )}
    </main>
  );
}

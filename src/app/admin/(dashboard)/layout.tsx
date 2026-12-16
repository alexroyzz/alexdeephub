import type { ReactNode } from "react";
import { AdminNav } from "@/components/admin/admin-nav";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const user = await requireAdmin("/studio-x7k9/dashboard");

  return (
    <div className="lg:flex">
      <AdminNav user={{ name: user.name, email: user.email }} />
      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-6xl px-5 py-8 lg:px-10 lg:py-12">{children}</main>
      </div>
    </div>
  );
}

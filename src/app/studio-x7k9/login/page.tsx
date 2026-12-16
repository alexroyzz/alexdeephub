import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/app/admin/login/login-form";
import { Lock } from "@/components/icons";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admin login",
  robots: { index: false, follow: false, nocache: true },
};

type SearchParams = Promise<{ next?: string; signedOut?: string }>;

export default async function StudioLoginPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;

  return (
    <div className="flex min-h-dvh flex-col bg-bone">
      <div className="container-page flex h-16 items-center justify-between">
        <Link href="/" className="text-sm font-semibold tracking-[0.26em] uppercase">Alexdeephub</Link>
        <Link href="/" className="text-xs text-smoke underline-offset-4 hover:underline">Back to store</Link>
      </div>
      <div className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="rounded-[1.5rem] border border-line bg-paper p-7 shadow-soft sm:p-8">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-bone text-pine ring-1 ring-line">
              <Lock className="h-[18px] w-[18px]" />
            </span>
            <h1 className="mt-5 text-xl font-semibold">Admin sign in</h1>
            <p className="mt-1.5 text-sm text-smoke">Authorised staff only.</p>
            {params.signedOut ? (
              <p className="mt-5 rounded-xl border border-pine/20 bg-pine-soft px-4 py-3 text-xs text-pine">You have been signed out.</p>
            ) : null}
            <LoginForm next={params.next ?? "/studio-x7k9/dashboard"} />
          </div>
        </div>
      </div>
    </div>
  );
}

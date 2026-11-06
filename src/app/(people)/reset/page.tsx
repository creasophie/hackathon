import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ResetForm } from "@/components/people/auth-forms";

export const metadata: Metadata = { title: "Reset password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  return (
    <>
      <PageHeader eyebrow="Account" title="Choose a new password" />
      <div className="wrap max-w-md py-12">
        {token ? (
          <ResetForm token={token} />
        ) : (
          <p className="text-ivory-dim">
            This link is incomplete. <Link href="/forgot" className="text-signal underline">Request a new reset link</Link>.
          </p>
        )}
      </div>
    </>
  );
}

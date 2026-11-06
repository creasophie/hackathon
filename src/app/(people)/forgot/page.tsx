import type { Metadata } from "next";
import { PageHeader } from "@/components/ui";
import { ForgotForm } from "@/components/people/auth-forms";
import { emailEnabled } from "@/lib/email";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPage() {
  return (
    <>
      <PageHeader eyebrow="Account" title="Forgot your password?" lede="Enter your email and we'll send you a link to choose a new one." />
      <div className="wrap max-w-md py-12">
        {emailEnabled() ? (
          <ForgotForm />
        ) : (
          <p className="text-ivory-dim">Password reset by email isn&apos;t switched on yet. Ask an admin to help you regain access.</p>
        )}
      </div>
    </>
  );
}

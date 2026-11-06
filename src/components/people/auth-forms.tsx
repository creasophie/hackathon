"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Field, FormMessage, Input, SubmitButton } from "@/components/ui/form";
import { initialActionState } from "@/lib/action";
import { forgotPasswordAction, loginAction, registerAction, resendVerificationAction, resetPasswordAction, updateProfileAction } from "@/app/(people)/actions";
import { ProfileFields, type ProfileDefaults } from "./profile-fields";

export function JoinForm({ next }: { next?: string }) {
  const [state, action] = useActionState(registerAction, initialActionState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-8">
      <input type="hidden" name="next" value={next ?? ""} />
      <fieldset className="grid gap-5">
        <legend className="eyebrow mb-4">1 · Your account</legend>
        <Field label="Name" htmlFor="name" error={e.name}>
          <Input id="name" name="name" required autoComplete="name" />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" htmlFor="email" error={e.email}>
            <Input id="email" name="email" type="email" required autoComplete="email" />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 8 characters." error={e.password}>
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
        </div>
      </fieldset>
      <fieldset className="grid gap-5">
        <legend className="eyebrow mb-4">2 · Your profile</legend>
        <ProfileFields errors={e} />
      </fieldset>
      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton size="lg" pendingLabel="Creating your account…">Join the hackathon</SubmitButton>
        <p className="text-sm text-ivory-mute">
          Already in? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-signal underline">Sign in</Link>
        </p>
      </div>
    </form>
  );
}

export function LoginForm({ next, canReset = false }: { next?: string; canReset?: boolean }) {
  const [state, action] = useActionState(loginAction, initialActionState);
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field label="Email" htmlFor="email">
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <Field label="Password" htmlFor="password">
        <Input id="password" name="password" type="password" required autoComplete="current-password" />
      </Field>
      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton pendingLabel="Signing in…">Sign in</SubmitButton>
        <p className="text-sm text-ivory-mute">
          New here? <Link href={next ? `/join?next=${encodeURIComponent(next)}` : "/join"} className="text-signal underline">Join</Link>
          {canReset ? (
            <>
              {" · "}
              <Link href="/forgot" className="text-signal underline">Forgot password?</Link>
            </>
          ) : null}
        </p>
      </div>
    </form>
  );
}

export function ProfileForm({ name, d }: { name: string; d: ProfileDefaults }) {
  const [state, action] = useActionState(updateProfileAction, initialActionState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-6">
      <Field label="Name" htmlFor="name" error={e.name}>
        <Input id="name" name="name" required defaultValue={name} />
      </Field>
      <ProfileFields d={d} errors={e} />
      <FormMessage state={state} />
      <div>
        <SubmitButton>Save profile</SubmitButton>
      </div>
    </form>
  );
}

export function ForgotForm() {
  const [state, action] = useActionState(forgotPasswordAction, initialActionState);
  if (state.ok) return <FormMessage state={state} />;
  return (
    <form action={action} className="grid gap-5">
      <Field label="Email" htmlFor="email" error={state.fieldErrors?.email}>
        <Input id="email" name="email" type="email" required autoComplete="email" />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Sending…">Send reset link</SubmitButton>
      </div>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useActionState(resetPasswordAction, initialActionState);
  return (
    <form action={action} className="grid gap-5">
      <input type="hidden" name="token" value={token} />
      <Field label="New password" htmlFor="password" hint="At least 8 characters." error={state.fieldErrors?.password}>
        <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
      </Field>
      <FormMessage state={state} />
      <div>
        <SubmitButton pendingLabel="Saving…">Set new password</SubmitButton>
      </div>
    </form>
  );
}

export function ResendVerification() {
  const [state, action] = useActionState(resendVerificationAction, initialActionState);
  return (
    <form action={action} className="flex flex-wrap items-center gap-3">
      <SubmitButton size="sm" variant="secondary" pendingLabel="Sending…">Resend confirmation email</SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}

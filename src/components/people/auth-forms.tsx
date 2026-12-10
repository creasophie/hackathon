"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ChipGroup, Field, FormMessage, Input, SubmitButton, Textarea } from "@/components/ui/form";
import { PARTICIPATION_ROLES, ROLE_INFO } from "@/lib/taxonomy";
import { initialActionState } from "@/lib/action";
import { createInvitationAction, forgotPasswordAction, loginAction, registerAction, resendVerificationAction, resetPasswordAction, updateProfileAction } from "@/app/(people)/actions";
import { ProfileFields, type ProfileDefaults } from "./profile-fields";

export type InviteDefaults = { token: string; name?: string | null; email?: string | null; roles?: string[] };

export function JoinForm({ next, invite }: { next?: string; invite?: InviteDefaults }) {
  const [state, action] = useActionState(registerAction, initialActionState);
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="grid gap-8">
      <input type="hidden" name="next" value={next ?? ""} />
      <input type="hidden" name="invite" value={invite?.token ?? ""} />
      <fieldset className="grid gap-5">
        <legend className="eyebrow mb-4">1 · You</legend>
        <Field label="Name" htmlFor="name" error={e.name}>
          <Input id="name" name="name" required autoComplete="name" defaultValue={invite?.name ?? ""} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" htmlFor="email" error={e.email} hint={invite?.email ? "The address this invitation was sent to." : undefined}>
            <Input id="email" name="email" type="email" required autoComplete="email" defaultValue={invite?.email ?? ""} readOnly={!!invite?.email} />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 8 characters." error={e.password}>
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
        </div>
      </fieldset>
      <fieldset className="grid gap-5">
        <legend className="eyebrow mb-4">2 · How you take part</legend>
        <ProfileFields errors={e} d={{ participationRoles: invite?.roles ?? [] }} />
      </fieldset>
      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton size="lg" pendingLabel="Creating your account…">Join</SubmitButton>
        <p className="text-sm text-ivory-mute">
          Already in? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-signal underline">Sign in</Link>
        </p>
      </div>
    </form>
  );
}

/**
 * Stewards can pre-select roles and make multi-use links; members create personal, single-use links
 * and see how many they have `left`. The form stays mounted when the last one is used, so its link still shows.
 */
export function InviteForm({ steward = false, left = null, quota = 0 }: { steward?: boolean; left?: number | null; quota?: number }) {
  const [state, action] = useActionState(createInvitationAction, initialActionState as Awaited<ReturnType<typeof createInvitationAction>>);
  const e = state.fieldErrors ?? {};
  const [copied, setCopied] = useState(false);
  return (
    <div className="grid gap-6">
      {left === 0 ? (
        <div className="grid gap-1">
          <p className="font-medium">You have used your invitations</p>
          <p className="text-sm text-ivory-dim">Thank you for bringing people in. Know more people who should be here? Ask one of the stewards.</p>
        </div>
      ) : (
        <form action={action} className="grid gap-5" onSubmit={() => setCopied(false)}>
          {left !== null ? <p className="text-sm text-ivory-mute">{left} of {quota} invitations left · each link is personal and works once.</p> : null}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Name (optional)" htmlFor="inv-name">
              <Input id="inv-name" name="name" maxLength={120} />
            </Field>
            <Field label="Email (optional)" htmlFor="inv-email" hint="With an email, only that person can use the link." error={e.email}>
              <Input id="inv-email" name="email" type="email" />
            </Field>
          </div>
          {steward ? (
            <Field label="Suggested roles (optional)" hint="Pre-selected on their join form; they can change them.">
              <ChipGroup name="participationRoles" options={PARTICIPATION_ROLES} labels={ROLE_INFO} />
            </Field>
          ) : null}
          <Field label="Personal note (optional)" htmlFor="inv-note">
            <Textarea id="inv-note" name="note" rows={2} maxLength={500} placeholder="Why you'd love them to be part of this" />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            {steward ? (
              <Field label="How many people can use this link?" htmlFor="inv-uses" error={e.maxUses} hint="1 for a personal link; more for a small circle.">
                <Input id="inv-uses" name="maxUses" type="number" min={1} max={100} defaultValue={1} />
              </Field>
            ) : null}
            <Field label="Valid for (days)" htmlFor="inv-days">
              <Input id="inv-days" name="days" type="number" min={1} max={365} defaultValue={30} />
            </Field>
          </div>
          <FormMessage state={state} />
          <div>
            <SubmitButton pendingLabel="Creating…">Create invitation</SubmitButton>
          </div>
        </form>
      )}
      {state.ok && state.link ? (
        <div className="grid gap-2 rounded-[var(--radius)] bg-lime/10 p-4 ring-1 ring-inset ring-lime/30">
          <p className="text-sm font-medium">Invitation link</p>
          <div className="flex flex-wrap items-center gap-2">
            <input readOnly value={state.link} aria-label="Invitation link" className="min-w-0 flex-1 rounded-[var(--radius-sm)] bg-ink px-3 py-2 font-mono text-xs ring-1 ring-inset ring-line" onFocus={(ev) => ev.currentTarget.select()} />
            <button
              type="button"
              className="rounded-full bg-signal px-4 py-2 text-sm font-medium text-ink"
              onClick={() => navigator.clipboard?.writeText(state.link!).then(() => setCopied(true))}
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <p className="text-xs text-ivory-mute">Shown only once. Lost it? Revoke it below and create a new one.</p>
        </div>
      ) : null}
    </div>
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
          New here? Joining is by invitation, <Link href="/join" className="text-signal underline">how it works</Link>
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

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { ChipGroup, Field, FormMessage, Input, SubmitButton, Textarea } from "@/components/ui/form";
import { DISCIPLINES, DISCIPLINE_COLOR, PARTICIPATION_ROLES, ROLE_INFO } from "@/lib/taxonomy";
import { buttonClass } from "@/components/ui/button";
import { PrivacyChoices, PrivacyFull, PrivacyNotice, PrivacyShort } from "./privacy-bits";
import { initialActionState } from "@/lib/action";
import { createInvitationAction, forgotPasswordAction, loginAction, registerAction, requestJoinAction, resendVerificationAction, resetPasswordAction, updateProfileAction } from "@/app/(people)/actions";
import { ProfileFields, type ProfileDefaults } from "./profile-fields";

export type InviteDefaults = {
  token: string;
  name?: string | null;
  email?: string | null;
  roles?: string[];
  /** What the person already told us when they asked to join. */
  request?: { about?: string | null; disciplines?: string[]; extra?: string | null; showName?: boolean; creditIdeas?: boolean } | null;
};

const DISCIPLINE_DOTS = Object.fromEntries(DISCIPLINES.map((d) => [d, DISCIPLINE_COLOR[d].light]));

export function JoinForm({ next, invite }: { next?: string; invite?: InviteDefaults }) {
  const [state, action] = useActionState(registerAction, initialActionState);
  const e = state.fieldErrors ?? {};
  const r = invite?.request;
  return (
    <form id="join-form" action={action} className="grid scroll-mt-24 gap-10">
      <input type="hidden" name="next" value={next ?? ""} />
      <input type="hidden" name="invite" value={invite?.token ?? ""} />
      <input type="hidden" name="isPublic" value="on" />
      <div className="grid gap-10 lg:grid-cols-[minmax(0,44rem)_minmax(0,36rem)] lg:items-start lg:justify-between lg:gap-12">
      <div className="order-first lg:hidden"><PrivacyShort readMoreHref="#privacy-full" /></div>
      <div className="hidden gap-4 lg:order-last lg:grid"><PrivacyFull /><PrivacyShort /></div>
      <div className="grid gap-10">
      <fieldset className="grid gap-5">
        <legend className="display mb-4 text-[clamp(1.2rem,1.9vw,1.9rem)]">1. Who are you?</legend>
        <Field label="Name" htmlFor="name" error={e.name}>
          <Input id="name" name="name" required autoComplete="name" defaultValue={invite?.name ?? ""} />
        </Field>
        <Field label="Are you taking part in the hackathon on Friday 22 January?" error={e.attending}>
          <div className="flex flex-wrap gap-3" role="radiogroup">
            {[["yes", "Yes, I'm coming"], ["no", "No, not this time"], ["maybe", "Maybe, I will decide by 15 January"]].map(([v, l]) => (
              <label key={v} className="flex cursor-pointer items-center gap-3 rounded-full border border-[var(--line,#0e123033)] px-5 py-3 text-sm has-[:checked]:border-[var(--signal)] has-[:checked]:text-[var(--signal)]">
                <input type="radio" name="attending" value={v} required className="size-4 accent-[var(--signal)]" />
                {l}
              </label>
            ))}
          </div>
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Email" htmlFor="email" error={e.email} hint={invite?.email ? "The address this invitation was sent to." : undefined}>
            <Input id="email" name="email" type="email" required autoComplete="email" defaultValue={invite?.email ?? ""} readOnly={!!invite?.email} />
          </Field>
          <Field label="Password" htmlFor="password" hint="At least 8 characters." error={e.password}>
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
        </div>
        <Field label="A few lines about you" htmlFor="bio" hint="Your name is only shown if you choose so below. We use your email to reach you.">
          <Textarea id="bio" name="bio" rows={3} maxLength={1200} defaultValue={r?.about ?? ""} placeholder="Your work, your background, what drives you" />
        </Field>
      </fieldset>
      <fieldset className="grid gap-5">
        <legend className="display mb-8 text-[clamp(1.2rem,1.9vw,1.9rem)]">2. What expertise do you bring?</legend>
        <ProfileFields mapToggle={false} errors={e} d={{ participationRoles: invite?.roles ?? [], disciplines: r?.disciplines }} />
      </fieldset>
      <fieldset className="grid gap-5">
        <legend className="display mb-4 text-[clamp(1.2rem,1.9vw,1.9rem)]">3. Anything else you want to share?</legend>
        <Field label="An idea, a theme, a worry, a question" htmlFor="motivation" hint="We may edit and combine ideas. Your name is not attached to them.">
          <Textarea id="motivation" name="motivation" rows={4} maxLength={1500} defaultValue={r?.extra ?? ""} />
        </Field>
      </fieldset>
      <PrivacyChoices d={{ showName: r?.showName, creditIdeas: r?.creditIdeas }} errors={e} />
      <FormMessage state={state} />
      <div className="flex flex-wrap items-center gap-4">
        <SubmitButton size="lg" pendingLabel="Creating your account…">Join</SubmitButton>
        <p className="text-sm text-ivory-mute">
          Already in? <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="text-signal underline">Sign in</Link>
        </p>
      </div>
      </div>
      </div>
      <div className="lg:hidden"><PrivacyFull id="privacy-full" backToForm /></div>
    </form>
  );
}

/** For people who are not invited yet: tell us who you are, a steward reads it, approval sends the invitation. */
export function RequestForm() {
  const [state, action] = useActionState(requestJoinAction, initialActionState);
  const e = state.fieldErrors ?? {};
  if (state.ok) {
    return (
      <div role="status" className="border-2 border-ivory p-6">
        <p className="display text-[clamp(1.6rem,3vw,2.6rem)]">Request received</p>
        <p className="mt-3 max-w-[34em] text-lg">{state.message}</p>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-10">
      <PrivacyNotice />
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <fieldset className="grid gap-5">
        <legend className="display mb-4 text-[clamp(1.2rem,1.9vw,1.9rem)]">1. Who are you?</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" htmlFor="rq-name" error={e.name}>
            <Input id="rq-name" name="name" required autoComplete="name" />
          </Field>
          <Field label="Email" htmlFor="rq-email" error={e.email} hint="We use your email to reach you.">
            <Input id="rq-email" name="email" type="email" required autoComplete="email" />
          </Field>
        </div>
        <Field label="A few lines about you" htmlFor="rq-about" hint="Your name is only shown if you choose so below.">
          <Textarea id="rq-about" name="about" rows={3} maxLength={1200} placeholder="Your work, your background, what drives you" />
        </Field>
      </fieldset>
      <fieldset className="grid gap-5">
        <legend className="display mb-4 text-[clamp(1.2rem,1.9vw,1.9rem)]">2. What expertise do you bring?</legend>
        <Field label="" error={e.disciplines} hint="Choose one or more. Shown on the platform.">
          <ChipGroup name="disciplines" options={DISCIPLINES} colors={DISCIPLINE_DOTS} />
        </Field>
      </fieldset>
      <fieldset className="grid gap-5">
        <legend className="display mb-4 text-[clamp(1.2rem,1.9vw,1.9rem)]">3. Anything else you want to share?</legend>
        <Field label="An idea, a theme, a worry, a question" htmlFor="rq-extra" hint="We may edit and combine ideas. Your name is not attached to them.">
          <Textarea id="rq-extra" name="extra" rows={4} maxLength={1500} />
        </Field>
      </fieldset>
      <PrivacyChoices errors={e} />
      <FormMessage state={state} />
      <div>
        <SubmitButton size="lg" pendingLabel="Sending…">Send request</SubmitButton>
      </div>
    </form>
  );
}

/** "I was invited": the link in the invitation email is the key; paste it here if the email did not open it. */
export function InvitedStart() {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [err, setErr] = useState("");
  return (
    <form
      className="grid max-w-2xl gap-5"
      onSubmit={(ev) => {
        ev.preventDefault();
        const m = value.match(/invite=([A-Za-z0-9_-]{20,100})/) ?? value.trim().match(/^([A-Za-z0-9_-]{20,100})$/);
        if (!m) return setErr("That does not look like an invitation link. Paste the whole link from your email.");
        router.push(`/join?invite=${m[1]}`);
      }}
    >
      <p className="text-lg">Open the link in your invitation email and you land on your form with your address filled in. Opened it another way? Paste the link here.</p>
      <Field label="Your invitation link" htmlFor="inv-link" error={err}>
        <Input id="inv-link" value={value} onChange={(ev) => setValue(ev.target.value)} placeholder="https://…/join?invite=…" />
      </Field>
      <div>
        <button type="submit" className={buttonClass("primary", "lg")}>Continue</button>
      </div>
      <p className="text-sm text-ivory-mute">No email with a link? Ask to join instead, and a steward will come back to you.</p>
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
          <p className="text-sm text-ivory-dim">Create a link and send it to the person yourself. They fill in the join form themselves.</p>
          <div>
            <SubmitButton pendingLabel="Creating…">Create invitation link</SubmitButton>
          </div>
          <FormMessage state={state} />
          {state.ok && state.link ? (
            <div className="grid gap-2 rounded-[var(--radius)] bg-lime/10 p-4 ring-1 ring-inset ring-lime/30">
              <p className="text-sm font-medium">Your invitation link</p>
              <div className="flex flex-wrap items-center gap-2">
                <input readOnly autoFocus value={state.link} aria-label="Invitation link" className="min-w-0 flex-1 rounded-[var(--radius-sm)] bg-ink px-3 py-2 font-mono text-xs ring-1 ring-inset ring-line" onFocus={(ev) => ev.currentTarget.select()} />
                <button
                  type="button"
                  className="rounded-full bg-signal px-4 py-2 text-sm font-medium text-ink"
                  onClick={() => navigator.clipboard?.writeText(state.link!).then(() => setCopied(true))}
                >
                  {copied ? "Copied" : "Copy link"}
                </button>
              </div>
              <p className="text-xs text-ivory-mute">Shown only once: copy it now. Lost it? Revoke it below and create a new one.</p>
            </div>
          ) : null}
          <details className="grid gap-5">
            <summary className="cursor-pointer text-sm text-ivory-dim underline">More options (name, email, note{steward ? ", roles, uses" : ""}, validity)</summary>
            <div className="mt-5 grid gap-5">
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
            </div>
          </details>
        </form>
      )}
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
      <PrivacyChoices withConsent={false} d={{ showName: d.showName, creditIdeas: d.creditIdeas }} errors={e} />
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

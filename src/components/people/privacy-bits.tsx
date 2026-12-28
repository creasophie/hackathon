import Link from "next/link";
import { Field } from "@/components/ui/form";
import { PRIVACY_SECTIONS, PRIVACY_SHORT, privacyFacts } from "@/content/privacy";

/** What we do with your information, shown before anything is typed. */
const SHORT_TEXT = "Your expertise is shared, your name only if you choose, your ideas serve the hackathon, nothing is sold, and everything we make is open source.";

/** The long version, every section. On phones it sits at the bottom of the join form. */
export function PrivacyFull({ id, backToForm = false }: { id?: string; backToForm?: boolean }) {
  const sections = [
    ...PRIVACY_SECTIONS,
    { title: "How long we keep it", body: privacyFacts.retention },
    { title: "Who is responsible", body: `${privacyFacts.organisation}. Contact: ${privacyFacts.contact}.` },
  ];
  return (
    <div id={id} className="scroll-mt-24 border-2 border-ivory px-6 py-5">
      <h2 className="display mb-5 text-[clamp(1rem,1.45vw,1.45rem)] lg:whitespace-nowrap">What we do with your information</h2>
      <div className="grid gap-4">
        {sections.map((x) => (
          <section key={x.title}>
            <h3 className="mono-label mb-1">{x.title}</h3>
            <p className="leading-snug">{x.body}</p>
          </section>
        ))}
      </div>
      {backToForm ? (
        <p className="mono-label mt-5">
          <a href="#join-form" className="underline hover:text-signal">Back to the form</a>
        </p>
      ) : null}
    </div>
  );
}

/** The dark blue short version. With a "Read more" link on phones that jumps to the full text. */
export function PrivacyShort({ readMoreHref }: { readMoreHref?: string }) {
  return (
    <div className={`border-2 px-6 py-5 ${readMoreHref ? "border-ivory" : "border-[#0e1230] bg-[#0e1230] text-[#fff8e7]"}`}>
      {readMoreHref ? <p className="mono-label mb-2">Privacy</p> : null}
      <h2 className="display mb-3 text-[clamp(1rem,1.45vw,1.45rem)]">The short version</h2>
      <p className="leading-snug">{SHORT_TEXT}</p>
      {readMoreHref ? (
        <p className="mono-label mt-4">
          <a href={readMoreHref} className="underline">Read more</a>
        </p>
      ) : null}
    </div>
  );
}

export function PrivacyNotice() {
  return (
    <div className="border-2 border-ivory px-5 py-4">
      <p className="mono-label mb-3">What we do with your information</p>
      <ul className="grid list-disc gap-2 pl-5">
        {PRIVACY_SHORT.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
      <p className="mono-label mt-4">
        <Link href="/privacy" target="_blank" className="underline hover:text-signal">
          Read more
        </Link>
      </p>
    </div>
  );
}

type Defaults = { showName?: boolean; creditIdeas?: boolean };

/** How to appear, credit, and the consent that makes the privacy notice binding. */
export function PrivacyChoices({ d = {}, errors = {}, withConsent = true }: { d?: Defaults; errors?: Record<string, string>; withConsent?: boolean }) {
  const showName = d.showName ?? true;
  const opt = "flex cursor-pointer items-start gap-3 border-2 border-ivory px-4 py-3 has-[:checked]:bg-ivory has-[:checked]:text-ink";
  return (
    <div className="grid gap-6">
      <fieldset className="grid gap-3">
        <legend className="mono-label mb-2">How do you want to appear?</legend>
        <label className={opt}>
          <input type="radio" name="display" value="name" defaultChecked={showName} className="mt-1.5 accent-[var(--signal)]" />
          <span>
            <b className="block font-medium">With my name and expertise</b>
            <span className="block text-sm opacity-75">Others on the platform see who you are and which fields you bring.</span>
          </span>
        </label>
        <label className={opt}>
          <input type="radio" name="display" value="expertise" defaultChecked={!showName} className="mt-1.5 accent-[var(--signal)]" />
          <span>
            <b className="block font-medium">With my expertise only</b>
            <span className="block text-sm opacity-75">Your fields and ideas are visible. Your name stays private.</span>
          </span>
        </label>
        <p className="max-w-[34em] text-sm opacity-75">
          Some peace brokers cannot be publicly part of certain movements, yet hold important themes and ideas. Their expertise still counts. We know your name, the platform does not show it.
        </p>
      </fieldset>
      <label className="flex items-start gap-3">
        <input type="checkbox" name="creditIdeas" defaultChecked={d.creditIdeas ?? false} className="mt-1.5 size-4 accent-[var(--signal)]" />
        <span>Credit me by name if my ideas are used.</span>
      </label>
      {withConsent ? (
        <Field label="" error={errors.consent} className="gap-2">
          <label className="flex items-start gap-3">
            <input type="checkbox" name="consent" required className="mt-1.5 size-4 accent-[var(--signal)]" />
            <span>I understand how my information is used.</span>
          </label>
          <p className="text-sm opacity-75">You can withdraw or ask us to delete your information at any time: {privacyFacts.contact}.</p>
        </Field>
      ) : null}
    </div>
  );
}

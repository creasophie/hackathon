"use client";

import { ChipGroup, Field, Input, Textarea } from "@/components/ui/form";
import { DISCIPLINE_COLOR, DISCIPLINES, PARTICIPATION_ROLES, ROLE_INFO } from "@/lib/taxonomy";

export type ProfileDefaults = {
  organisation?: string | null;
  participationRoles?: string[];
  /** Already normalised to the current discipline list. */
  disciplines?: string[];
  offer?: string | null;
  isPublic?: boolean;
  showName?: boolean;
  creditIdeas?: boolean;
};

const DISCIPLINE_DOTS = Object.fromEntries(DISCIPLINES.map((d) => [d, DISCIPLINE_COLOR[d].light]));

/**
 * The whole profile: deliberately short. Name and organisation, how you take part,
 * where your expertise lives, and (optionally) what you can bring.
 */
export function ProfileFields({ d = {}, errors = {}, mapToggle = true }: { d?: ProfileDefaults; errors?: Record<string, string>; mapToggle?: boolean }) {
  return (
    <div className="grid gap-6">
      <Field label="Your field" hint="Where your knowledge or experience lives. Pick one or more.">
        <ChipGroup name="disciplines" options={DISCIPLINES} colors={DISCIPLINE_DOTS} defaultValue={d.disciplines ?? []} />
      </Field>
      <Field label="How do you want to take part?" hint="Pick one or more." error={errors.participationRoles}>
        <ChipGroup name="participationRoles" options={PARTICIPATION_ROLES} labels={ROLE_INFO} defaultValue={d.participationRoles ?? []} />
      </Field>
      <Field label="Organisation (optional)" htmlFor="organisation">
        <Input id="organisation" name="organisation" maxLength={120} defaultValue={d.organisation ?? ""} autoComplete="organization" />
      </Field>
      <Field label="What can you contribute? (optional)" htmlFor="offer" hint="Knowledge, a real problem, time, a network, a space… a sentence is enough.">
        <Textarea id="offer" name="offer" rows={3} maxLength={600} defaultValue={d.offer ?? ""} />
      </Field>
      {mapToggle ? (
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="isPublic" defaultChecked={d.isPublic ?? true} className="size-4 accent-[var(--signal)]" />
          Show me on the community map
        </label>
      ) : null}
    </div>
  );
}

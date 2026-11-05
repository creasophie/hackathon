"use client";

import { ChipGroup, Field, Input, Textarea } from "@/components/ui/form";
import { DISCIPLINES, PARTICIPATION_ROLES } from "@/db/schema/people";

export type ProfileDefaults = {
  headline?: string | null;
  bio?: string | null;
  location?: string | null;
  organisation?: string | null;
  participationRoles?: string[];
  disciplines?: string[];
  skills?: string[];
  interests?: string[];
  offer?: string | null;
  motivation?: string | null;
  availability?: string | null;
  lookingForTeam?: boolean;
  isPublic?: boolean;
};

export function ProfileFields({ d = {}, errors = {} }: { d?: ProfileDefaults; errors?: Record<string, string> }) {
  return (
    <div className="grid gap-6">
      <Field label="How do you want to take part?" hint="Pick all that apply." error={errors.participationRoles}>
        <ChipGroup name="participationRoles" options={PARTICIPATION_ROLES} defaultValue={d.participationRoles ?? []} />
      </Field>
      <Field label="Disciplines" hint="Where your expertise lives.">
        <ChipGroup name="disciplines" options={DISCIPLINES} defaultValue={d.disciplines ?? []} />
      </Field>
      <Field label="Headline" htmlFor="headline" hint="One line: who you are in this context.">
        <Input id="headline" name="headline" maxLength={160} defaultValue={d.headline ?? ""} placeholder="Mediator turned data scientist" />
      </Field>
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Skills" htmlFor="skills" hint="Comma separated.">
          <Input id="skills" name="skills" defaultValue={(d.skills ?? []).join(", ")} placeholder="Python, facilitation, video editing" />
        </Field>
        <Field label="Interests" htmlFor="interests" hint="Comma separated.">
          <Input id="interests" name="interests" defaultValue={(d.interests ?? []).join(", ")} placeholder="Conflict early-warning, civic tech" />
        </Field>
        <Field label="Location" htmlFor="location">
          <Input id="location" name="location" defaultValue={d.location ?? ""} placeholder="Rotterdam" />
        </Field>
        <Field label="Organisation" htmlFor="organisation">
          <Input id="organisation" name="organisation" defaultValue={d.organisation ?? ""} />
        </Field>
      </div>
      <Field label="What can you contribute?" htmlFor="offer" hint="Time, expertise, network, space, money, equipment…">
        <Textarea id="offer" name="offer" rows={3} defaultValue={d.offer ?? ""} />
      </Field>
      <Field label="Why do you want to be part of this?" htmlFor="motivation">
        <Textarea id="motivation" name="motivation" rows={3} defaultValue={d.motivation ?? ""} />
      </Field>
      <Field label="Short bio" htmlFor="bio">
        <Textarea id="bio" name="bio" rows={3} defaultValue={d.bio ?? ""} />
      </Field>
      <Field label="Availability" htmlFor="availability" hint="e.g. evenings, 4h/week until January, the full hackathon weekend">
        <Input id="availability" name="availability" defaultValue={d.availability ?? ""} />
      </Field>
      <div className="grid gap-3">
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="lookingForTeam" defaultChecked={d.lookingForTeam ?? false} className="size-4 accent-[var(--signal)]" />
          I&apos;m looking for a team
        </label>
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="isPublic" defaultChecked={d.isPublic ?? true} className="size-4 accent-[var(--signal)]" />
          Show my profile in the public directory
        </label>
      </div>
    </div>
  );
}

-- 0001 · From hackathon platform to collaborative peace-building platform (December 2026)
--
-- Additive only: new tables and nullable columns, one NOT NULL relaxed (themes.tagline).
-- No existing column, row or constraint is dropped or rewritten. Safe to run once, in one transaction.
--
-- Apply (after a backup / Neon branch):  psql "$DATABASE_URL_UNPOOLED" -v ON_ERROR_STOP=1 -f migrations/0001_collaborative_platform.sql
-- Verify afterwards: `npx drizzle-kit push --verbose` must report no changes other than the known
-- drizzle-kit false positive that drops and re-creates the composite primary keys of upvotes/poll_votes
-- (do NOT accept that one on production).

BEGIN;

-- People: invitation-based access -----------------------------------------------------------
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"token_hash" text NOT NULL,
	"email" text,
	"name" text,
	"roles" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"note" text,
	"max_uses" integer DEFAULT 1 NOT NULL,
	"uses" integer DEFAULT 0 NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"revoked_at" timestamp with time zone,
	"invited_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_id_users_id_fk" FOREIGN KEY ("invited_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
CREATE UNIQUE INDEX "invitations_token_idx" ON "invitations" USING btree ("token_hash");
ALTER TABLE "users" ADD COLUMN "invited_by_id" uuid;
ALTER TABLE "users" ADD COLUMN "invitation_id" uuid;

-- Themes: community submissions, curation, subthemes, experts ---------------------------------
ALTER TABLE "themes" ALTER COLUMN "tagline" DROP NOT NULL;
ALTER TABLE "themes" ADD COLUMN "parent_id" uuid;
ALTER TABLE "themes" ADD COLUMN "discipline" text;
ALTER TABLE "themes" ADD COLUMN "expertise" text;
ALTER TABLE "themes" ADD COLUMN "curator_note" text;
ALTER TABLE "themes" ADD CONSTRAINT "themes_parent_id_themes_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."themes"("id") ON DELETE set null ON UPDATE no action;

ALTER TABLE "speakers" ADD COLUMN "talk_title" text;
ALTER TABLE "speakers" ADD COLUMN "context" text;

CREATE TABLE "theme_speakers" (
	"theme_id" uuid NOT NULL,
	"speaker_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "theme_speakers_theme_id_speaker_id_pk" PRIMARY KEY("theme_id","speaker_id")
);
ALTER TABLE "theme_speakers" ADD CONSTRAINT "theme_speakers_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "theme_speakers" ADD CONSTRAINT "theme_speakers_speaker_id_speakers_id_fk" FOREIGN KEY ("speaker_id") REFERENCES "public"."speakers"("id") ON DELETE cascade ON UPDATE no action;

-- Programme: the Collect → Experiment → Realize method -----------------------------------------
ALTER TABLE "programme_sessions" ADD COLUMN "stage" text;
ALTER TABLE "programme_sessions" ADD COLUMN "theme_id" uuid;
ALTER TABLE "programme_sessions" ADD CONSTRAINT "programme_sessions_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "groups" ADD COLUMN "theme_id" uuid;

-- Results: a growing archive of every kind of output ---------------------------------------
ALTER TABLE "projects" ADD COLUMN "kind" text DEFAULT 'project' NOT NULL;
ALTER TABLE "projects" ADD COLUMN "theme_id" uuid;
ALTER TABLE "projects" ADD COLUMN "conversation_id" uuid;

-- Lab: conversations, AI summaries and possible directions -----------------------------------
CREATE TABLE "conversations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"group_id" uuid,
	"theme_id" uuid,
	"stage" text DEFAULT 'experiment' NOT NULL,
	"objectives" text,
	"transcript" text DEFAULT '' NOT NULL,
	"transcript_source" text,
	"audio_url" text,
	"summary" text,
	"insights" jsonb,
	"summary_source" text,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."groups"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."themes"("id") ON DELETE set null ON UPDATE no action;
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;

CREATE TABLE "directions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"conversation_id" uuid NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"rationale" text,
	"source" text DEFAULT 'human' NOT NULL,
	"model" text,
	"status" text DEFAULT 'suggested' NOT NULL,
	"project_id" uuid,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE "directions" ADD CONSTRAINT "directions_conversation_id_conversations_id_fk" FOREIGN KEY ("conversation_id") REFERENCES "public"."conversations"("id") ON DELETE cascade ON UPDATE no action;
ALTER TABLE "directions" ADD CONSTRAINT "directions_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;

-- Editable explanatory copy (funding approach, …) ------------------------------------------
CREATE TABLE "site_content" (
	"key" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"updated_by_id" uuid,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
ALTER TABLE "site_content" ADD CONSTRAINT "site_content_updated_by_id_users_id_fk" FOREIGN KEY ("updated_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;

COMMIT;

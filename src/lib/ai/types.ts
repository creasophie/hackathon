import { z } from "zod";
import type { MethodStage } from "@/lib/taxonomy";

/** Everything the assistant may know about a conversation. Built on the server; never includes private profile data. */
export type LabContext = {
  title: string;
  stage: MethodStage;
  objectives: string | null;
  transcript: string;
  theme: { title: string; description: string; subthemes: string[] } | null;
  experts: { name: string; expertise: string; context: string | null }[];
  /** Directions already on the table, so new ones add something different. */
  existingDirections: string[];
};

/** The structured answer we ask any model for: summary, insights, and several possible directions. */
export const LabReplySchema = z.object({
  summary: z.string().min(1),
  insights: z.array(z.string()),
  challenges: z.array(z.string()),
  opportunities: z.array(z.string()),
  questions: z.array(z.string()),
  directions: z
    .array(z.object({ title: z.string().min(1), summary: z.string().min(1), rationale: z.string() }))
    .min(1),
});
export type LabReply = z.infer<typeof LabReplySchema>;

/** JSON Schema of LabReply for providers that support structured outputs. */
export const LAB_REPLY_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "insights", "challenges", "opportunities", "questions", "directions"],
  properties: {
    summary: { type: "string" },
    insights: { type: "array", items: { type: "string" } },
    challenges: { type: "array", items: { type: "string" } },
    opportunities: { type: "array", items: { type: "string" } },
    questions: { type: "array", items: { type: "string" } },
    directions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "summary", "rationale"],
        properties: { title: { type: "string" }, summary: { type: "string" }, rationale: { type: "string" } },
      },
    },
  },
} as const;

/** A model that turns a conversation into a summary and directions. Swap implementations without touching the Lab. */
export interface LabAssistant {
  /** Shown to participants next to everything it produced, e.g. "claude-opus-5-5". */
  readonly model: string;
  analyse(ctx: LabContext): Promise<LabReply>;
}

/**
 * Turns recorded audio into text. No engine is connected yet: groups paste or upload
 * a transcript. A Whisper-style service (or a Vercel Blob + worker) plugs in here later.
 */
export interface Transcriber {
  readonly name: string;
  transcribe(audio: { url: string; mimeType: string }): Promise<string>;
}

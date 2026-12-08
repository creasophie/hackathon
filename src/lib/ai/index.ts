import "server-only";
import { AnthropicLabAssistant } from "./anthropic";
import { LabReplySchema, type LabAssistant, type LabReply } from "./types";

export { manualPrompt } from "./prompt";
export type { LabContext, LabReply } from "./types";

/**
 * The configured assistant, or null when none is (the Lab then offers the copy-paste flow).
 * LAB_AI_PROVIDER selects an implementation; "anthropic" is the only one so far.
 */
export function getLabAssistant(): LabAssistant | null {
  const provider = process.env.LAB_AI_PROVIDER ?? (process.env.ANTHROPIC_API_KEY ? "anthropic" : "none");
  if (provider === "anthropic") return new AnthropicLabAssistant();
  return null;
}

/** Parse an answer pasted from any AI chat: tolerant of code fences and text around the JSON. */
export function parsePastedReply(raw: string): LabReply | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed = LabReplySchema.safeParse(JSON.parse(raw.slice(start, end + 1)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

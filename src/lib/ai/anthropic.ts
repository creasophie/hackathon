import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { LAB_SYSTEM, labUserMessage } from "./prompt";
import { LAB_REPLY_JSON_SCHEMA, LabReplySchema, type LabAssistant, type LabContext } from "./types";

/** Claude as the Lab assistant. Configure with ANTHROPIC_API_KEY (and optionally LAB_AI_MODEL). */
export class AnthropicLabAssistant implements LabAssistant {
  readonly model: string;
  private client: Anthropic;

  constructor(model = process.env.LAB_AI_MODEL || "claude-opus-5-5") {
    this.model = model;
    this.client = new Anthropic();
  }

  async analyse(ctx: LabContext) {
    // Streaming keeps long transcripts clear of HTTP timeouts. A declined request is
    // re-run server-side on Anthropic's recommended fallback model.
    const stream = this.client.beta.messages.stream({
      model: this.model,
      max_tokens: 16000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema: LAB_REPLY_JSON_SCHEMA } },
      system: [{ type: "text", text: LAB_SYSTEM, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: labUserMessage(ctx) }],
    });
    const message = await stream.finalMessage();
    if (message.stop_reason === "refusal") throw new Error("The AI declined to analyse this conversation. You can still write the summary and directions yourselves.");
    if (message.stop_reason === "max_tokens") throw new Error("The AI's answer was cut off. Try again, or shorten the transcript.");
    const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    return LabReplySchema.parse(JSON.parse(text));
  }
}

import { createServerFn } from "@tanstack/react-start";
import { generateEmbeddings, GatewayError } from "@lovable.dev/ai-gateway";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { accessibleSearchMessages, discussionInput, discussionSearchSchema, rankDiscussions, type DiscussionMatch } from "./discussionSearch";

// Signed-in portal users only. Embeds caller-provided fictional chat text; committee channels are
// allowed only when the caller's own Student ID (read from their profile) holds a committee seat.
export const findDiscussions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => discussionSearchSchema.parse(input))
  .handler(async ({ data, context }): Promise<{ matches: DiscussionMatch[]; error: string | null }> => {
    const profile = await context.supabase.from("profiles").select("student_id").eq("id", context.userId).maybeSingle();
    if (profile.error) throw new Error(profile.error.message);
    const messages = accessibleSearchMessages(data.joined, data.messages, profile.data?.student_id ?? null);
    if (!messages.length) return { matches: [], error: null };
    try {
      const response = await generateEmbeddings({
        model: "google/gemini-embedding-2",
        encoding_format: "float",
        input: [data.query, ...messages.map(discussionInput)],
      });
      const vectors = new Map<number, number[]>();
      for (const entry of response.data) {
        if (!Array.isArray(entry.embedding)) throw new Error("Unexpected embedding format.");
        vectors.set(entry.index, entry.embedding);
      }
      const query = vectors.get(0);
      if (!query) throw new Error("Missing query embedding.");
      const documentVectors = messages.map((_, i) => {
        const vector = vectors.get(i + 1);
        if (!vector) throw new Error("Missing discussion embedding.");
        return vector;
      });
      return { matches: rankDiscussions(messages, query, documentVectors), error: null };
    } catch (error) {
      if (error instanceof GatewayError) {
        console.error("Discussion search gateway failure", { code: error.code, httpStatus: error.httpStatus, outcome: error.outcome, ids: error.ids, recovery: error.recovery?.action, remoteCode: error.remote?.code });
        const message = error.code === "payment_required" ? "AI search needs more AI credits from the portal owner." : error.code === "rate_limited" ? "AI search is busy. Please wait before trying again." : error.code === "permission_denied" || error.code === "configuration_error" || error.code === "authentication_error" ? "AI search is unavailable until the portal owner restores access." : "AI search could not complete. Your description has been kept; try again when ready.";
        return { matches: [], error: message };
      }
      console.error("Discussion search returned invalid results");
      return { matches: [], error: "Discussion search could not complete. Your description has been kept." };
    }
  });
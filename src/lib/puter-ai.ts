/**
 * Puter.js AI-powered abstractive summarization.
 *
 * Uses `puter.ai.chat()` to generate real AI summaries.
 * No API keys needed — Puter uses a "user-pays" model.
 *
 * Flow:
 *   1. User types/pastes text into the textarea (Index.tsx)
 *   2. When "Generate Summary" is clicked, `puterAbstractiveSummarize(text, ratio)` is called
 *   3. We build a messages array with a system prompt + user message
 *   4. We call `puter.ai.chat(messages, { model: "gpt-4o-mini" })`
 *   5. Puter.js handles auth (popup) and routes the request to the AI model
 *   6. We extract `response.message.content` and return it to the UI
 *
 * @see https://docs.puter.com/AI/chat/
 */

// ─── Check if Puter SDK is loaded ─────────────────────────────────────────────

function isPuterReady(): boolean {
  try {
    return typeof puter !== "undefined" && puter !== null && typeof puter.ai?.chat === "function";
  } catch {
    return false;
  }
}

function waitForPuter(timeoutMs = 15000): Promise<typeof puter> {
  return new Promise((resolve, reject) => {
    if (isPuterReady()) return resolve(puter);

    const start = Date.now();
    const interval = setInterval(() => {
      if (isPuterReady()) {
        clearInterval(interval);
        resolve(puter);
      } else if (Date.now() - start > timeoutMs) {
        clearInterval(interval);
        reject(
          new Error(
            "Puter.js SDK did not load in time. Please check your internet connection and refresh the page."
          )
        );
      }
    }, 200);
  });
}

// ─── Prompt builder ───────────────────────────────────────────────────────────

function buildMessages(
  text: string,
  ratio: number
): Array<{ role: string; content: string }> {
  let lengthGuidance: string;
  if (ratio <= 0.2) {
    lengthGuidance = "very concise (2-3 sentences)";
  } else if (ratio <= 0.4) {
    lengthGuidance = "moderate length (4-6 sentences)";
  } else {
    lengthGuidance = "detailed and thorough (7-10 sentences)";
  }

  return [
    {
      role: "system",
      content: `You are an expert text summarizer. When given text, produce a ${lengthGuidance} summary. Rules: write in clear natural language, capture main ideas and key points, rephrase in your own words (do NOT copy sentences verbatim), output ONLY the summary — no preamble, no "Here is a summary", no bullet points unless asked.`,
    },
    {
      role: "user",
      content: text,
    },
  ];
}

// ─── Response extractor ───────────────────────────────────────────────────────

function extractContent(response: unknown): string {
  // Log the raw response for debugging
  console.log("[Puter AI] Raw response:", JSON.stringify(response, null, 2));

  if (!response) {
    throw new Error("AI returned null/undefined. The model may be temporarily unavailable.");
  }

  // Handle string response (some versions return plain string)
  if (typeof response === "string") {
    if (response.trim().length > 0) return response.trim();
    throw new Error("AI returned an empty string.");
  }

  if (typeof response !== "object") {
    throw new Error(`AI returned unexpected type: ${typeof response}`);
  }

  const resp = response as Record<string, unknown>;

  // Standard documented shape: { message: { content: "..." } }
  if (resp.message && typeof resp.message === "object") {
    const msg = resp.message as Record<string, unknown>;

    // content can be a string
    if (typeof msg.content === "string" && msg.content.trim().length > 0) {
      return msg.content.trim();
    }

    // content can be an array (Claude-style: [{type: "text", text: "..."}])
    if (Array.isArray(msg.content) && msg.content.length > 0) {
      const textParts = msg.content
        .filter((c: unknown) => typeof c === "object" && c !== null && (c as Record<string, unknown>).type === "text")
        .map((c: unknown) => ((c as Record<string, unknown>).text as string) || "")
        .join("\n");
      if (textParts.trim().length > 0) return textParts.trim();
    }
  }

  // Fallback: response.text or response.content
  if (typeof resp.text === "string" && resp.text.trim().length > 0) return resp.text.trim();
  if (typeof resp.content === "string" && resp.content.trim().length > 0) return resp.content.trim();

  throw new Error(
    `AI returned an unrecognized response format. Check browser console for details.`
  );
}

// ─── Main export ──────────────────────────────────────────────────────────────

/**
 * Generate an abstractive summary using Puter.js AI.
 *
 * @param text  - The input text from the user's textarea
 * @param ratio - Summary length ratio (0.1 = short, 0.6 = long), maps to prompt guidance
 * @returns     The AI-generated summary string
 */
export async function puterAbstractiveSummarize(
  text: string,
  ratio: number = 0.3
): Promise<string> {
  // ── Step 1: Validate input ──────────────────────────────────────────────────
  const trimmed = text.trim();
  if (!trimmed) {
    return "No text provided to summarize.";
  }
  if (trimmed.length < 20) {
    return "Text is too short to summarize. Please provide more content.";
  }

  // ── Step 2: Wait for Puter SDK to be ready ──────────────────────────────────
  console.log("[Puter AI] Step 1: Waiting for SDK...");
  let sdk: typeof puter;
  try {
    sdk = await waitForPuter();
  } catch (sdkErr) {
    console.error("[Puter AI] SDK load error:", sdkErr);
    throw new Error(
      "Puter.js SDK failed to load. Please check your internet connection and refresh the page."
    );
  }
  console.log("[Puter AI] Step 2: SDK ready ✓");

  // ── Step 3: Build the messages array ────────────────────────────────────────
  const messages = buildMessages(trimmed, ratio);
  console.log("[Puter AI] Step 3: Messages built — system + user (input length:", trimmed.length, "chars)");

  // ── Step 4: Call puter.ai.chat() ────────────────────────────────────────────
  console.log("[Puter AI] Step 4: Calling puter.ai.chat() with model gpt-4o-mini...");
  let response: unknown;
  try {
    response = await sdk.ai.chat(messages, {
      model: "gpt-4o-mini",
    });
  } catch (chatErr: unknown) {
    console.error("[Puter AI] chat() threw:", chatErr);

    const errMsg =
      chatErr instanceof Error
        ? chatErr.message
        : typeof chatErr === "string"
          ? chatErr
          : JSON.stringify(chatErr);

    // Provide helpful messages for common errors
    if (/auth|sign|login|popup/i.test(errMsg)) {
      throw new Error(
        "Please sign in to your Puter account to use AI summarization. A login popup should appear — if it was blocked, allow popups for this site."
      );
    }
    if (/rate|limit|quota/i.test(errMsg)) {
      throw new Error("AI rate limit reached. Please wait a moment and try again.");
    }
    if (/model|not found|invalid/i.test(errMsg)) {
      throw new Error(`AI model error: ${errMsg}. Try refreshing the page.`);
    }
    if (/network|fetch|timeout|abort/i.test(errMsg)) {
      throw new Error("Network error while contacting the AI. Please check your connection.");
    }

    throw new Error(`AI summarization failed: ${errMsg}`);
  }

  // ── Step 5: Extract and return the summary text ─────────────────────────────
  console.log("[Puter AI] Step 5: Extracting content from response...");
  const content = extractContent(response);
  console.log("[Puter AI] Done ✓ Summary length:", content.length, "chars");
  return content;
}

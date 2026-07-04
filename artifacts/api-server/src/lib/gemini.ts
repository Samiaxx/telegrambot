import { GoogleGenAI } from "@google/genai";
import { logger } from "./logger";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  logger.warn("GEMINI_API_KEY is not set — AI rewriting will be disabled");
}

const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const styleInstructions: Record<string, string> = {
  light: "Make minimal changes. Keep most of the original wording but rephrase a few sentences to make it slightly unique. The result should feel like a lightly edited version of the original.",
  moderate: "Rewrite in a natural, conversational tone. Rephrase sentences and vary word choice but keep all the key facts. It should feel fresh but grounded — like a journalist summarizing the story.",
  heavy: "Completely rephrase in a direct, sharp tone. Use different structure and vocabulary. Keep the facts but make it read like a knowledgeable person explaining the story in their own words.",
};

export async function rewriteText(
  text: string,
  style: string = "moderate",
  model: string = "gemini-2.5-flash",
  language: string = "English",
  topicKeywords: string = "",
): Promise<string> {
  if (!ai) {
    logger.warn("Gemini not configured, returning original text");
    return text;
  }

  const styleInstruction = styleInstructions[style] ?? styleInstructions.moderate;

  const keywordLine = topicKeywords.trim()
    ? `- This source focuses on: ${topicKeywords}. If the text is NOT related to these topics, respond with exactly: SKIP`
    : "";

  const languageLine = language && language.toLowerCase() !== "english"
    ? `- Write the output in ${language}.`
    : "- Write in English.";

  const prompt = `You are a Telegram channel editor. Rewrite the news text below for posting.

STRICT RULES:
- Output ONE final version only. No options, no alternatives, no variations.
- Plain text only. No Markdown: no **, no ##, no *, no _, no backticks, no headers.
- No labels like "Option 1", "Rewritten:", "Here is the version", etc. Just the text.
- No bylines, author names, or timestamps.
- Sound like a real person sharing news, not an AI writing a marketing piece.
- Short, punchy sentences. No corporate buzzwords.
- Keep all facts: names, numbers, companies, dates.
${languageLine}
${keywordLine}

Style: ${styleInstruction}

Original:
---
${text}
---

Rewritten post:`;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: { maxOutputTokens: 2048, temperature: 0.7 },
    });

    const result = response.text;
    if (!result) {
      logger.warn("Gemini returned empty response, using original text");
      return text;
    }

    const trimmed = result.trim();
    if (trimmed === "SKIP") {
      return "SKIP";
    }

    return trimmed;
  } catch (err) {
    logger.error({ err }, "Gemini rewrite failed");
    return text;
  }
}

// genkit.ts
export function initializeGenkit(config: { aiModel: string }) {
  console.log("Genkit initialized with model:", config.aiModel);
}

// Mock "AI-like" moderation & rewriting using Gemini
export async function moderateAndExtract(
  text: string
): Promise<{ isSafe: boolean; extractedContent?: string }> {
  if (!text.trim()) return { isSafe: false };

  // Offensive patterns
  const badPatterns = [
    /\b(fuck|shit|bitch|bastard|slut|asshole)\b/i,
    /\b(kill|murder|suicide)\b/i,
    /\b(racist|sexist|homophobic)\b/i,
  ];

  const containsBad = badPatterns.some((p) => p.test(text));

  if (containsBad) {
    // If offensive content detected → rewrite via Gemini
    const rewritten = await aiRewriteGemini(text);
    return { isSafe: true, extractedContent: rewritten };
  }

  // Safe text → return as is
  return { isSafe: true, extractedContent: text.trim() };
}

// Mock Gemini "rewrite" function
async function aiRewriteGemini(original: string): Promise<string> {
  // Here you could call a real Gemini API if available
  // For now, we simulate AI rewriting to be meaningful
  let cleaned = original
    .replace(/\b(fuck|shit|bitch|bastard|slut|asshole)\b/gi, "someone")
    .replace(/\b(kill|murder|suicide)\b/gi, "harmful action")
    .replace(/\b(racist|sexist|homophobic)\b/gi, "discriminatory");

  cleaned = cleaned.trim().replace(/\s+/g, " ");
  cleaned = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);

  return `${cleaned}`;
}

// Mock similarity detection
export async function detectSimilarity(textA: string, textB: string): Promise<number> {
  // Very naive: exact match = 1, else 0
  return textA.toLowerCase() === textB.toLowerCase() ? 1 : 0;
}

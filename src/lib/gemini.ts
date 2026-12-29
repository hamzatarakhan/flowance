// Gemini for this app. The light model answers first because someone is waiting on it;
// the stronger one takes over if it fails.
const MODELS = [
  { id: "gemini-3.5-flash-lite", thinking: "minimal" },
  { id: "gemini-3.8-flash", thinking: "low" },
];

/** `quick: false` (pictures) goes straight to the stronger model and lets it think. */
export async function generate(key: string, contents: unknown, config: object, quick = true) {
  let res!: Response;
  for (const model of quick ? MODELS : MODELS.slice(1)) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents,
        generationConfig: { ...config, ...(quick && { thinkingConfig: { thinkingLevel: model.thinking } }) },
      }),
    });
    if (res.ok || res.status === 401 || res.status === 403) break;
    console.error("Gemini failed on", model.id, res.status);
  }
  return res;
}

// Gemini for this app, two models: the light one answers fast, the strong one hears money right
// (the light one took «خمسة وتلاتين» for 53). Each stands in for the other when it fails.
const LIGHT = { id: "gemini-3.5-flash-lite", thinking: "minimal" };
const STRONG = { id: "gemini-3.8-flash", thinking: "low" };

/** `light`: words while talking and sorting a sentence. `strong`: what was said, for keeps. `pictures`: read with care. */
export async function generate(key: string, contents: unknown, config: object, use: "light" | "strong" | "pictures") {
  const models = use === "light" ? [LIGHT, STRONG] : use === "strong" ? [STRONG, LIGHT] : [{ id: STRONG.id, thinking: "" }];
  let res!: Response;
  for (const model of models) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model.id}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents,
        generationConfig: { ...config, ...(model.thinking && { thinkingConfig: { thinkingLevel: model.thinking } }) },
      }),
    });
    if (res.ok || res.status === 401 || res.status === 403) break;
    console.error("Gemini failed on", model.id, res.status);
  }
  return res;
}

// constants/api.js
// ВАЖНО: для Android Emulator это почти всегда 10.0.2.2
export const BASE_URL = "http://10.0.2.2:8000";

export async function aiParse(text) {
  const res = await fetch(`${BASE_URL}/ai/parse`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const raw = await res.text().catch(() => "");
    throw new Error(`AI parse failed: ${res.status} ${raw}`);
  }

  return await res.json();
}

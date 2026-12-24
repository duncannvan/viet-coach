// Shared between the Worker and the offline reader. Strict, bounded plain text only.
const text = { type: "string", maxLength: 480 };
const object = (properties) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const list = (items, n, max = n) => ({
  type: "array",
  items,
  minItems: n,
  maxItems: max,
});
const pair = object({ vi: text, en: text });
const question = object({
  prompt: text,
  choices: list(text, 3),
  correct: { type: "integer", enum: [0, 1, 2] },
  explanation: text,
});
export const schema = object({
  title: { type: "string", maxLength: 54 },
  dialogue: list(object({ speaker: text, vi: text, en: text }), 4, 8),
  listening: question,
  message: pair,
  reading: question,
  usage: text,
  followUp: pair,
  speakPrompt: text,
  starter: pair,
  speakModel: pair,
  checklist: list(text, 3),
  writePrompt: text,
  writeModel: pair,
  details: list(object({ label: text, variants: list(text, 1, 5) }), 2, 4),
  phrases: list(
    object({ vi: text, en: text, recallPrompt: text, example: pair }),
    3,
  ),
});
function matches(s, x) {
  if (s.type === "string")
    return (
      typeof x === "string" &&
      x.trim().length > 0 &&
      x.length <= s.maxLength &&
      !/[<>\u0000-\u001f]/.test(x)
    );
  if (s.enum) return s.enum.includes(x);
  if (s.type === "array")
    return (
      Array.isArray(x) &&
      x.length >= s.minItems &&
      x.length <= s.maxItems &&
      x.every((item) => matches(s.items, item))
    );
  return (
    x &&
    typeof x === "object" &&
    !Array.isArray(x) &&
    Object.keys(x).length === s.required.length &&
    s.required.every(
      (k) => Object.hasOwn(x, k) && matches(s.properties[k], x[k]),
    )
  );
}
const normalize = (s) =>
  " " +
  s
    .normalize("NFC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim() +
  " ";
export function checkDetails(details, draft) {
  const words = normalize(draft);
  return details.map((d) =>
    d.variants.some((v) => normalize(v).trim() && words.includes(normalize(v)))
      ? "Found a match for " + d.label + "."
      : "Check " + d.label + ". Try “" + d.variants[0] + "”.",
  );
}
export function validLesson(data) {
  return (
    !!matches(schema, data) &&
    [data.listening, data.reading].every(
      (q) => new Set(q.choices.map(normalize)).size === 3,
    ) &&
    checkDetails(data.details, data.writeModel.vi).every((n) =>
      n.startsWith("Found"),
    )
  );
}

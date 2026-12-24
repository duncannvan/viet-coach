import { validLesson } from "./content.js";
import { family } from "./family.js";
export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
export const progressKey = (id) => "viet-coach." + id;
export const collectionKey = "coach.library";
export const generated = () =>
  read(collectionKey, []).filter(
    (item) => /^[a-f0-9-]{36}$/.test(item.id) && validLesson(item.data),
  );
export const lessons = () => [
  { id: "family", data: family, title: family.title },
  { id: "1", title: "Changing Weekend Plans" },
  ...generated().map((item) => ({ ...item, title: item.data.title })),
];

import { test } from "node:test";
import assert from "node:assert/strict";
import { dayKey, due, feedback } from "../public/lesson.js";

test("Vietnamese confirmations with alternative word order, abbreviations and Unicode", () => {
  for (const text of [
    "9h sáng CN ở quán Mây nha!",
    "Hẹn bạn ở Mây lúc chín giờ sáng Chủ nhật.",
    "Sáng chủ nhật, 09:00 tại quán Mây nhé.".normalize("NFD"),
    "Chủ nhật mình gặp nhau ở quán Mây lúc 9 giờ sáng.",
  ])
    assert(
      feedback(text).every((item) => item.startsWith("Found")),
      text,
    );
});
test("do not accept nineteen, an afternoon or the wrong café", () => {
  assert(
    feedback("19h chiều thứ bảy ở quán Mơ").every(
      (item) => !item.startsWith("Found"),
    ),
  );
});
test("local calendar rollover, reload and overdue cards", () => {
  const now = new Date(2026, 11, 31, 23, 59);
  const schedule = JSON.parse(
    JSON.stringify({ 0: dayKey(now, 1), 1: dayKey(now, 3) }),
  );
  assert.deepEqual(due(schedule, dayKey(now)), []);
  assert.deepEqual(due(schedule, "2027-01-01"), ["0"]);
  assert.deepEqual(due(schedule, "2027-01-04"), ["0", "1"]);
});

export const dialogue = [
  [
    "Lan",
    "Minh ơi, chiều thứ Bảy mình đi cà phê như đã hẹn nhé?",
    "Minh, are we still on for coffee on Saturday afternoon?",
  ],
  [
    "Minh",
    "Chiều thứ Bảy mình phải đi làm. Chuyển sang sáng Chủ nhật được không?",
    "I have to work Saturday afternoon. Could we move it to Sunday morning?",
  ],
  ["Lan", "Được chứ. Chín giờ ở quán Mây nhé?", "Sure. Nine at Mây Café?"],
  ["Minh", "Ừ, hẹn gặp bạn ở đó nhé!", "Yes, see you there!"],
];

export const cards = [
  [
    "Suggest moving a walk to Monday morning.",
    "Chuyển sang sáng thứ Hai được không?",
    "Can we move it to Monday morning?",
  ],
  [
    "Suggest meeting at the park at eight.",
    "Tám giờ ở công viên nhé?",
    "Eight at the park?",
  ],
  [
    "Agree to meet your friend at the cinema. Say “See you there!”",
    "Hẹn gặp bạn ở đó nhé!",
    "See you there!",
  ],
];

export function feedback(value) {
  const s =
    " " +
    value
      .normalize("NFC")
      .toLowerCase()
      .replace(/[^\p{L}\d:]+/gu, " ") +
    " ";
  const day = / (?:chủ nhật|chúa nhật|cn) /.test(s);
  const time = / (?:0?9(?::00|[hg](?:00)?| giờ)?|chín giờ) /.test(s);
  const morning = / sáng /.test(s);
  const place = / mây /.test(s);
  return [
    day ? "Found Sunday." : "Check the day. Try “Chủ nhật”.",
    time ? "Found nine." : "Include nine o’clock, for example “9 giờ”.",
    morning
      ? "Found a morning reference."
      : "Add “sáng” to make morning clear.",
    place ? "Found the name Mây." : "Name the café, for example “quán Mây”.",
  ];
}

export function dayKey(date = new Date(), offset = 0) {
  const d = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + offset,
    12,
  );
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
export function due(schedule, today = dayKey()) {
  return Object.keys(schedule).filter((id) => schedule[id] <= today);
}

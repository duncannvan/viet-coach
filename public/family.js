export const family = {
  title: "Calling Grandma",
  dialogue: [
    {
      speaker: "An",
      vi: "Bà ơi, dạo này bà khỏe không ạ?",
      en: "Grandma, how have you been lately?",
    },
    {
      speaker: "Bà",
      vi: "Bà khỏe. Sáng nào bà cũng đi bộ với bác Lan. Còn cháu, công việc thế nào rồi?",
      en: "I’m well. I walk with Aunt Lan every morning. How’s work going for you?",
    },
    {
      speaker: "An",
      vi: "Dạ, tuần này cháu hơi bận. Cuối tuần cháu qua thăm bà nhé?",
      en: "It’s been a bit busy this week. Can I come see you this weekend?",
    },
    {
      speaker: "Bà",
      vi: "Ừ, trưa Chủ nhật qua ăn cơm với bà nhé.",
      en: "Yes, come have lunch with me on Sunday.",
    },
    {
      speaker: "An",
      vi: "Dạ, để cháu mang ít trái cây qua ạ.",
      en: "Sure, I’ll bring some fruit.",
    },
    {
      speaker: "Bà",
      vi: "Cháu cứ đến chơi là bà vui rồi.",
      en: "Just having you visit will make me happy.",
    },
  ],
  listening: {
    prompt: "What does Grandma invite An to do?",
    choices: [
      "Join her morning walk.",
      "Come for Sunday lunch.",
      "Help her go shopping.",
    ],
    correct: 1,
    explanation:
      "“Trưa Chủ nhật” means Sunday at midday. She invites An over for a meal.",
  },
  message: {
    vi: "Cháu ơi, Chủ nhật đến lúc mười một giờ nhé. Nhà còn nhiều trái cây lắm, cháu mua giúp bà ít bánh mì được không?",
    en: "Come at eleven on Sunday. There’s plenty of fruit at home. Could you pick up some bread for me?",
  },
  reading: {
    prompt: "What should An bring now?",
    choices: ["Bread instead of fruit.", "Fruit and bread.", "Just fruit."],
    correct: 0,
    explanation: "Grandma already has fruit and asks for bánh mì.",
  },
  usage:
    "An calls Grandma “bà” and refers to themself as “cháu”. In many southern families, grandchildren use “con” instead. Follow your family’s habit.",
  followUp: {
    vi: "Tiệm bánh gần nhà đóng cửa rồi. Cháu mua ở đâu được nhỉ?",
    en: "The bakery near home has closed. Where could you buy the bread?",
  },
  starter: {
    vi: "Bà cứ yên tâm ạ, để cháu…",
    en: "Don’t worry, Grandma, let me…",
  },
  speakPrompt:
    "Reassure Grandma, suggest another shop and say when you’ll arrive.",
  speakModel: {
    vi: "Bà cứ yên tâm ạ. Cháu mua ở tiệm gần chợ rồi qua nhà bà lúc mười một giờ nhé.",
    en: "Don’t worry, Grandma. I’ll buy it near the market and come over at eleven.",
  },
  checklist: ["A reassuring reply", "Another shop", "When I’ll arrive"],
  writePrompt:
    "Text Grandma in Vietnamese. Confirm Sunday at eleven and offer to bring bread.",
  writeModel: {
    vi: "Bà ơi, Chủ nhật cháu qua lúc 11 giờ nhé. Để cháu mua bánh mì cho bà ạ.",
    en: "Grandma, I’ll come at eleven on Sunday. I’ll get the bread for you.",
  },
  details: [
    { label: "Sunday", variants: ["Chủ nhật", "CN", "Chúa nhật"] },
    {
      label: "eleven",
      variants: ["11 giờ", "mười một giờ", "11h", "11:00", "11g"],
    },
    { label: "bread", variants: ["bánh mì", "bánh mỳ"] },
  ],
  phrases: [
    {
      vi: "Dạo này bà khỏe không ạ?",
      en: "How have you been lately, Grandma?",
      recallPrompt: "You haven’t seen Grandpa in a while. Ask how he’s been.",
      example: {
        vi: "Dạo này ông khỏe không ạ?",
        en: "How have you been lately, Grandpa?",
      },
    },
    {
      vi: "Cuối tuần cháu qua thăm bà nhé?",
      en: "Can I visit you this weekend?",
      recallPrompt: "Suggest visiting your younger maternal aunt tomorrow.",
      example: {
        vi: "Mai cháu qua thăm dì nhé?",
        en: "Can I come see you tomorrow, Auntie?",
      },
    },
    {
      vi: "Để cháu mang ít trái cây qua ạ.",
      en: "Let me bring some fruit.",
      recallPrompt: "Offer to bring some tea to Grandpa’s house.",
      example: {
        vi: "Để cháu mang ít trà qua ạ.",
        en: "Let me bring some tea.",
      },
    },
  ],
};

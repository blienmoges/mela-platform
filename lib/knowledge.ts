export type KbLink = { label: string; href: string };
export type KbEntry = { keywords: string[]; answer: string; links?: KbLink[] };

export const topics: { label: string; question: string }[] = [
  { label: "Understanding GBV", question: "What is gender-based violence?" },
  { label: "Legal Assistance", question: "Where can I access legal assistance in Addis Ababa?" },
  { label: "Healthcare", question: "Where can I get medical care after violence?" },
  { label: "Counselling", question: "Can I receive counselling without reporting to police?" },
  { label: "Protection", question: "How can I find a safe shelter?" },
  { label: "Economic Support", question: "What is economic abuse?" },
  { label: "Digital Safety", question: "What can I do if someone is threatening me online?" },
];

export const suggested = [
  "Can I receive counselling without reporting to police?",
  "Where can I access legal assistance in Addis Ababa?",
  "What is economic abuse?",
  "What can I do if someone is threatening me online?",
];

export const kb: KbEntry[] = [
  {
    keywords: [
      "beat", "beats", "hit me", "hits me", "hurt", "husband", "partner", "boyfriend", "abus", "rape", "raped",
      "assault", "attack", "afraid", "scared", "danger", "violen", "forced", "what should i do", "help me",
      "ይመታ", "መታኝ", "ደበደበ", "ይደበድ", "ባለቤቴ", "ባሌ", "ፍቅረኛ", "አስገድዶ", "ተደፈር", "እፈራ", "አደጋ", "እርዳታ", "ምን ላድርግ",
    ],
    answer:
      "I'm sorry this is happening to you. What happened is not your fault. If you are in immediate danger, move somewhere safer if you can and contact local emergency services or someone you trust. When you are ready, you can choose what comes next: confidential medical care at a One-Stop Centre (no police report needed), counselling, legal advice from EWLA, or a safe shelter. You decide what to share and with whom.",
    links: [
      { label: "Urgent safety information", href: "/safety" },
      { label: "Find support near you", href: "/support" },
      { label: "Report only if you choose", href: "/report" },
    ],
  },
  {
    keywords: ["counsel", "police", "without report", "psycho", "mental", "talk to someone", "ምክር", "ፖሊስ", "የሥነ-ልቦና", "ስነ ልቦና"],
    answer:
      "Yes. You do not need to make a police report to receive counselling or initial medical care. One-Stop Centres and shelter organizations offer psychosocial support, and you decide what to share. Mela never contacts the police automatically.",
    links: [
      { label: "Request assistance without reporting", href: "/support" },
      { label: "Your rights & care", href: "/resources" },
    ],
  },
  {
    keywords: ["legal", "lawyer", "court", "rights", "ewla", "justice", "ሕግ", "ህግ", "ጠበቃ", "ፍርድ", "መብት"],
    answer:
      "The Ethiopian Women Lawyers Association (EWLA) provides free legal advice, legal aid, and guidance on protection pathways for women, with chapters in Addis Ababa and the regions. You can contact them yourself, or request assistance through Mela only if you consent.",
    links: [
      { label: "View EWLA details", href: "/support/ewla" },
      { label: "Browse legal services", href: "/support" },
    ],
  },
  {
    keywords: ["economic", "money", "financial", "income", "work", "ገንዘብ", "ደሞዝ", "ሥራ"],
    answer:
      "Economic abuse is when someone controls your money, stops you from working or studying, takes your income, or keeps you from basic needs to control you. It is a recognized form of gender-based violence. Shelter and recovery organizations offer livelihood and skills support.",
    links: [{ label: "Economic empowerment services", href: "/support" }],
  },
  {
    keywords: ["online", "threat", "digital", "phone", "social media", "harass", "photo", "image", "stalk", "ኦንላይን", "ፌስቡክ", "ቴሌግራም", "ስልክ", "ያስፈራራ", "ማስፈራሪያ"],
    answer:
      "If someone is threatening or harassing you online: keep evidence (screenshots with dates) only if it is safe to store it, tighten your privacy settings, block or report the account on the platform, and tell someone you trust. If you fear for your physical safety, see urgent safety guidance.",
    links: [
      { label: "Digital safety tips", href: "/resources" },
      { label: "Urgent safety information", href: "/safety" },
    ],
  },
  {
    keywords: ["medical", "health", "hospital", "doctor", "one-stop", "one stop", "pregnan", "injur", "ሆስፒታል", "ሕክምና", "ህክምና", "ዶክተር", "ጤና", "እርግዝና"],
    answer:
      "One-Stop Centres such as Menelik II Hospital and Gandhi Memorial Hospital provide integrated GBV medical care, including emergency treatment and post-exposure care. Some care is time-sensitive, so seeking help within 72 hours can matter. You do not need a police report for initial care.",
    links: [
      { label: "Menelik II One-Stop Centre", href: "/support/menelik-ii" },
      { label: "Gandhi Memorial One-Stop Centre", href: "/support/gandhi" },
    ],
  },
  {
    keywords: ["shelter", "safe place", "housing", "protection", "home", "leave", "መጠለያ", "ቤት", "መሸሸጊያ"],
    answer:
      "Shelter networks such as ENWS and AWSAD coordinate confidential safe shelter, counselling, and recovery support. Shelter locations are kept private for safety. You can request assistance without filing an incident report.",
    links: [
      { label: "Ethiopian Network of Women Shelters", href: "/support/enws" },
      { label: "AWSAD", href: "/support/awsad" },
    ],
  },
  {
    keywords: ["gbv", "gender-based", "gender based", "what is violence", "abuse", "ጥቃት", "ጾታ"],
    answer:
      "Gender-based violence (GBV) is harm directed at someone because of their gender. It can be physical, sexual, emotional or psychological, economic, technology-facilitated, or a harmful practice such as early or forced marriage. Whatever you experienced, support is available and you choose the next step.",
    links: [{ label: "Explore support categories", href: "/support" }],
  },
  {
    keywords: ["referral", "track", "token", "consent", "who sees", "share", "ሪፈራል", "ኮድ"],
    answer:
      "Referrals only happen after your explicit consent, and only to the institution you choose. You receive a private one-time token to check progress in Track Referral. Mela never sends SMS or email alerts.",
    links: [{ label: "Track Referral", href: "/track" }],
  },
];

export const fallback: KbEntry = {
  keywords: [],
  answer:
    "I don't have a reviewed answer for that yet. You can browse the Support Directory by category and region, or read guides on your rights and digital safety. If you are in immediate danger, please see urgent safety guidance.",
  links: [
    { label: "Support Directory", href: "/support" },
    { label: "Resources", href: "/resources" },
    { label: "Urgent safety", href: "/safety" },
  ],
};

export const isAmharic = (text: string) => /[ሀ-፿]/.test(text);

export const amharicNote =
  "የአማርኛ መልሶች በግምገማ ላይ ናቸው — Reviewed Amharic answers are coming soon, so this answer is shown in English.";

export function answer(question: string): KbEntry {
  const q = question.toLowerCase();
  let best: KbEntry | undefined;
  let bestScore = 0;
  for (const e of kb) {
    const score = e.keywords.filter((k) => q.includes(k)).length;
    if (score > bestScore) {
      best = e;
      bestScore = score;
    }
  }
  return best ?? fallback;
}

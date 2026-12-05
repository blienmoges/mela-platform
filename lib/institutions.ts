export type Category =
  | "Legal Aid"
  | "Healthcare"
  | "Shelter & Protection"
  | "Shelter & Rehab"
  | "Specialized Support"
  | "Regional Mandate"
  | "Protection Services";

export type SupportId =
  | "healthcare" | "legal" | "psychosocial" | "safety"
  | "shelter" | "economic" | "rehab" | "unsure";

export type Institution = {
  slug: string;
  name: string;
  shortName?: string;
  category: Category;
  listing: "Public Directory" | "Optional Contact";
  summary: string;
  description?: string;
  coverage: string;
  region: string;
  city: string;
  status: string;
  remote?: boolean;
  orgType: string;
  orgTypeDetail: string;
  services: string[];
  referral: string;
  contact: { label: string; value: string }[];
  related: string[];
  supports: SupportId[];
};

const unconfirmedContact = (coverage: string, office = "Not yet confirmed") => [
  { label: "Geographic coverage", value: coverage },
  { label: "Public office address", value: office },
  { label: "Telephone / Hotline", value: "Contact details not yet confirmed" },
  { label: "Official website & email", value: "Link not yet verified" },
  { label: "Operating hours", value: "Availability not confirmed" },
  { label: "Supported languages", value: "Confirmed upon onboarding" },
  { label: "Eligibility & cost", value: "Not yet confirmed" },
  { label: "Accessibility", value: "Details not yet confirmed" },
  { label: "Source & verification", value: "Public mandate • Pending verification" },
];

const referralText = (short: string) =>
  `You may contact ${short} independently without submitting any report through Mela. Where referral submission is supported, Mela initiates it only after your explicit informed consent. In this preview build, submissions are not connected to live institutional systems.`;

export const institutions: Institution[] = [
  {
    slug: "ewla",
    supports: ["legal"],
    name: "Ethiopian Women Lawyers Association (EWLA)",
    shortName: "EWLA",
    category: "Legal Aid",
    listing: "Public Directory",
    description:
      "An Ethiopian non-governmental women's rights organization providing legal aid, legal education, and advocacy for women and girls experiencing gender-based violence.",
    summary:
      "Legal aid, rights advocacy, and legal consultation for women and survivors of gender-based violence.",
    coverage: "Addis Ababa & Regional Chapters",
    region: "Addis Ababa",
    city: "Addis Ababa",
    status: "Contact details not yet confirmed • Direct referral not connected",
    remote: true,
    orgType: "Non-governmental women's rights & legal aid organization",
    orgTypeDetail:
      "Helps survivors understand their rights under Ethiopian law, access free legal consultation, and navigate civil or criminal protection pathways at their own choice.",
    services: [
      "Free legal advice and rights information for women",
      "Legal aid and representation support in family and GBV-related matters",
      "Guidance on legal procedures and protection pathways",
    ],
    referral: referralText("EWLA"),
    contact: unconfirmedContact("Addis Ababa & Regional", "Not yet confirmed (Shelters kept confidential)"),
    related: ["menelik-ii", "enws", "awsad"],
  },
  {
    slug: "menelik-ii",
    supports: ["healthcare", "psychosocial"],
    name: "Menelik II Hospital One-Stop Centre",
    category: "Healthcare",
    listing: "Public Directory",
    summary:
      "Integrated GBV medical treatment, emergency healthcare, and coordinated support services.",
    coverage: "Addis Ababa",
    region: "Addis Ababa",
    city: "Addis Ababa",
    status: "Availability not confirmed • Direct referral not connected",
    orgType: "Public hospital one-stop centre",
    orgTypeDetail:
      "Provides survivor-centred medical care, forensic examination, and coordination with psychosocial, police, and legal services in one location.",
    services: [
      "Emergency medical treatment and post-exposure care",
      "Medical documentation at the survivor's request",
      "Coordinated psychosocial and legal referral",
    ],
    referral: referralText("the centre"),
    contact: unconfirmedContact("Addis Ababa"),
    related: ["gandhi", "ewla", "enws"],
  },
  {
    slug: "gandhi",
    supports: ["healthcare", "psychosocial"],
    name: "Gandhi Memorial Hospital One-Stop Centre",
    category: "Healthcare",
    listing: "Public Directory",
    summary: "Integrated GBV healthcare, reproductive medical care, and survivor support.",
    coverage: "Addis Ababa",
    region: "Addis Ababa",
    city: "Addis Ababa",
    status: "Contact details not yet confirmed",
    orgType: "Public hospital one-stop centre",
    orgTypeDetail:
      "Focuses on maternal and reproductive health alongside survivor-centred GBV care.",
    services: [
      "Reproductive and maternal healthcare",
      "GBV medical care and counselling referral",
      "Coordinated survivor support",
    ],
    referral: referralText("the centre"),
    contact: unconfirmedContact("Addis Ababa"),
    related: ["menelik-ii", "ewla", "awsad"],
  },
  {
    slug: "enws",
    supports: ["shelter", "psychosocial", "economic", "safety"],
    name: "Ethiopian Network of Women Shelters (ENWS)",
    shortName: "ENWS",
    category: "Shelter & Protection",
    listing: "Public Directory",
    summary:
      "Shelter coordination, protection, psychosocial counselling, and economic empowerment.",
    coverage: "National Network (Shelter locations confidential)",
    region: "National",
    city: "Multiple",
    status: "Availability not confirmed",
    remote: true,
    orgType: "National network of women's shelters",
    orgTypeDetail:
      "Coordinates safe shelter placement and recovery services through member shelters across Ethiopia. Shelter locations are kept confidential.",
    services: [
      "Safe shelter coordination",
      "Psychosocial counselling",
      "Economic empowerment and reintegration support",
    ],
    referral: referralText("ENWS"),
    contact: unconfirmedContact("National Network", "Confidential"),
    related: ["awsad", "ewla", "menelik-ii"],
  },
  {
    slug: "awsad",
    supports: ["shelter", "rehab", "economic", "psychosocial"],
    name: "Association for Women's Sanctuary and Development (AWSAD)",
    shortName: "AWSAD",
    category: "Shelter & Rehab",
    listing: "Public Directory",
    summary: "Safe shelter, holistic rehabilitation, and skills recovery support for survivors.",
    coverage: "Addis Ababa & Regional (Addresses protected)",
    region: "Addis Ababa",
    city: "Addis Ababa",
    status: "Contact details not yet confirmed",
    orgType: "Shelter & rehabilitation organization",
    orgTypeDetail:
      "Provides temporary safe shelter with medical, psychosocial, legal, and skills-training support for women and girls.",
    services: [
      "Temporary safe shelter",
      "Holistic rehabilitation and counselling",
      "Skills training and livelihood recovery",
    ],
    referral: referralText("AWSAD"),
    contact: unconfirmedContact("Addis Ababa & Regional", "Protected"),
    related: ["enws", "ewla", "gandhi"],
  },
  {
    slug: "unhcr-newa",
    supports: ["safety", "legal", "shelter"],
    name: "UNHCR Ethiopia, WAT & NEWA",
    category: "Specialized Support",
    listing: "Public Directory",
    summary:
      "Refugee & displaced-population pathways (UNHCR), Tigray regional shelter & protection (WAT), and women's rights initiatives (NEWA).",
    coverage: "National & Regional",
    region: "National",
    city: "Multiple",
    status: "Contact details not yet confirmed",
    remote: true,
    orgType: "Specialized & rights-based support",
    orgTypeDetail:
      "Groups specialized pathways for refugees and displaced people, regional shelter networks, and women's rights advocacy.",
    services: [
      "Refugee and displaced-population protection pathways",
      "Regional shelter and protection",
      "Women's rights advocacy",
    ],
    referral: referralText("these organizations"),
    contact: unconfirmedContact("National & Regional"),
    related: ["ewla", "enws", "awsad"],
  },
  {
    slug: "women-social-affairs",
    supports: ["safety", "economic", "rehab"],
    name: "Regional Women & Social Affairs Offices",
    category: "Regional Mandate",
    listing: "Public Directory",
    summary:
      "Public regional offices coordinating GBV prevention, social support referrals, and women's protection services.",
    coverage: "Regional Bureaus across Ethiopia",
    region: "Regional",
    city: "Multiple",
    status: "Contact details not yet confirmed",
    orgType: "Government regional bureau",
    orgTypeDetail:
      "Regional public offices mandated to coordinate women's protection and GBV prevention services.",
    services: [
      "GBV prevention coordination",
      "Social support referrals",
      "Women's protection services",
    ],
    referral: referralText("the regional office"),
    contact: unconfirmedContact("Regional Bureaus"),
    related: ["ewla", "police-wcpu", "enws"],
  },
  {
    slug: "police-wcpu",
    supports: ["safety"],
    name: "Police Women & Child Protection Units",
    category: "Protection Services",
    listing: "Optional Contact",
    summary:
      "Law enforcement protection units. Contacted only if and when you choose — Mela never notifies police automatically.",
    coverage: "Addis Ababa & Regional",
    region: "Addis Ababa",
    city: "Addis Ababa",
    status: "Contact details not yet confirmed",
    orgType: "Law enforcement protection unit",
    orgTypeDetail:
      "Specialized police units for women and children. Contact is always your decision.",
    services: [
      "Filing a police report, if you choose",
      "Protection orders and safety support",
      "Coordination with one-stop centres",
    ],
    referral: referralText("the unit"),
    contact: unconfirmedContact("Addis Ababa & Regional"),
    related: ["ewla", "menelik-ii", "women-social-affairs"],
  },
];

export const getInstitution = (slug: string) => institutions.find((i) => i.slug === slug);

export const categoryLabel: Record<string, string> = {
  "Legal Aid": "Legal & Justice",
  Healthcare: "Healthcare",
  "Shelter & Protection": "Safety & Shelters",
  "Shelter & Rehab": "Safety & Shelters",
  "Specialized Support": "Specialized Support",
  "Regional Mandate": "Regional Mandate",
  "Protection Services": "Protection Services",
};

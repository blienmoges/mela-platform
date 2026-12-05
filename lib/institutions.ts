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

export const ethiopianRegions = [
  "Addis Ababa",
  "Afar",
  "Amhara",
  "Benishangul-Gumuz",
  "Central Ethiopia",
  "Dire Dawa",
  "Gambela",
  "Harari",
  "Oromia",
  "Sidama",
  "Somali",
  "South Ethiopia",
  "South West Ethiopia Peoples",
  "Tigray",
] as const;

export const ethiopianRegionalCapitals = [
  { city: "Addis Ababa", region: "Addis Ababa" },
  { city: "Semera", region: "Afar" },
  { city: "Bahir Dar", region: "Amhara" },
  { city: "Asosa", region: "Benishangul-Gumuz" },
  { city: "Hosaena", region: "Central Ethiopia" },
  { city: "Dire Dawa", region: "Dire Dawa" },
  { city: "Gambela", region: "Gambela" },
  { city: "Harar", region: "Harari" },
  { city: "Addis Ababa", region: "Oromia" },
  { city: "Hawassa", region: "Sidama" },
  { city: "Jijiga", region: "Somali" },
  { city: "Wolaita Sodo", region: "South Ethiopia" },
  { city: "Bonga", region: "South West Ethiopia Peoples" },
  { city: "Mekelle", region: "Tigray" },
] as const;

export type InstitutionSource = { label: string; href: string };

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
  regions?: string[];
  city: string;
  languages?: string[];
  accessible?: boolean;
  sources?: InstitutionSource[];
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

const baseInstitutions: Institution[] = [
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
    regions: [...ethiopianRegions],
    city: "Addis Ababa",
    languages: ["Amharic", "Afaan Oromoo", "Tigrinya"],
    status: "Contact details not yet confirmed • Secure referral through Mela",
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
    contact: unconfirmedContact("Addis Ababa & Regional", "Not yet confirmed").map((item) => {
      if (item.label === "Telephone / Hotline") return { ...item, value: "Toll-free GBV legal aid hotline: 7711" };
      if (item.label === "Supported languages") return { ...item, value: "Amharic, Afaan Oromoo, Tigrinya" };
      return item;
    }),
    sources: [
      { label: "EWLA regional offices", href: "https://www.linkedin.com/company/ethiopian-women-lawyers-association-ewla" },
      { label: "EWLA 7711 hotline languages (UNFPA)", href: "https://ethiopia.unfpa.org/en/news/hotline-service-helping-gbv-survivors-seek-legal-aid-protection" },
    ],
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
    status: "Availability not confirmed • Secure referral through Mela",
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
    regions: [...ethiopianRegions],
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
    regions: [...ethiopianRegions],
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
    regions: [...ethiopianRegions],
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
    regions: [...ethiopianRegions],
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
    regions: [...ethiopianRegions],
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

type RegionalListing = {
  baseSlug: string;
  slug: string;
  name: string;
  city: string;
  region: string;
  coverage: string;
  summary: string;
  services: string[];
  status: string;
  source: InstitutionSource;
  additionalSources?: InstitutionSource[];
  category?: Category;
  orgType?: string;
  orgTypeDetail?: string;
  supports?: SupportId[];
  languages?: string[];
  remote?: boolean;
  contactDetails?: { label: string; value: string }[];
};

function regionalListing(details: RegionalListing): Institution {
  const base = baseInstitutions.find((item) => item.slug === details.baseSlug);
  if (!base) throw new Error(`Unknown regional listing template: ${details.baseSlug}`);

  const { baseSlug, source, additionalSources, contactDetails, ...listing } = details;
  const contactOverrides = new Map((contactDetails ?? []).map(({ label, value }) => [label, value]));
  if (listing.languages?.length) {
    contactOverrides.set("Supported languages", listing.languages.join(", "));
  }
  const contact = unconfirmedContact(listing.coverage).map((item) => {
    if (item.label === "Source & verification") {
      return { ...item, value: `${source.label} • Confirm current availability and contact details` };
    }
    return { ...item, value: contactOverrides.get(item.label) ?? item.value };
  });

  return {
    ...base,
    ...listing,
    shortName: listing.name,
    description: listing.summary,
    regions: [listing.region],
    languages: listing.languages,
    remote: listing.remote ?? base.remote,
    sources: [source, ...(additionalSources ?? [])],
    contact,
    related: [baseSlug],
  };
}

const ewlaRegionalOffices = [
  { city: "Adama", region: "Oromia" },
  { city: "Hawassa", region: "Sidama" },
  { city: "Bahir Dar", region: "Amhara" },
  { city: "Gambella", region: "Gambela" },
  { city: "Asosa", region: "Benishangul-Gumuz" },
  { city: "Jijiga", region: "Somali" },
  { city: "Semera", region: "Afar" },
  { city: "Dire Dawa", region: "Dire Dawa" },
];

const ewlaOfficeSource = {
  label: "EWLA regional offices",
  href: "https://www.linkedin.com/company/ethiopian-women-lawyers-association-ewla",
};
const ewlaHotlineSource = {
  label: "EWLA 7711 hotline languages (UNFPA)",
  href: "https://ethiopia.unfpa.org/en/news/hotline-service-helping-gbv-survivors-seek-legal-aid-protection",
};

const regionalListings: Institution[] = [
  ...ewlaRegionalOffices.map(({ city, region }) => regionalListing({
    baseSlug: "ewla",
    slug: `ewla-${city.toLowerCase().replace(/\s+/g, "-")}`,
    name: `Ethiopian Women Lawyers Association (EWLA) — ${city} Office`,
    city,
    region,
    coverage: `${city}, ${region}`,
    summary: "Regional EWLA office offering legal aid and legal guidance to women and girls. Confirm local availability and contact arrangements before visiting.",
    services: [
      "Free legal advice and rights information for women",
      "Legal aid and representation support",
      "Guidance on legal procedures and protection pathways",
    ],
    status: "Regional office listed by EWLA • Local contact and availability not confirmed",
    source: ewlaOfficeSource,
    additionalSources: [ewlaHotlineSource],
    languages: ["Amharic", "Afaan Oromoo", "Tigrinya"],
    contactDetails: [
      { label: "Telephone / Hotline", value: "Toll-free GBV legal aid hotline: 7711" },
    ],
  })),
  regionalListing({
    baseSlug: "awsad",
    slug: "awsad-hawassa",
    name: "AWSAD Safe House — Hawassa",
    city: "Hawassa",
    region: "Sidama",
    coverage: "Hawassa, Sidama and surrounding areas • Shelter address confidential",
    summary: "Survivor-centered shelter and rehabilitation for women and children affected by gender-based violence.",
    services: [
      "Safe accommodation",
      "Medical, legal and psychosocial support",
      "Counselling, skills training and reintegration support",
    ],
    status: "Publicly documented in 2026 • Intake and current availability must be confirmed",
    source: {
      label: "AWSAD safe house in Hawassa (UNFPA, 2026)",
      href: "https://ethiopia.unfpa.org/en/news/safe-house-factory-floor-norway-sees-support-women-and-youth-hawassa",
    },
    additionalSources: [{
      label: "AWSAD safe house services (UNFPA, 2024)",
      href: "https://ethiopia.unfpa.org/en/news/high-level-delegation-visits-unfpa-supported-programme-interventions-sidama-region",
    }],
    contactDetails: [{ label: "Public office address", value: "Safehouse location confidential" }],
  }),
  regionalListing({
    baseSlug: "awsad",
    slug: "awsad-adama",
    name: "AWSAD Safe House — Adama",
    city: "Adama",
    region: "Oromia",
    coverage: "Adama, Oromia • Shelter address confidential",
    summary: "AWSAD shelter providing safe accommodation and survivor support, documented as part of its regional shelter network.",
    services: [
      "Safe accommodation",
      "Counselling and rehabilitation support",
      "Skills training and reintegration support",
    ],
    status: "Publicly documented in 2024 • Intake and current availability must be confirmed",
    source: {
      label: "AWSAD shelters in Adama and Kombolcha (UN Women, 2024)",
      href: "https://africa.unwomen.org/en/stories/interview/2024/11/addressing-the-huge-demand-for-services-by-survivors-of-violence-against-women-and-girls-in-ethiopia",
    },
    contactDetails: [{ label: "Public office address", value: "Safehouse location confidential" }],
  }),
  regionalListing({
    baseSlug: "awsad",
    slug: "awsad-kombolcha",
    name: "AWSAD Safe House — Kombolcha",
    city: "Kombolcha",
    region: "Amhara",
    coverage: "Kombolcha, Amhara • Shelter address confidential",
    summary: "Safe house for survivors of gender-based and conflict-related sexual violence, established with UN Women support.",
    services: [
      "Safe accommodation and survivor support",
      "Rehabilitation and reintegration services",
      "Economic opportunity and community-based support",
    ],
    status: "Launched in 2024 • Intake and current availability must be confirmed",
    source: {
      label: "Kombolcha shelter launch (United Nations Ethiopia, 2024)",
      href: "https://ethiopia.un.org/en/286852-un-women-partners-launch-shelters-gbvcrsv-survivors-amhara-tigray-regions",
    },
    contactDetails: [{ label: "Public office address", value: "Safehouse location confidential" }],
  }),
  regionalListing({
    baseSlug: "awsad",
    slug: "awsad-semera",
    name: "AWSAD Emergency Safe House — Semera",
    city: "Semera",
    region: "Afar",
    coverage: "Semera, Afar • Shelter address confidential",
    summary: "Emergency shelter established to provide protection, rehabilitation and reintegration support for women and girls affected by violence.",
    services: [
      "Safe accommodation and emergency protection",
      "Counselling and medical and legal care",
      "Rehabilitation and reintegration support",
    ],
    status: "Publicly documented in 2021 • Current operation and intake must be confirmed",
    source: {
      label: "Semera emergency shelter (United Nations Ethiopia, 2021)",
      href: "https://ethiopia.un.org/en/168752-un-women-supported-emergency-shelter-inaugurated-afar",
    },
    contactDetails: [{ label: "Public office address", value: "Safehouse location confidential" }],
  }),
  ...[
    { slug: "adama-one-stop", name: "Adama Hospital One-Stop Centre", city: "Adama", region: "Oromia" },
    { slug: "shashamane-one-stop", name: "Shashamane One-Stop Centre", city: "Shashamane", region: "Oromia" },
    { slug: "jimma-one-stop", name: "Jimma One-Stop Centre", city: "Jimma", region: "Oromia" },
  ].map(({ slug, name, city, region }) => regionalListing({
    baseSlug: "menelik-ii",
    slug,
    name,
    city,
    region,
    coverage: `${city}, ${region}`,
    summary: "One-Stop Centre documented by UNICEF as part of Oromia's integrated response services for survivors of sexual violence.",
    services: [
      "Medical and medico-legal services",
      "Psychosocial support and counselling",
      "Legal aid and referrals to other support services",
    ],
    status: "Documented by UNICEF in 2019 • Current availability and contacts not confirmed",
    source: {
      label: "Oromia One-Stop Centres (UNICEF Ethiopia, 2019)",
      href: "https://www.unicef.org/ethiopia/stories/providing-coordinated-response-survivors-sexual-violence-oromia-region",
    },
  })),
  regionalListing({
    baseSlug: "menelik-ii",
    slug: "dilla-one-stop",
    name: "Dilla University Referral Hospital One-Stop Centre",
    city: "Dilla",
    region: "South Ethiopia",
    coverage: "Dilla, South Ethiopia",
    summary: "Integrated One-Stop Centre providing medical, legal, counselling and protection services for survivors of gender-based violence.",
    services: [
      "Medico-legal care and medical treatment",
      "Counselling and psychosocial support",
      "Protection services and referrals",
    ],
    status: "Functioning when last documented in 2024 • Confirm current availability before visiting",
    source: {
      label: "Dilla One-Stop Centre (UNFPA Ethiopia, 2024)",
      href: "https://ethiopia.unfpa.org/en/news/joint-donor-mission-hawassa-and-dilla-strengthens-support-womens-and-youth-health-and",
    },
    additionalSources: [{
      label: "Dilla centre services (UNFPA Ethiopia, 2022)",
      href: "https://ethiopia.unfpa.org/en/news/gbv-survivors-receiving-integrated-response-services-part-unfpa-supported-programme",
    }],
  }),
  regionalListing({
    baseSlug: "menelik-ii",
    slug: "assosa-one-stop",
    name: "Assosa Hospital One-Stop Centre",
    city: "Asosa",
    region: "Benishangul-Gumuz",
    coverage: "Asosa, Benishangul-Gumuz",
    summary: "Integrated hospital-based One-Stop Centre supporting survivors of gender-based violence.",
    services: [
      "Health and psychosocial care",
      "Police and justice services",
      "Coordinated protection and support",
    ],
    status: "Documented by UNFPA in 2026 • Confirm current availability and contacts",
    source: {
      label: "Assosa Hospital One-Stop Centre (UNFPA Ethiopia, 2026)",
      href: "https://ethiopia.unfpa.org/en/news/canadas-support-strengthens-protection-and-economic-opportunities-women-benishangul-gumuz",
    },
  }),
  regionalListing({
    baseSlug: "menelik-ii",
    slug: "gambella-one-stop",
    name: "Gambella General Hospital One-Stop Centre",
    city: "Gambella",
    region: "Gambela",
    coverage: "Gambella",
    summary: "Integrated One-Stop Centre at Gambella General Hospital providing services to survivors of gender-based violence.",
    services: [
      "Medical care",
      "Psychosocial support",
      "Legal and protection services",
    ],
    status: "Inaugurated in 2025 • Confirm current availability and contacts",
    source: {
      label: "Gambella General Hospital One-Stop Centre (UNFPA Ethiopia, 2025)",
      href: "https://ethiopia.unfpa.org/en/news/high-level-donor-mission-highlights-critical-needs-and-progress-gambella",
    },
  }),
  regionalListing({
    baseSlug: "menelik-ii",
    slug: "wolaita-sodo-one-stop",
    name: "Wolaita Sodo University Hospital One-Stop Centre",
    city: "Wolaita Sodo",
    region: "South Ethiopia",
    coverage: "Wolaita Sodo, South Ethiopia",
    summary: "Integrated survivor-centered One-Stop Centre for gender-based violence cases.",
    services: ["Survivor-centered GBV care and coordinated support"],
    status: "Documented by UNFPA in 2025 • Confirm current availability and contacts",
    source: {
      label: "Wolaita Sodo University Hospital One-Stop Centre (UNFPA Ethiopia, 2025)",
      href: "https://ethiopia.unfpa.org/en/news/unfpa-strengthens-partnership-and-support-southern-ethiopia-region",
    },
  }),
  regionalListing({
    baseSlug: "menelik-ii",
    slug: "dessie-one-stop",
    name: "Dessie One-Stop Centre",
    city: "Dessie",
    region: "Amhara",
    coverage: "Dessie, Amhara",
    summary: "One-Stop Centre providing integrated services for survivors of gender-based violence.",
    services: [
      "Medical care",
      "Legal aid and psychosocial services",
      "Referrals to shelter and livelihood support",
    ],
    status: "Launched in 2022 • Confirm current availability and contacts",
    source: {
      label: "Dessie One-Stop Centre (ReliefWeb, 2022)",
      href: "https://reliefweb.int/report/ethiopia/government-ethiopia-and-unicef-inaugurate-one-stop-centre-which-provides-comprehensive-services-survivors-gender-based-violence",
    },
  }),
  regionalListing({
    baseSlug: "menelik-ii",
    slug: "dubti-one-stop",
    name: "Dubti General Hospital One-Stop Centre",
    city: "Dubti",
    region: "Afar",
    coverage: "Dubti, Afar",
    summary: "Hospital-based One-Stop Centre for survivors of sexual and gender-based violence.",
    services: [
      "Medical care",
      "Mental health and psychosocial support",
      "Legal assistance and referrals",
    ],
    status: "Documented by Amref in 2024 • Confirm current availability and contacts",
    source: {
      label: "Dubti One-Stop Centre (Amref Health Africa, 2024)",
      href: "https://amrefusa.org/field-updates/onestop-health-center/",
    },
  }),
  regionalListing({
    baseSlug: "menelik-ii",
    slug: "hawassa-child-protection-center",
    name: "Hawassa University Hospital One-Stop Child Protection Centre",
    city: "Hawassa",
    region: "Sidama",
    coverage: "Hawassa, Sidama",
    summary: "Hospital-based one-stop child protection centre providing support to children affected by abuse, including sexual abuse.",
    services: [
      "Medical care for abused children",
      "Psychosocial support",
      "Legal support and protection planning",
    ],
    status: "Documented in a 2025 study • Confirm current availability and contacts",
    source: {
      label: "Hawassa University Hospital child protection centre (2025 study)",
      href: "https://journals.innovareacademics.in/index.php/ijhs/article/view/53241",
    },
  }),
  regionalListing({
    baseSlug: "enws",
    slug: "wat-axum-shelter",
    name: "Women’s Association of Tigray (WAT) Shelter — Axum",
    city: "Axum",
    region: "Tigray",
    coverage: "Axum, Tigray • Shelter location confidential",
    summary: "Confidential shelter services for survivors of violence against women and girls, established by WAT with UN Women support.",
    services: [
      "Shelter for survivors of violence against women and girls",
      "Comprehensive survivor support through referral partners",
    ],
    status: "Launched in 2024 • Intake and current availability must be confirmed",
    source: {
      label: "WAT shelter in Axum (United Nations Ethiopia, 2024)",
      href: "https://ethiopia.un.org/en/286852-un-women-partners-launch-shelters-gbvcrsv-survivors-amhara-tigray-regions",
    },
    orgType: "Women’s rights and shelter organization",
    orgTypeDetail: "The Women’s Association of Tigray provides shelter services for survivors of violence against women and girls.",
    supports: ["shelter", "safety"],
    remote: false,
    contactDetails: [{ label: "Public office address", value: "Shelter location confidential" }],
  }),
  ...[
    { city: "Adama", region: "Oromia" },
    { city: "Harar", region: "Harari" },
    { city: "Mekelle", region: "Tigray" },
    { city: "Dessie", region: "Amhara" },
    { city: "Bahir Dar", region: "Amhara" },
    { city: "Hawassa", region: "Sidama" },
    { city: "Jimma", region: "Oromia" },
  ].map(({ city, region }) => regionalListing({
    baseSlug: "menelik-ii",
    slug: `fgae-${city.toLowerCase().replace(/\s+/g, "-")}`,
    name: `Family Guidance Association of Ethiopia (FGAE) — ${city} Clinic`,
    city,
    region,
    coverage: `${city}, ${region}`,
    summary: "FGAE clinic listed in its public clinic directory. The association lists sexual and reproductive health and GBV support among its services; confirm local availability before visiting.",
    services: [
      "Sexual and reproductive health services",
      "Gender-based violence support and referral",
      "Clinic-specific services and hours to be confirmed",
    ],
    status: "Clinic listed by FGAE • Local service availability and contact details not confirmed",
    source: {
      label: "FGAE clinic directory and services",
      href: "https://fgaeet.org/clinic/",
    },
    category: "Healthcare",
    orgType: "Sexual and reproductive health and GBV support clinic",
    orgTypeDetail: "FGAE provides sexual and reproductive health services, including gender-based violence support, through its clinic network.",
    supports: ["healthcare", "psychosocial"],
  })),
  regionalListing({
    baseSlug: "ewla",
    slug: "bahir-dar-university-legal-aid",
    name: "Bahir Dar University Free Legal Aid Center",
    city: "Bahir Dar",
    region: "Amhara",
    coverage: "Bahir Dar, Amhara",
    summary: "University legal aid center offering free legal support to people who cannot afford it, with women among the groups it serves.",
    services: [
      "Free legal aid for vulnerable groups",
      "Legal counselling and assistance",
      "Court-related legal support",
    ],
    status: "Listed by Bahir Dar University • Confirm current eligibility and availability",
    source: {
      label: "Bahir Dar University Free Legal Aid Center",
      href: "https://www.bdu.edu.et/law/node/243",
    },
    additionalSources: [{
      label: "Center information and location",
      href: "https://bdu.edu.et/node/181",
    }],
    orgType: "University legal aid center",
    orgTypeDetail: "Bahir Dar University School of Law provides legal aid as part of its community service mission, including to vulnerable women.",
    supports: ["legal"],
    remote: false,
  }),
  regionalListing({
    baseSlug: "awsad",
    slug: "agar-bahir-dar-rehabilitation",
    name: "Agar Ethiopia Rehabilitation Centers — Bahir Dar",
    city: "Bahir Dar",
    region: "Amhara",
    coverage: "Bahir Dar, Amhara",
    summary: "Agar Ethiopia operates rehabilitation centers in Bahir Dar and reports providing psychosocial services to survivors of violence.",
    services: [
      "Residential rehabilitation",
      "Psychosocial services for survivors of violence",
      "Reintegration support",
    ],
    status: "Location and services documented in 2021 • Confirm current availability and contacts",
    source: {
      label: "Agar Ethiopia achievements",
      href: "https://agarethiopia.org/our-achievements/",
    },
    additionalSources: [{
      label: "Agar Ethiopia organization profile",
      href: "https://agarethiopia.org/",
    }],
    orgType: "Rehabilitation and reintegration organization",
    orgTypeDetail: "Agar Ethiopia provides residential rehabilitation and reintegration services to survivors of violence and other vulnerable groups.",
    supports: ["psychosocial", "rehab", "shelter"],
  }),
];

export const institutions: Institution[] = [...baseInstitutions, ...regionalListings];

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

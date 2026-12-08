import type {
  EbookConfig,
  PageContent,
  ProductCategory,
  SiteSettings,
  SocialLinkItem,
  SupportedCurrency,
} from '../types/platform';

export const ASSET_IMAGES = {
  studioPortrait: '/assets/aistudio/update_to_a_very_fitted_1ce8e04f_2K_f5be6cf7.jpg',
  brandEmblem: '/assets/aistudio/update_to_a_very_fitted_1ce8e04f_2K_f5be6cf7.jpg',
  heroWorkspace: '/src/assets/images/hero_executive_workspace_1796429527286.jpg',
  neolifeShowcase: '/src/assets/images/neolife_botanical_showcase_1796429526917.jpg',
  ebookCover: '/src/assets/images/ebook_startup_cover_1796429527222.jpg',
  studioReel1: '/src/assets/images/studio74_visual_reel_1_1796429527612.jpg',
  studioReel2: '/src/assets/images/studio74_visual_reel_2_1796429528340.jpg',
  insightsCover: '/src/assets/images/insights_editorial_cover_1796429528243.jpg',
} as const;

export const DEFAULT_SOCIAL_LINKS: SocialLinkItem[] = [
  {
    id: 'whatsapp',
    platform: 'WhatsApp',
    label: 'WhatsApp Direct',
    url: '',
    isPlaceholder: true,
    visible: true,
  },
  {
    id: 'linkedin',
    platform: 'LinkedIn',
    label: 'LinkedIn Profile',
    url: '',
    isPlaceholder: true,
    visible: true,
  },
  {
    id: 'x',
    platform: 'X',
    label: 'X (Twitter)',
    url: '',
    isPlaceholder: true,
    visible: true,
  },
  {
    id: 'substack',
    platform: 'Substack',
    label: 'Substack Newsletter',
    url: '',
    isPlaceholder: true,
    visible: true,
  },
];

export const DEFAULT_PUBLIC_SETTINGS: SiteSettings = {
  scope: 'public',
  siteTitle: 'John Peter Pelumi',
  brandTagline: 'Entrepreneur & Freelancer',
  portraitUrl: '',
  portraitAlt: 'John Peter Pelumi — Entrepreneur & Freelancer studio portrait',
  contactEmail: '',
  whatsappNumber: '',
  whatsappMessage: 'Hello John Peter Pelumi, I visited your website and would like to connect.',
  neolifeShopUrl: '',
  neolifeRegisterUrl: '',
  studio74Url: 'https://74-studio.com',
  referenceCurrency: 'NGN',
  unlockDurationDays: 30,
  ga4MeasurementId: '',
  metaPixelId: '',
  googleAdsId: '',
  defaultSeoTitle: 'John Peter Pelumi – Entrepreneur & Freelancer',
  defaultSeoDescription:
    'Explore John Peter Pelumi’s personal brand, digital skills education, NeoLife product discovery, 74 Studio creative work, and free AI starter guide.',
  translationEnabled: false,
  socialLinksJson: JSON.stringify(DEFAULT_SOCIAL_LINKS),
};

export const DEFAULT_CATEGORIES: ProductCategory[] = [
  {
    id: 'health-wellness',
    name: 'Health & Wellness',
    slug: 'health-wellness',
    description: 'Everyday wellness formulas and cellular vitality essentials.',
    sortOrder: 1,
    published: true,
  },
  {
    id: 'nutrition',
    name: 'Nutrition',
    slug: 'nutrition',
    description: 'Whole-food nutritional supplements and daily foundation packs.',
    sortOrder: 2,
    published: true,
  },
  {
    id: 'home-care',
    name: 'Home Care',
    slug: 'home-care',
    description: 'Concentrated, biodegradable household care essentials.',
    sortOrder: 3,
    published: true,
  },
  {
    id: 'skincare',
    name: 'Skincare',
    slug: 'skincare',
    description: 'Botanical personal care and gentle daily skin nutrition.',
    sortOrder: 4,
    published: true,
  },
];

export const DEFAULT_CURRENCIES: SupportedCurrency[] = [
  { code: 'NGN', name: 'Nigerian Naira', symbol: '₦', enabled: true, sortOrder: 1 },
  { code: 'USD', name: 'US Dollar', symbol: '$', enabled: true, sortOrder: 2 },
  { code: 'GBP', name: 'British Pound', symbol: '£', enabled: true, sortOrder: 3 },
  { code: 'EUR', name: 'Euro', symbol: '€', enabled: true, sortOrder: 4 },
  { code: 'GHS', name: 'Ghanaian Cedi', symbol: '₵', enabled: true, sortOrder: 5 },
  { code: 'KES', name: 'Kenyan Shilling', symbol: 'KSh', enabled: true, sortOrder: 6 },
  { code: 'CAD', name: 'Canadian Dollar', symbol: 'CA$', enabled: true, sortOrder: 7 },
];

export const DEFAULT_EBOOK: EbookConfig = {
  id: 'student-digital-startup-pack',
  title: 'Student Digital Starter Pack',
  subtitle: "The Ultimate Beginner's Guide to AI, Digital Skills & Freelancing",
  description:
    'A concise 6-page starter guide (Version 1.0 — Free Edition) designed to move students, beginners, and aspiring freelancers past tutorial overwhelm with practical AI tools, a 5-part prompting formula, high-demand digital skills, lessons from three years of solo freelancing, and a 30-day action plan.',
  coverImage: ASSET_IMAGES.ebookCover,
  pdfFileName: 'Student_Digital_Starter_Pack_2026.pdf',
  sealedPdfUrl: '',
  pdfReady: false,
  topics: [
    'Chapter 1: The Future of Work — pairing your degree with 45 minutes a day of practical digital skills',
    'Chapter 2: 15 AI Tools Every Student Should Know — ChatGPT, Gemini, Claude, Perplexity, NotebookLM, Canva AI, Gamma, Grammarly, Copilot, Notion AI, ElevenLabs & CapCut AI',
    'Chapter 3: The 5-Part Prompt Formula — Role, Context, Task, Format, and Constraints for reliable AI output',
    'Chapter 4: Top Digital Skills Worth Learning — Graphic Design, Video Editing, Copywriting, Virtual Assistance, Data Analysis & UI/UX Design',
    'Chapters 5–7: From Solo Struggle to Guided Opportunity — avoiding freelancer burnout and understanding the FHG + NeoLife hybrid pillars',
    'Chapters 8–9: Your 30-Day Action Plan — Explore, Practice, Build, and Grow week by week with direct orientation access',
  ],
  published: true,
};

export const DEFAULT_PAGES: Record<string, PageContent> = {
  home: {
    id: 'home',
    slug: 'home',
    title: 'John Peter Pelumi',
    subtitle: 'Entrepreneur & Freelancer',
    published: true,
    sections: {
      heroStatement:
        'Building practical digital skills, honest entrepreneurship, and leadership pathways that help everyday people grow with clarity and discipline.',
      visionHeadline: 'Empowering people through skill, mentorship, and purposeful enterprise.',
      visionBody:
        'My long-term vision is to build an empire of young and ambitious people that empowers people, develops capable leaders, and contributes to reducing poverty and unemployment in Nigeria, across Africa, and globally.',
      aboutPreviewSummary:
        'I work at the intersection of freelancing, digital skills education, NeoLife product & business development, and creative production through 74 Studio.',
    },
  },
  about: {
    id: 'about',
    slug: 'about',
    title: 'About John Peter Pelumi',
    subtitle: 'Entrepreneur, Freelancer, and Creative Studio Founder',
    published: true,
    sections: {
      intro:
        'I am John Peter Pelumi—an entrepreneur, freelancer, and founder of 74 Studio. My work focuses on helping people develop practical digital capabilities, understand sustainable business models, and grow into disciplined, service-minded leaders.',
      vision:
        'To build an empire of young and ambitious people that empowers people, develops capable leaders, and contributes to reducing poverty and unemployment in Nigeria, Africa, and globally.',
      approach:
        'I believe real progress comes from consistent learning, honest mentorship, and practical execution—never from shortcuts or exaggerated promises.',
    },
  },
  'my-journey': {
    id: 'my-journey',
    slug: 'my-journey',
    title: 'My Journey',
    subtitle: 'Three years of trial, setbacks, mentorship, and personal growth.',
    published: true,
    sections: {
      earlyYears:
        'Before discovering my current business opportunity, I spent approximately three years trying to establish myself as an independent freelancer. During that period, I explored different online opportunities, invested in courses, struggled to achieve the progress I wanted, lacked consistent mentorship and guidance, and experienced financial setbacks through cryptocurrency and Ponzi schemes.',
      fhgDiscovery:
        'A colleague introduced me to an opportunity connected to Faith Heroic Generation (FHG). Initially, the opportunity sounded too good to be true. After learning more, I made a decision to join the system through my colleague. FHG created the system—and working inside that structured environment contributed meaningfully to my development in business, communication, confidence, leadership, and understanding of digital skills.',
      fhgSectionTitle: 'Organisational Context: Faith Heroic Generation (FHG)',
      fhgSectionBody:
        'Faith Heroic Generation (FHG) focuses on digital skills, freelancing, network marketing, youth empowerment, leadership, and personal development. Per FHG’s own published sources: FHG’s main website reports that it was founded in 2016, has reached all 36 Nigerian states, and has trained more than 10,000 young people; a separate FHG team website reports more than 50,000 active members. These figures are organisation-reported and have not been independently audited or verified.',
    },
  },
  'what-i-do': {
    id: 'what-i-do',
    slug: 'what-i-do',
    title: 'What I Do',
    subtitle: 'Two complementary pathways for practical skill-building and enterprise growth.',
    published: true,
    sections: {
      freelancingIntro:
        'Helping students, beginners, and aspiring professionals discover practical digital skills, understand the digital economy, package services responsibly, and explore online and offline client opportunities—without false guarantees.',
      networkMarketingIntro:
        'Guiding product customers and prospective partners through NeoLife wellness products, relationship-building, customer care, business education, team support, and personal leadership growth.',
    },
  },
  'business-opportunity': {
    id: 'business-opportunity',
    slug: 'business-opportunity',
    title: 'The NeoLife Business Opportunity',
    subtitle: 'A transparent look at product development, mentorship, and relationship-driven enterprise.',
    published: true,
    sections: {
      overview:
        'Independent NeoLife distributorship is built around genuine product knowledge, customer care, relationship-building, continuous business education, and supportive team leadership.',
      disclosure:
        'This website is an independent personal/distributor platform and is not the official NeoLife corporate website. Individual results depend entirely on personal effort, time, consistency, and market conditions. No earnings, commissions, or employment are guaranteed.',
    },
  },
  'privacy-policy': {
    id: 'privacy-policy',
    slug: 'privacy-policy',
    title: 'Privacy Policy',
    subtitle: 'How personal data is collected, used, and protected across this platform.',
    published: true,
    sections: {
      body: `1. Data Controller\nThis platform is operated as the personal brand and business website of John Peter Pelumi. Contact details can be updated directly via the Contact page.\n\n2. Information We Collect\nWhen you request the Student Digital Starter Pack eBook, unlock gated resources/articles, or submit a contact enquiry, we collect only the details you submit (such as your name, email address, optional WhatsApp number, enquiry category, and optional newsletter consent timestamp).\n\n3. Legal Basis & Privacy Standards\nWe process data respectfully in alignment with the Nigeria Data Protection Act (NDPA) and international privacy standards. Newsletter subscriptions require separate, explicit opt-in consent and are never bundled automatically with eBook downloads or content unlocks.\n\n4. Data Security & Retention\nLead and enquiry records are stored in access-controlled Firebase Firestore collections readable only by the authorized site administrator. Email-gated content access uses signed time-limited cookies/tokens (default 30 days) rather than creating unnecessary user accounts.\n\n5. Your Rights\nYou may request access, correction, or deletion of your contact details at any time by reaching out via the Contact page.`,
    },
  },
  terms: {
    id: 'terms',
    slug: 'terms',
    title: 'Terms of Use',
    subtitle: 'Clear expectations for educational content, products, and third-party links.',
    published: true,
    sections: {
      body: `1. Independent Platform Disclosure\nThis website is an independent personal platform for John Peter Pelumi. It is not the official corporate website of NeoLife International or Faith Heroic Generation (FHG).\n\n2. No Income or Employment Guarantees\nEducational guides, freelancing mentorship, eBooks, and business opportunity information are provided for learning and informational purposes only. Neither digital skills learning nor NeoLife distributorship guarantees employment, client income, or financial returns.\n\n3. Product Information & Health Disclaimer\nNeoLife product listings on this website are for product discovery and link to the owner’s approved NeoLife shop URL. Nothing on this site constitutes medical advice or claims to diagnose, treat, cure, or prevent any disease.\n\n4. Currency Conversions\nNigerian Naira (NGN) serves as the reference currency where prices are listed. Converted currencies are indicative estimates based on retrieved exchange rates and are not binding checkout quotes.\n\n5. External Links\nLinks to NeoLife personal shop/registration portals and 74 Studio (https://74-studio.com) direct to external websites governed by their respective terms.`,
    },
  },
  'cookie-policy': {
    id: 'cookie-policy',
    slug: 'cookie-policy',
    title: 'Cookie Policy',
    subtitle: 'Essential session cookies, preference storage, and optional analytics consent.',
    published: true,
    sections: {
      body: `1. Essential Cookies & Storage\nWe store strictly necessary preferences—such as your light/dark theme choice, selected display language, selected currency, and signed gated-content access cookie—so the platform works reliably.\n\n2. Optional Analytics & Advertising Cookies\nGoogle Analytics 4 (GA4), Google Ads, and Meta Pixel tags remain inactive until you explicitly grant analytics/marketing consent via the cookie preference banner.\n\n3. Managing Preferences\nYou can update or withdraw your cookie consent at any time using the "Cookie Preferences" control in the website footer.`,
    },
  },
};

export const CORE_VALUES = [
  { name: 'Integrity', detail: 'Honest representation without inflated claims or hidden agendas.' },
  { name: 'Honesty', detail: 'Clear disclosures on business expectations, pricing, and outcomes.' },
  { name: 'Growth', detail: 'Continuous skill development through study and real-world practice.' },
  { name: 'Leadership', detail: 'Developing capable, accountable people who lift others forward.' },
  { name: 'Creativity', detail: 'Original visual storytelling and modern digital execution.' },
  { name: 'Discipline', detail: 'Consistent daily habits over short-lived hype.' },
  { name: 'Empowerment', detail: 'Equipping individuals with practical tools for self-reliance.' },
  { name: 'Helping Others', detail: 'Sharing hard-won lessons so beginners avoid costly pitfalls.' },
] as const;

export const PERSONAL_GROWTH_EXPERIENCES = [
  'Previously being naturally shy in social and professional settings',
  'Finding one-on-one conversations difficult when starting out',
  'Initially lacking confidence when speaking to groups',
  'Developing clearer, more composed communication and personal confidence',
  'Deepening practical understanding of business and entrepreneurship',
  'Developing leadership and mentoring abilities through real team collaboration',
  'Expanding applied knowledge of freelancing and digital skills',
  'Cultivating a more disciplined mindset and clearer long-term vision',
] as const;

export const VERIFIED_ACHIEVEMENTS = [
  'Trained dozens of people in the business',
  'Helped team members get started and make steady progress',
  'Delivered hundreds of freelancing projects across client engagements',
  'Currently runs 74 Studio, an independent creative visual studio',
  'Participated in numerous training and mentoring sessions',
] as const;

export const STUDIO74_SERVICES = [
  'AI-assisted music videos',
  '2D animation',
  '3D music videos',
  'Short-form video editing',
  'UGC and product advertisements',
  'Album cover artwork',
  'Music release promotional content',
] as const;

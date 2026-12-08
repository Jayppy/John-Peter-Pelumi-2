export const ENGLISH_STRINGS = {
  'nav.home': 'Home',
  'nav.about': 'About',
  'nav.whatIDo': 'What I Do',
  'nav.howItWorks': 'How It Works',
  'nav.organization': 'Organization',
  'nav.books': 'Books & Resources',
  'nav.myJourney': 'My Journey',
  'nav.products': 'Shop Products',
  'nav.ebook': 'Free AI eBook',
  'nav.contact': 'Contact',
  'nav.more': 'Explore',
  'nav.businessOpportunity': 'Business Opportunity',
  'nav.creativeWork': '74 Studio Work',
  'nav.resources': 'Resources Library',
  'nav.insights': 'Insights & Blog',
  'nav.admin': 'Admin Console',

  'hero.kicker': 'Entrepreneur, Mentor & Studio Founder',
  'hero.ctaPrimary': 'See How It Works',
  'hero.ctaSecondary': 'Explore What I Do',
  'hero.portraitPlaceholderTitle': 'Portrait Slot Ready',
  'hero.portraitPlaceholderHint': 'Authentic portrait to be uploaded by John Peter Pelumi via Admin Settings.',

  'about.title': 'About John Peter Pelumi',
  'about.readMore': 'Read Full Story',

  'whatIDo.title': 'Two Complementary Pathways',
  'whatIDo.pathwayA.title': 'Freelancing & Digital Skills',
  'whatIDo.pathwayB.title': 'Network Marketing & Business Development',
  'whatIDo.enquireMentorship': 'Enquire About Learning',
  'whatIDo.discoverProducts': 'Explore NeoLife Products',
  'whatIDo.learnOpportunity': 'Explore Business Opportunity',

  'products.title': 'NeoLife Product Discovery',
  'products.subtitle': 'Wellness, whole-food nutrition, home care, and skincare essentials.',
  'products.shopNow': 'Shop Now',
  'products.viewDetails': 'View Product Details',
  'products.indicativeNote': 'Indicative conversion from NGN reference price',
  'products.ratesUpdated': 'Rates updated',
  'products.complianceNote': 'Independent personal/distributor website — not the official NeoLife corporate website. No medical or disease-treatment claims are made.',
  'products.emptyCatalog': 'Product entries are ready to be populated from the Admin Product Manager without fabricated prices.',

  'creative.title': 'Explore My Creative & Digital Work',
  'creative.ctaExplore': 'Explore 74 Studio',
  'creative.viewProject': 'View Project',

  'ebook.title': 'Student Digital Starter Pack',
  'ebook.cta': 'Get the Free eBook',
  'ebook.submit': 'Request eBook by Email',
  'ebook.newsletterLabel': 'Optional: Also subscribe me to occasional educational updates and resources from John Peter Pelumi.',

  'gating.title': 'Unlock Full Access for 30 Days',
  'gating.whyEmail': 'Why we ask for your email: Entering your name and email once grants your browser 30-day access to all articles and downloadable guides without creating a password or account.',
  'gating.unlockBtn': 'Unlock Content',

  'contact.title': 'Contact & Enquiries',
  'contact.submit': 'Send Enquiry',
  'contact.success': 'Thank you. Your enquiry has been recorded safely.',
  'contact.whatsappLabel': 'Chat on WhatsApp',

  'cookie.title': 'Privacy & Cookie Preferences',
  'cookie.description': 'We use essential storage for theme, language, currency, and gated content access. Optional analytics (GA4 / advertising pixels) only run with your consent.',
  'cookie.acceptAll': 'Accept Analytics',
  'cookie.essentialOnly': 'Essential Only',
  'cookie.manage': 'Cookie Preferences',

  'footer.legal': 'Legal & Disclosures',
  'footer.rights': 'All rights reserved.',

  'validation.required': 'This field is required.',
  'validation.email': 'Please enter a valid email address.',
  'validation.messageShort': 'Please enter at least 5 characters.',
} as const;

export type TranslationKey = keyof typeof ENGLISH_STRINGS;

export const INITIAL_LANGUAGE_OPTIONS = [
  { code: 'en', name: 'English', nativeName: 'English' },
  { code: 'fr', name: 'French', nativeName: 'Français' },
  { code: 'es', name: 'Spanish', nativeName: 'Español' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português' },
  { code: 'yo', name: 'Yoruba', nativeName: 'Yorùbá' },
  { code: 'ig', name: 'Igbo', nativeName: 'Igbo' },
  { code: 'ha', name: 'Hausa', nativeName: 'Hausa' },
] as const;

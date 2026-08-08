/**
 * Typed UI dictionaries. Arabic is the default language (locked decision).
 * Keys are authored once in `en`; `ar` must satisfy the same shape.
 * App display name stays Latin "MedLab" in both (locked decision).
 */
export const dict = {
  en: {
    appName: 'MedLab',
    tagline: 'Lab results, done right',
    heroTitle: 'Medical analysis results for modern clinics',
    heroSub:
      'Enter blood, urine and panel results, flag abnormal values against age- and sex-specific reference ranges, and export professional PDF reports.',
    loginCta: 'Doctor sign in',
    featuresTitle: 'Built for the lab workflow',
    feat1Title: 'Simple & complex panels',
    feat1Body: 'Single tests like glucose, or full panels like CBC and urinalysis.',
    feat2Title: 'Smart flagging',
    feat2Body: 'Reference ranges by age and sex, with distinct critical-value alerts.',
    feat3Title: 'PDF reports',
    feat3Body: 'Bilingual Arabic-English reports, generated securely on the server.',
    switchLang: 'العربية',
    onboardingTitle: 'Complete your clinic profile',
    onboardingSub: 'One-time setup for your account',
    clinicName: 'Clinic name',
    licenseNo: 'License number (optional)',
    saving: 'Saving…',
    saveContinue: 'Save and continue',
    dashboardTitle: 'Dashboard',
    signedInAs: 'Signed in as',
    logout: 'Sign out',
  },
  ar: {
    appName: 'MedLab',
    tagline: 'نتائج المختبر، بشكل صحيح',
    heroTitle: 'نتائج التحاليل الطبية للعيادات الحديثة',
    heroSub:
      'أدخل نتائج تحاليل الدم والبول واللوحات المركّبة، مع تمييز القيم غير الطبيعية مقابل النطاقات المرجعية حسب العمر والجنس، وصدّر تقارير PDF احترافية.',
    loginCta: 'تسجيل دخول الطبيب',
    featuresTitle: 'مصمَّم لسير عمل المختبر',
    feat1Title: 'تحاليل بسيطة ومركّبة',
    feat1Body: 'تحاليل مفردة كالجلوكوز، أو لوحات كاملة كصورة الدم الشاملة وتحليل البول.',
    feat2Title: 'تمييز ذكي للقيم',
    feat2Body: 'نطاقات مرجعية حسب العمر والجنس، مع تنبيهات مميّزة للقيم الحرجة.',
    feat3Title: 'تقارير PDF',
    feat3Body: 'تقارير ثنائية اللغة بالعربية والإنجليزية، تُنشأ بأمان على الخادم.',
    switchLang: 'English',
    onboardingTitle: 'أكمل ملف عيادتك',
    onboardingSub: 'إعداد لمرة واحدة لحسابك',
    clinicName: 'اسم العيادة',
    licenseNo: 'رقم الترخيص (اختياري)',
    saving: 'جارٍ الحفظ…',
    saveContinue: 'حفظ ومتابعة',
    dashboardTitle: 'لوحة التحكم',
    signedInAs: 'مسجَّل باسم',
    logout: 'تسجيل الخروج',
  },
} as const

export type Lang = keyof typeof dict
export type DictKey = keyof (typeof dict)['en']

export const langs = Object.keys(dict) as Lang[]
export const defaultLang: Lang = 'ar'

export const dirOf = (lang: Lang): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr')

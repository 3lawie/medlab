/**
 * Seeded test catalog — simple + panel tests.
 * LOINC codes keyed per component (best-effort mapping from NLM/loinc.org).
 * Ranges: Merck Manual-shaped adult values, age/sex variants where clinically
 * standard; critical limits Labcorp-shaped. Portfolio scope — a real lab must
 * verify every range against its own assay before clinical use.
 */

export interface RangeSeed {
  sex?: 'male' | 'female'
  ageMin?: number
  ageMax?: number
  low?: string
  high?: string
  critLow?: string
  critHigh?: string
  normalText?: string
}

export interface ComponentSeed {
  code: string // slug inside the panel: 'HGB' → id 'CBC:HGB'
  loinc?: string
  en: string
  ar: string
  unit: string
  kind?: 'numeric' | 'qualitative'
  ranges: RangeSeed[]
}

export interface PanelSeed {
  code: string // panel id: 'CBC'
  en: string
  ar: string
  category: 'Hematology' | 'Chemistry' | 'Endocrinology' | 'Urinalysis' | 'Lipids'
  kind: 'simple' | 'panel'
  components: ComponentSeed[]
}

export const catalog: PanelSeed[] = [
  // ── Simple tests ─────────────────────────────────────────
  {
    code: 'GLU_F',
    en: 'Fasting Glucose',
    ar: 'الجلوكوز (صائم)',
    category: 'Chemistry',
    kind: 'simple',
    components: [
      {
        code: 'GLU', loinc: '1558-6', en: 'Glucose (Fasting)', ar: 'الجلوكوز (صائم)', unit: 'mg/dL',
        ranges: [{ low: '70', high: '99', critLow: '50', critHigh: '400' }],
      },
    ],
  },
  {
    code: 'GLU_R',
    en: 'Random Glucose',
    ar: 'الجلوكوز (عشوائي)',
    category: 'Chemistry',
    kind: 'simple',
    components: [
      {
        code: 'GLU', loinc: '2339-0', en: 'Glucose (Random)', ar: 'الجلوكوز (عشوائي)', unit: 'mg/dL',
        ranges: [{ low: '70', high: '140', critLow: '50', critHigh: '400' }],
      },
    ],
  },
  {
    code: 'HBA1C',
    en: 'Glycated Hemoglobin (HbA1c)',
    ar: 'الهيموغلوبين السكري (HbA1c)',
    category: 'Chemistry',
    kind: 'simple',
    components: [
      {
        code: 'A1C', loinc: '4548-4', en: 'Hemoglobin A1c', ar: 'الهيموغلوبين السكري', unit: '%',
        ranges: [{ low: '4.0', high: '5.6' }],
      },
    ],
  },

  // ── Panels ───────────────────────────────────────────────
  {
    code: 'CBC',
    en: 'Complete Blood Count',
    ar: 'صورة الدم الشاملة',
    category: 'Hematology',
    kind: 'panel',
    components: [
      {
        code: 'WBC', loinc: '6690-2', en: 'White Blood Cells (WBC)', ar: 'كريات الدم البيضاء', unit: '10^3/µL',
        ranges: [
          { ageMax: 12, low: '5.5', high: '15.5' }, // child band
          { ageMin: 12, low: '3.4', high: '9.6' }, // adult fallback
        ],
      },
      {
        code: 'RBC', loinc: '789-8', en: 'Red Blood Cells (RBC)', ar: 'كريات الدم الحمراء', unit: '10^6/µL',
        ranges: [
          { sex: 'male', low: '4.35', high: '5.65' },
          { sex: 'female', low: '3.92', high: '5.13' },
        ],
      },
      {
        code: 'HGB', loinc: '718-7', en: 'Hemoglobin (Hgb)', ar: 'الهيموغلوبين', unit: 'g/dL',
        ranges: [
          { sex: 'male', low: '13.2', high: '16.6', critLow: '7', critHigh: '20' },
          { sex: 'female', low: '11.6', high: '15.0', critLow: '7', critHigh: '20' },
        ],
      },
      {
        code: 'HCT', loinc: '4544-3', en: 'Hematocrit (Hct)', ar: 'الهيماتوكريت', unit: '%',
        ranges: [
          { sex: 'male', low: '38.3', high: '48.6' },
          { sex: 'female', low: '35.5', high: '44.9' },
        ],
      },
      {
        code: 'MCV', loinc: '787-2', en: 'Mean Corpuscular Volume (MCV)', ar: 'متوسط حجم الكرية', unit: 'fL',
        ranges: [{ low: '80', high: '96' }],
      },
      {
        code: 'MCH', loinc: '785-6', en: 'Mean Corpuscular Hemoglobin (MCH)', ar: 'متوسط هيموغلوبين الكرية', unit: 'pg',
        ranges: [{ low: '27.5', high: '33.2' }],
      },
      {
        code: 'MCHC', loinc: '786-4', en: 'Mean Corpuscular Hb Concentration (MCHC)', ar: 'تركيز الهيموغلوبين في الكرية', unit: 'g/dL',
        ranges: [{ low: '33.4', high: '35.5' }],
      },
      {
        code: 'PLT', loinc: '777-3', en: 'Platelets', ar: 'الصفائح الدموية', unit: '10^3/µL',
        ranges: [{ low: '150', high: '450', critLow: '50', critHigh: '1000' }],
      },
      {
        code: 'NEUT', loinc: '770-8', en: 'Neutrophils', ar: 'العدلات', unit: '%',
        ranges: [{ low: '40', high: '74' }],
      },
      {
        code: 'LYMPH', loinc: '736-9', en: 'Lymphocytes', ar: 'اللمفاويات', unit: '%',
        ranges: [{ low: '14', high: '46' }],
      },
      {
        code: 'MONO', loinc: '5905-5', en: 'Monocytes', ar: 'الوحيدات', unit: '%',
        ranges: [{ low: '4', high: '13' }],
      },
      {
        code: 'EOS', loinc: '713-8', en: 'Eosinophils', ar: 'الحمضات', unit: '%',
        ranges: [{ low: '0', high: '7' }],
      },
    ],
  },

  {
    code: 'URINE',
    en: 'Complete Urinalysis',
    ar: 'تحليل البول الكامل',
    category: 'Urinalysis',
    kind: 'panel',
    components: [
      {
        code: 'COLOR', loinc: '5778-6', en: 'Color', ar: 'اللون', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Yellow' }],
      },
      {
        code: 'CLARITY', loinc: '5767-9', en: 'Clarity', ar: 'الصفاء', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Clear' }],
      },
      {
        code: 'PH', loinc: '2756-5', en: 'pH', ar: 'الأس الهيدروجيني', unit: '',
        ranges: [{ low: '4.5', high: '8.0' }],
      },
      {
        code: 'SG', loinc: '2965-2', en: 'Specific Gravity', ar: 'الكثافة النوعية', unit: '',
        ranges: [{ low: '1.005', high: '1.030' }],
      },
      {
        code: 'PROTEIN', loinc: '2888-6', en: 'Protein', ar: 'البروتين', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Negative' }],
      },
      {
        code: 'GLUCOSE', loinc: '2349-9', en: 'Glucose', ar: 'الجلوكوز', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Negative' }],
      },
      {
        code: 'KETONES', loinc: '2514-8', en: 'Ketones', ar: 'الكيتونات', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Negative' }],
      },
      {
        code: 'NITRITE', loinc: '5802-4', en: 'Nitrite', ar: 'النتريت', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Negative' }],
      },
      {
        code: 'LE', loinc: '5799-2', en: 'Leukocyte Esterase', ar: 'إستراز الكريات البيض', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Negative' }],
      },
      {
        code: 'BLOOD', loinc: '5794-3', en: 'Blood (Occult)', ar: 'الدم الخفي', unit: '', kind: 'qualitative',
        ranges: [{ normalText: 'Negative' }],
      },
    ],
  },

  {
    code: 'LIPID',
    en: 'Lipid Panel',
    ar: 'لوحة الدهون',
    category: 'Lipids',
    kind: 'panel',
    components: [
      {
        code: 'CHOL', loinc: '2093-3', en: 'Total Cholesterol', ar: 'الكولسترول الكلي', unit: 'mg/dL',
        ranges: [{ high: '200' }],
      },
      {
        code: 'TRIG', loinc: '2571-8', en: 'Triglycerides', ar: 'الدهون الثلاثية', unit: 'mg/dL',
        ranges: [{ high: '150' }],
      },
      {
        code: 'HDL', loinc: '2085-9', en: 'HDL Cholesterol', ar: 'الكولسترول الحميد (HDL)', unit: 'mg/dL',
        ranges: [{ low: '40' }],
      },
      {
        code: 'LDL', loinc: '2089-1', en: 'LDL Cholesterol', ar: 'الكولسترول الضار (LDL)', unit: 'mg/dL',
        ranges: [{ high: '100' }],
      },
    ],
  },

  {
    code: 'BMP',
    en: 'Basic Metabolic Panel',
    ar: 'لوحة الاستقلاب الأساسية',
    category: 'Chemistry',
    kind: 'panel',
    components: [
      {
        code: 'NA', loinc: '2951-2', en: 'Sodium', ar: 'الصوديوم', unit: 'mmol/L',
        ranges: [{ low: '136', high: '145', critLow: '120', critHigh: '160' }],
      },
      {
        code: 'K', loinc: '2823-3', en: 'Potassium', ar: 'البوتاسيوم', unit: 'mmol/L',
        ranges: [{ low: '3.5', high: '5.1', critLow: '2.8', critHigh: '6.0' }],
      },
      {
        code: 'CL', loinc: '2075-0', en: 'Chloride', ar: 'الكلوريد', unit: 'mmol/L',
        ranges: [{ low: '98', high: '107' }],
      },
      {
        code: 'CO2', loinc: '2028-9', en: 'Bicarbonate (CO2)', ar: 'البيكربونات', unit: 'mmol/L',
        ranges: [{ low: '23', high: '29' }],
      },
      {
        code: 'BUN', loinc: '3094-0', en: 'Blood Urea Nitrogen (BUN)', ar: 'نيتروجين يوريا الدم', unit: 'mg/dL',
        ranges: [{ low: '6', high: '20' }],
      },
      {
        code: 'CREA', loinc: '2160-0', en: 'Creatinine', ar: 'الكرياتينين', unit: 'mg/dL',
        ranges: [
          { sex: 'male', low: '0.74', high: '1.35' },
          { sex: 'female', low: '0.59', high: '1.04' },
        ],
      },
      {
        code: 'CA', loinc: '17861-6', en: 'Calcium', ar: 'الكالسيوم', unit: 'mg/dL',
        ranges: [{ low: '8.7', high: '10.2' }],
      },
      {
        code: 'GLU', loinc: '2339-0', en: 'Glucose', ar: 'الجلوكوز', unit: 'mg/dL',
        ranges: [{ low: '70', high: '99', critLow: '50', critHigh: '400' }],
      },
    ],
  },

  {
    code: 'LFT',
    en: 'Liver Function Tests',
    ar: 'وظائف الكبد',
    category: 'Chemistry',
    kind: 'panel',
    components: [
      {
        code: 'ALT', loinc: '1742-6', en: 'Alanine Aminotransferase (ALT)', ar: 'ألانين أمينوترانسفيراز (ALT)', unit: 'U/L',
        ranges: [{ low: '7', high: '56' }],
      },
      {
        code: 'AST', loinc: '1920-8', en: 'Aspartate Aminotransferase (AST)', ar: 'أسبارتات أمينوترانسفيراز (AST)', unit: 'U/L',
        ranges: [{ low: '10', high: '40' }],
      },
      {
        code: 'ALP', loinc: '6768-6', en: 'Alkaline Phosphatase (ALP)', ar: 'الفوسفاتاز القلوي (ALP)', unit: 'U/L',
        ranges: [{ low: '40', high: '129' }],
      },
      {
        code: 'TBILI', loinc: '1975-2', en: 'Total Bilirubin', ar: 'البيليروبين الكلي', unit: 'mg/dL',
        ranges: [{ low: '0.1', high: '1.2' }],
      },
      {
        code: 'ALB', loinc: '1751-7', en: 'Albumin', ar: 'الألبومين', unit: 'g/dL',
        ranges: [{ low: '3.5', high: '5.0' }],
      },
      {
        code: 'TP', loinc: '2885-2', en: 'Total Protein', ar: 'البروتين الكلي', unit: 'g/dL',
        ranges: [{ low: '6.4', high: '8.3' }],
      },
      {
        code: 'GGT', loinc: '2324-2', en: 'Gamma-Glutamyl Transferase (GGT)', ar: 'غاما غلوتاميل ترانسفيراز (GGT)', unit: 'U/L',
        ranges: [
          { sex: 'male', low: '8', high: '61' },
          { sex: 'female', low: '5', high: '36' },
        ],
      },
    ],
  },

  {
    code: 'THYROID',
    en: 'Thyroid Panel',
    ar: 'لوحة الغدة الدرقية',
    category: 'Endocrinology',
    kind: 'panel',
    components: [
      {
        code: 'TSH', loinc: '3016-3', en: 'Thyroid Stimulating Hormone (TSH)', ar: 'الهرمون المنبه للدرقية (TSH)', unit: 'µIU/mL',
        ranges: [{ low: '0.45', high: '4.5' }],
      },
      {
        code: 'FT4', loinc: '3024-7', en: 'Free Thyroxine (FT4)', ar: 'الثيروكسين الحر (FT4)', unit: 'ng/dL',
        ranges: [{ low: '0.82', high: '1.77' }],
      },
      {
        code: 'FT3', loinc: '3051-0', en: 'Free Triiodothyronine (FT3)', ar: 'ثلاثي يود الثيرونين الحر (FT3)', unit: 'pg/mL',
        ranges: [{ low: '2.0', high: '4.4' }],
      },
    ],
  },
]

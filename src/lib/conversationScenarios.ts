export type ScenarioId = 'cafe' | 'phone' | 'intro'

export type Scenario = {
  id: ScenarioId
  title: string
  blurb: string
  lang: 'he-IL' | 'en-US'
  /** Opening line spoken by the AI partner. */
  opening: string
  /** Follow-up prompts after each user turn (cycled / picked). */
  prompts: string[]
  /** Soft closing when the session ends. */
  closing: string
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'cafe',
    title: 'הזמנה בבית קפה',
    blurb: 'שיחה קצרה עם בר־מיסטה — נשימה רכה לפני כל תשובה.',
    lang: 'he-IL',
    opening: 'שלום! מה תרצה להזמין היום?',
    prompts: [
      'מעולה. תרצה את זה לכאן או לקחת?',
      'יש העדפה לחלב? רגיל, שקדים או שיבולת שועל?',
      'רוצה גם משהו לאכול עם זה?',
      'בסדר גמור. איך לשלם — מזומן או כרטיס?',
    ],
    closing: 'תודה! ההזמנה בדרך. תרגול נחמד — שמור על הנשימה הרכה גם בחוץ.',
  },
  {
    id: 'phone',
    title: 'שיחת טלפון',
    blurb: 'מענה לשיחה פשוטה — קצב רגוע ובדיבור ברור.',
    lang: 'he-IL',
    opening: 'היי, מדברת נועה מהמרפאה. אפשר לדבר רגע?',
    prompts: [
      'רציתי לתאם תור. איזה יום נוח לך השבוע?',
      'בוקר או אחר הצהריים?',
      'אוקיי. אפשר מספר טלפון לחזרה?',
      'תודה רבה. משהו נוסף שחשוב לי לדעת?',
    ],
    closing: 'מעולה, רשמתי. תודה על השיחה — המשך יום רגוע.',
  },
  {
    id: 'intro',
    title: 'היכרות קצרה',
    blurb: 'להציג את עצמך בנחת — דיקציה ונשימה לפני המילים.',
    lang: 'he-IL',
    opening: 'נעים מאוד! ספר לי קצת על עצמך — מי אתה ומה אתה אוהב לעשות?',
    prompts: [
      'יפה. מה אתה עושה בימים אלה?',
      'יש משהו שאתה מתרגל כדי להרגיש יותר בנוח בדיבור?',
      'אם היית ממליץ לחבר אחד טיפ קטן לשיחה, מה היית אומר?',
      'תודה ששיתפת. רוצה להוסיף עוד משפט אחד?',
    ],
    closing: 'תודה על ההיכרות. שמרת על קצב נעים — זה בדיוק מה ש־Flowy מחפש.',
  },
]

export function getScenario(id: ScenarioId): Scenario {
  return SCENARIOS.find((s) => s.id === id) ?? SCENARIOS[0]!
}

/** Pick the next partner line from the scenario, lightly reacting to the user text. */
export function nextPartnerLine(
  scenario: Scenario,
  turnIndex: number,
  userText: string,
): string {
  const text = userText.trim()
  if (!text) {
    return 'לא שמעתי טוב — אפשר לחזור על זה בנחת?'
  }

  const lower = text.toLowerCase()
  if (scenario.id === 'cafe') {
    if (/תה|קפה|לאטה|אספרסו|שוקו|מים/.test(lower) && turnIndex === 0) {
      return 'נשמע טעים. לכאן או לקחת?'
    }
  }
  if (scenario.id === 'phone') {
    if (/כן|בטח|אפשר|אוקיי|ok/.test(lower) && turnIndex === 0) {
      return 'מעולה. איזה יום בשבוע נוח לך?'
    }
  }

  const prompts = scenario.prompts
  if (turnIndex >= prompts.length) return scenario.closing
  return prompts[turnIndex]!
}

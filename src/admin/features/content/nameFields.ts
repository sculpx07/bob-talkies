/*
 * The names a new celebration asks when booking, suggested from its label and slug while staff
 * type them (Website content → Celebrations → Add). Same rules as bob-admin
 * src/constants/content.js defaultNameFields: keep the two in step.
 */

const COUPLE = ['Partner 1', 'Partner 2']
const WEDDING = ['Bride', 'Groom']

/** Exact slugs first (bob-admin DEFAULT_NAME_FIELDS). */
const KNOWN: Record<string, string[]> = {
  birthday: ['Birthday person'],
  'cradle-ceremony': ['Baby'],
  'baby-shower': ['Mom to be'],
  'mom-to-be': ['Mom to be'],
  'dad-to-be': ['Dad to be'],
  anniversary: COUPLE,
  engagement: COUPLE,
  'couple-date': COUPLE,
  'date-night': COUPLE,
  'bride-to-be': ['Bride'],
  'groom-to-be': ['Groom'],
  mehendi: ['Bride'],
  sangeeth: WEDDING,
  marriage: WEDDING,
  reception: WEDDING,
  'half-saree': ['Special person'],
  proposal: ['Your name', 'Special person'],
  farewells: ['Person'],
  'kitty-party': ['Host'],
  friends: ['Group'],
  sports: ['Player or team'],
  'school-annual-day': ['School'],
  'corporate-meetings': ['Company or team'],
}

/** Kinds of event, matched at the start of a word in the label or slug; first match wins. */
const RULES: Array<[RegExp, string[]]> = [
  [/\b(sangeet|marriage|wedding|reception|haldi)/, WEDDING],
  [/\bpropos/, ['Your name', 'Special person']],
  [/\b(anniversar|couple|date|engage|love|valentine|honeymoon|romantic)/, COUPLE],
  [/\b(bride|mehendi|mehndi)/, ['Bride']],
  [/\bgroom/, ['Groom']],
  [/\b(baby[-\s]?shower|mom[-\s]?to[-\s]?be|godh|seemantham)/, ['Mom to be']],
  [/\bdad[-\s]?to[-\s]?be/, ['Dad to be']],
  [/\b(cradle|naming|naamkaran|baby)/, ['Baby']],
  [/\b(birthday|bday)/, ['Birthday person']],
]

/** e.g. ("anniversary-celebration", "Anniversary Celebration") -> ["Partner 1", "Partner 2"] */
export function suggestNameFields(slug: string, label: string): string[] {
  if (KNOWN[slug]) return KNOWN[slug]
  const text = `${slug} ${label}`.toLowerCase()
  return RULES.find(([re]) => re.test(text))?.[1] ?? ['Name']
}

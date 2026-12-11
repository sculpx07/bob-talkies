/*
 * The home page's "Every Experience" and "Personalise Your Surprise" sections and its
 * "Real Moments, Real Memories" photo strip, managed in
 * Admin → Website content (bob-admin GET /public/home-sections and /public/surprise-ideas).
 */

/** A card of an experience tab: a celebration, booked at /book?occasion=<slug>. */
export interface ExperienceEvent {
  label: string
  /** the celebration's slug */
  slug: string
  /** lucide icon name (src/lib/experienceIcons.ts) */
  icon: string
  img: string
  desc: string
  tag?: string
}

/** A tab of "Every Experience". */
export interface ExperienceCategory {
  id: string
  label: string
  icon: string
  headline: string
  sub: string
  /** used when a card picture fails to load */
  img: string
  /** glow colour, e.g. "#f472b6" */
  glow: string
  events: ExperienceEvent[]
}

/** A personalised surprise: a home carousel card and a /personalise page scene. */
export interface SurpriseIdea {
  /** the /personalise page anchor, e.g. "video-wishes" */
  id: string
  title: string
  /** home carousel text */
  desc: string
  tagline: string
  screenLabel: string
  /** home carousel picture */
  img: string
  /** /personalise page picture */
  pageImg: string
  video?: string
  color: string
}

export interface HomeSections {
  experiences: {
    enabled: boolean
    eyebrow: string
    title: string
    /** coloured words after the title */
    titleHighlight: string
    subtitle: string
    banner: { enabled: boolean; eyebrow: string; title: string; titleHighlight: string; text: string; link: string }
    categories: ExperienceCategory[]
  }
  personalise: {
    enabled: boolean
    eyebrow: string
    title: string
    subtitle: string
    buttonText: string
    buttonLink: string
    ideaPrompt: string
    ideaLinkText: string
    ideaLink: string
    ideas: SurpriseIdea[]
  }
  moments: {
    enabled: boolean
    /** script line, e.g. "Real Moments, Real Memories" */
    eyebrow: string
    /** small capitals after it, e.g. "Recent Celebrations" */
    label: string
    photos: MomentPhoto[]
  }
  /** the "Choose an experience" grid */
  picker: {
    enabled: boolean
    eyebrow: string
    title: string
    /** gold words after the title */
    titleHighlight: string
    /** words after the gold ones */
    titleEnd: string
    subtitle: string
    items: PickerItem[]
  }
}

/** A card of the "Choose an experience" grid: an Entertainment item, opened at /entertainment/<slug>. */
export interface PickerItem {
  slug: string
  label: string
  img: string
  desc: string
}

/** A photo of the "Real Moments" strip (Admin → Website content → Recent celebrations). */
export interface MomentPhoto {
  id: string
  img: string
  caption: string
}

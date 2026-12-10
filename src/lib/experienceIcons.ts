import {
  Baby, Briefcase, Cake, Camera, Clapperboard, Crown, Eye, Film, Flame, Flower2, Gamepad2, Gem, Gift, GraduationCap,
  Handshake, Heart, Mic2, Moon, Music, PartyPopper, Popcorn, Rocket, Sparkles, Star, Ticket, Trophy, Tv, Users, Video, Wine,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

/**
 * Icons staff can pick in Admin → Website content for an experience tab or card, by name.
 * Keep in step with bob-admin src/constants/content.js EXPERIENCE_ICONS.
 */
export const EXPERIENCE_ICONS: Record<string, LucideIcon> = {
  Heart, Clapperboard, Trophy, Users, Briefcase, Cake, Moon, Gem, Crown, Film,
  Popcorn, Tv, Music, Flame, Mic2, PartyPopper, Handshake, Rocket, Eye, Sparkles,
  Star, Gift, Camera, Gamepad2, Baby, GraduationCap, Flower2, Wine, Ticket, Video,
}

export const EXPERIENCE_ICON_NAMES = Object.keys(EXPERIENCE_ICONS)

/** The icon for a name; an unknown name gets Sparkles. */
export const iconFor = (name: string | undefined): LucideIcon => (name && EXPERIENCE_ICONS[name]) || Sparkles

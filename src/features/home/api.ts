import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { contentKeys } from '@/lib/api/queryKeys'
import type { HomeSections, SurpriseIdea } from '@/schemas/homeSections'

/*
 * The home page's "Every Experience", "Personalise Your Surprise", "Real Moments" and
 * "Choose an experience" sections and the /personalise page's ideas: all from Admin → Website
 * content, with no built-in copy. Until the server answers, every section is hidden (a section
 * with nothing to show hides itself too).
 */

const STALE = 0

export const homeApi = {
  sections: () => api.get<HomeSections>('/home-sections'),
  surpriseIdeas: () => api.get<SurpriseIdea[]>('/surprise-ideas'),
}

const banner = { enabled: false, eyebrow: '', title: '', titleHighlight: '', text: '', link: '' }

/** What the sections are while loading (or for a backend from before a section existed): hidden. */
const HIDDEN: HomeSections = {
  experiences: { enabled: false, eyebrow: '', title: '', titleHighlight: '', subtitle: '', banner, categories: [] },
  personalise: { enabled: false, eyebrow: '', title: '', subtitle: '', buttonText: '', buttonLink: '', ideaPrompt: '', ideaLinkText: '', ideaLink: '', ideas: [] },
  moments: { enabled: false, eyebrow: '', label: '', photos: [] },
  picker: { enabled: false, eyebrow: '', title: '', titleHighlight: '', titleEnd: '', subtitle: '', items: [] },
}

/** The home sections from Admin → Website content; hidden until they load. */
export function useHomeSections(): HomeSections {
  const { data } = useQuery({ queryKey: contentKeys.homeSections(), queryFn: homeApi.sections, staleTime: STALE })
  return data ? { ...HIDDEN, ...data } : HIDDEN
}

/** The /personalise page's ideas (none while they load). */
export function usePersonaliseIdeas(): SurpriseIdea[] {
  const { data } = useQuery({ queryKey: contentKeys.surpriseIdeas(), queryFn: homeApi.surpriseIdeas, staleTime: STALE })
  return data ?? NO_IDEAS
}

const NO_IDEAS: SurpriseIdea[] = []

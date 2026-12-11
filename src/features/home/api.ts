import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api/client'
import { contentKeys } from '@/lib/api/queryKeys'
import type { HomeSections, SurpriseIdea } from '@/schemas/homeSections'
import { FALLBACK_HOME_SECTIONS, FALLBACK_PAGE_IDEAS } from './homeSectionsFallback'

/*
 * The home page's "Every Experience" and "Personalise Your Surprise" sections, its "Real Moments"
 * photo strip and the /personalise page's ideas (Admin → Website content). Until the server answers, or when it
 * cannot be reached, the built-in copy is shown, so the page never has an empty section.
 */

const STALE = 5 * 60_000

// the "Proposal Moments" card always shows the studio's own photo, whatever picture the server sends
const PROPOSAL_IMG = '/Images/Proposal.webp'

function withProposalPhoto(experiences: HomeSections['experiences']): HomeSections['experiences'] {
  return {
    ...experiences,
    categories: experiences.categories.map((c) => ({
      ...c,
      events: c.events.map((e) => (e.slug === 'proposal' || e.slug === 'proposal-experience' ?{ ...e, img: PROPOSAL_IMG } : e)),
    })),
  }
}

export const homeApi = {
  sections: () => api.get<HomeSections>('/home-sections'),
  surpriseIdeas: () => api.get<SurpriseIdea[]>('/surprise-ideas'),
}

/**
 * Both home sections. A section's list (tabs / ideas) that comes back empty falls back to the
 * built-in one: the server was not set up yet. To hide a section staff switch it off instead.
 */
export function useHomeSections(): HomeSections {
  const { data } = useQuery({ queryKey: contentKeys.homeSections(), queryFn: homeApi.sections, staleTime: STALE })
  if (!data) return { ...FALLBACK_HOME_SECTIONS, experiences: withProposalPhoto(FALLBACK_HOME_SECTIONS.experiences) }
  return {
    experiences: withProposalPhoto(data.experiences.categories.length ? data.experiences : { ...data.experiences, categories: FALLBACK_HOME_SECTIONS.experiences.categories }),
    personalise: data.personalise.ideas.length ? data.personalise : { ...data.personalise, ideas: FALLBACK_HOME_SECTIONS.personalise.ideas },
    // the photos have no built-in copy: none = the strip is hidden
    moments: data.moments ?? FALLBACK_HOME_SECTIONS.moments,
  }
}

/** The /personalise page's ideas, or the built-in ones. */
export function usePersonaliseIdeas(): SurpriseIdea[] {
  const { data } = useQuery({ queryKey: contentKeys.surpriseIdeas(), queryFn: homeApi.surpriseIdeas, staleTime: STALE })
  return data?.length ? data : FALLBACK_PAGE_IDEAS
}

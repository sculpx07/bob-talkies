export const theatreKeys = {
  all: ['theatres'] as const,
  list: () => [...theatreKeys.all, 'list'] as const,
  detail: (slug: string) => [...theatreKeys.all, 'detail', slug] as const,
}

export const packageKeys = {
  all: ['packages'] as const,
  list: (theatreId?: string) => [...packageKeys.all, 'list', theatreId] as const,
}

export const addonKeys = {
  all: ['addons'] as const,
  list: (theatreId?: string) => [...addonKeys.all, 'list', theatreId] as const,
}

export const foodKeys = {
  menu: () => ['food', 'menu'] as const,
}

export const availabilityKeys = {
  all: ['availability'] as const,
  slots: (theatreId: string, date: string) =>
    [...availabilityKeys.all, 'slots', theatreId, date] as const,
  calendar: (theatreId: string, month: string) =>
    [...availabilityKeys.all, 'calendar', theatreId, month] as const,
  move: (ref: string, theatreId: string, date: string) =>
    [...availabilityKeys.all, 'move', ref, theatreId, date] as const,
}

export const bookingKeys = {
  all: ['bookings'] as const,
  detail: (id: string) => [...bookingKeys.all, 'detail', id] as const,
  my: (page?: number) => [...bookingKeys.all, 'my', page] as const,
}

export const offerKeys = {
  all: ['offers'] as const,
  list: () => [...offerKeys.all, 'list'] as const,
}

export const reviewKeys = {
  all: ['reviews'] as const,
  list: (page?: number) => [...reviewKeys.all, 'list', page] as const,
}

export const contentKeys = {
  all: ['content'] as const,
  celebrations: () => [...contentKeys.all, 'celebrations'] as const,
  entertainment: () => [...contentKeys.all, 'entertainment'] as const,
  instagramReels: () => [...contentKeys.all, 'instagram-reels'] as const,
  gallery: () => [...contentKeys.all, 'gallery'] as const,
  homeSections: () => [...contentKeys.all, 'home-sections'] as const,
  surpriseIdeas: () => [...contentKeys.all, 'surprise-ideas'] as const,
}

export const blogKeys = {
  all: ['blog'] as const,
  list: () => [...blogKeys.all, 'list'] as const,
  detail: (slug: string) => [...blogKeys.all, 'detail', slug] as const,
}

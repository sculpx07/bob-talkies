import type { HomeSections, SurpriseIdea } from '@/schemas/homeSections'

/*
 * What the two home sections and the /personalise page show when the server cannot be reached,
 * or before `npm run setup:home-sections` has filled them in (bob-admin
 * src/seeds/data/homeSections.data.js holds the same content). The live content is edited in
 * Admin → Website content.
 */

const u = (id: string) => `https://images.unsplash.com/photo-${id}?w=800&q=80&auto=format&fit=crop`

const IDEA_DEFAULTS = { tagline: '', screenLabel: '' }

/** The home carousel's ideas. */
const HOME_IDEAS: SurpriseIdea[] = [
  { ...IDEA_DEFAULTS, id: 'memory-reel', title: 'Our Memory Reel', desc: 'Childhood, friendship & family moments — their whole story on the big screen.', img: '/Images/Personalise/1.webp', pageImg: '/Images/Personalise/1.webp', color: '#a78bfa' },
  { ...IDEA_DEFAULTS, id: 'big-proposal', title: 'The Big Proposal', desc: "Your love story, timeline and the question — in a cinematic moment they'll never forget.", img: '/Images/proposal-moments.webp', pageImg: '/Images/proposal-moments.webp', color: '#f43f5e' },
  { ...IDEA_DEFAULTS, id: 'birthday-surprise', title: 'Birthday Screen Surprise', desc: 'A personalised birthday video, childhood memories and wishes from everyone they love.', img: '/Images/Personalise/2.webp', pageImg: '/Images/Personalise/2.webp', color: '#f59e0b' },
  { ...IDEA_DEFAULTS, id: 'video-wishes', title: 'Video Wishes', desc: 'Collect messages from friends and family anywhere in the world into one surprise video.', img: '/Images/Personalise/3.webp', pageImg: '/Images/Personalise/3.webp', color: '#10b981' },
  { ...IDEA_DEFAULTS, id: 'love-story', title: 'Love Story on Screen', desc: 'Your journey together — first meeting, special dates, favourite memories — on the theatre screen.', img: '/Images/Personalise/couple.webp', pageImg: '/Images/Personalise/couple.webp', color: '#ec4899' },
  { ...IDEA_DEFAULTS, id: 'grand-reveal', title: 'The Grand Reveal', desc: 'Pregnancy announcement, surprise gift reveal or any milestone — make the moment extraordinary.', img: '/Images/Personalise/4.webp', pageImg: '/Images/Personalise/4.webp', color: '#c9a84c' },
  { ...IDEA_DEFAULTS, id: 'from-friends-family', title: 'From Friends & Family', desc: 'A tribute compiled from the people who matter most — in one emotional surprise video.', img: '/Images/Personalise/5.webp', pageImg: '/Images/Personalise/5.webp', color: '#6366f1' },
  { ...IDEA_DEFAULTS, id: 'custom-screen', title: 'Your Own Custom Screen', desc: "Your photos, your video, your idea. Bring any personalised content and we'll screen it.", img: '/Images/Personalise/6.webp', pageImg: '/Images/Personalise/6.webp', color: '#f97316' },
]

/** The /personalise page's scenes. */
export const FALLBACK_PAGE_IDEAS: SurpriseIdea[] = [
  { id: 'memory-reel', title: 'The Memory Reel', desc: '', tagline: 'A Journey Called Life.', screenLabel: '"A Journey Called Life"', color: '#a78bfa', img: '/Images/Vibe%20hall/DSC09620.webp', pageImg: '/Images/Vibe%20hall/DSC09620.webp', video: '/Videos/Memory.mp4' },
  { id: 'video-wishes', title: 'Video Wishes', desc: '', tagline: 'Everyone. Even Those Far Away.', screenLabel: '"Surprise Messages Just for You"', color: '#34d399', img: '/Images/Delight/review-2.webp', pageImg: '/Images/Delight/review-2.webp', video: '/Videos/video%20wish.mp4' },
  { id: 'big-proposal', title: 'The Big Proposal', desc: '', tagline: 'Will You Be Mine Forever?', screenLabel: '"Will you be mine forever?"', color: '#f43f5e', img: '/Images/Delight/0F1A0021.webp', pageImg: '/Images/Delight/0F1A0021.webp', video: '/Videos/celebration.mp4' },
  { id: 'birthday-surprise', title: 'Birthday Surprise', desc: '', tagline: 'Happy Birthday — You Are Loved.', screenLabel: '"Happy Birthday! You are loved more than you know."', color: '#fbbf24', img: '/Images/Cosmos/review-1.webp', pageImg: '/Images/Cosmos/review-1.webp', video: '/Videos/Birthday.mp4' },
  { id: 'love-story', title: 'Our Love Story', desc: '', tagline: 'From the First Photo to Forever.', screenLabel: '"Our Story, Our Screen"', color: '#f472b6', img: '/Images/Personalise/couple.webp', pageImg: '/Images/Personalise/couple.webp', video: '/Videos/Love%20Story.mp4' },
  { id: 'grand-reveal', title: 'Grand Announcement', desc: '', tagline: 'Some News Deserves the Big Screen.', screenLabel: '"We Have Something to Tell You..."', color: '#c9a84c', img: '/Images/Filmdom/0F1A0056.webp', pageImg: '/Images/Filmdom/0F1A0056.webp', video: '/Videos/cosmos-reel.mp4' },
  { id: 'friendship-reunion', title: 'Friendship & Reunion', desc: '', tagline: 'Old Friends. New Memories.', screenLabel: '"Here\'s to the Best Crew Ever"', color: '#818cf8', img: '/Images/Filmdom/review-1.webp', pageImg: '/Images/Filmdom/review-1.webp', video: '/Videos/Friends.mp4' },
  { id: 'custom-screen', title: 'Your Custom Screen', desc: '', tagline: 'Your Idea. Your Screen. Your Moment.', screenLabel: '"Your Story, Your Way"', color: '#fb923c', img: '/Images/Delight/0F1A0029.webp', pageImg: '/Images/Delight/0F1A0029.webp', video: '/Videos/Good%20vibes.mp4' },
]

export const FALLBACK_HOME_SECTIONS: HomeSections = {
  experiences: {
    enabled: true,
    eyebrow: 'Every Experience',
    title: 'One Theatre',
    titleHighlight: 'Endless Possibilities',
    subtitle: 'Not just a place to watch movies. A space to celebrate, cheer, connect and create unforgettable experiences.',
    banner: {
      enabled: true,
      eyebrow: 'Add-on experience',
      title: 'Personalise Your',
      titleHighlight: 'Surprise',
      text: 'Add your photos, videos and special messages to create a truly unique experience.',
      link: '/personalise',
    },
    // Book links use the celebrations' slugs (bob-admin seeds/data/celebrations.data.js)
    categories: [
      {
        id: 'celebrations', label: 'Celebrations', icon: 'Heart', glow: '#f472b6',
        headline: 'Make every moment unforgettable',
        sub: 'Birthdays, dates and proposals — wrapped in your own private big screen.',
        img: '/Images/Delight/review-3.webp',
        events: [
          { label: 'Birthday Parties', slug: 'birthday', icon: 'Cake', tag: 'Most booked', img: '/Images/Delight/review-3.webp', desc: 'Balloons, cake and a movie of your choice on a giant private screen.' },
          { label: 'Date Nights', slug: 'date-night', icon: 'Moon', img: '/Images/date-night.webp', desc: 'A cosy, candle-lit evening for two — just you, the screen and the moment.' },
          { label: 'Proposal Moments', slug: 'proposal', icon: 'Gem', tag: 'She said yes', img: '/Images/proposal-moments.webp', desc: 'We stage the surprise, you ask the question. Photography included.' },
          { label: 'Grand Gatherings', slug: 'grand-gatherings', icon: 'Crown', img: '/Images/grand-gathering.webp', desc: 'Anniversaries and big family occasions, celebrated in style.' },
        ],
      },
      {
        id: 'entertainment', label: 'Entertainment', icon: 'Clapperboard', glow: '#a78bfa',
        headline: 'Your screen. Your premiere.',
        sub: 'Premieres, marathons and family nights in 4K with Dolby Atmos sound.',
        img: u('1489599849927-2ee91cede3ba'),
        events: [
          { label: 'Movie Premieres', slug: 'movie-premieres', icon: 'Film', tag: 'Red carpet vibes', img: '/Images/movie-premieres.webp', desc: 'Watch the first-day-first-show release with your whole crew.' },
          { label: 'Movie Marathons', slug: 'movie-marathons', icon: 'Popcorn', img: '/Images/movie-marathons.webp', desc: 'Back-to-back favourites, endless popcorn, zero interruptions.' },
          { label: 'Family Movie Nights', slug: 'family', icon: 'Tv', img: '/Images/family-movie-nights.webp', desc: 'A comfy cinema night the whole family can enjoy together.' },
          { label: 'Music Experiences', slug: 'music-experiences', icon: 'Music', img: '/Images/music-experiences.webp', desc: 'Concert films and live sets with theatre-grade surround sound.' },
        ],
      },
      {
        id: 'sports', label: 'Sports & Fans', icon: 'Trophy', glow: '#38bdf8',
        headline: 'Every match feels like the stadium',
        sub: 'Watch with your squad on a giant screen — cheer, shout, celebrate.',
        img: u('1540747913346-19e32dc3e97e'),
        events: [
          { label: 'Sports Nights', slug: 'sports-screening', icon: 'Trophy', tag: 'Match day', img: '/Images/sports-nights.webp', desc: 'Cricket, football and every big match on a stadium-size screen.' },
          { label: 'Fan Screenings', slug: 'fan-screenings', icon: 'Flame', img: '/Images/fan-screenings.webp', desc: 'First-day shows with fellow fans — cheer, whistle and go wild.' },
        ],
      },
      {
        id: 'social', label: 'Social & Groups', icon: 'Users', glow: '#fb923c',
        headline: 'Bring the whole gang along',
        sub: 'Reunions, karaoke and vibe-filled nights with your favourite people.',
        img: u('1529156069898-49953e39b3ac'),
        events: [
          { label: "Friends' Reunions", slug: 'friends', icon: 'Users', img: '/Images/friends-reunions.webp', desc: 'Catch up, laugh loud and relive the old days in private.' },
          { label: 'Karaoke Nights', slug: 'karaoke-nights', icon: 'Mic2', tag: 'Sing loud', img: '/Images/karaoke-nights.webp', desc: 'Grab the mic and sing along with lyrics on the big screen.' },
          { label: 'Vibe Hall Events', slug: 'vibe-hall-events', icon: 'PartyPopper', img: '/Images/vibe-hall-events.webp', desc: 'Lights, music and a dance-floor feel for your group party.' },
        ],
      },
      {
        id: 'corporate', label: 'Corporate', icon: 'Briefcase', glow: '#c9a84c',
        headline: 'Launch it. Screen it. Own the room.',
        sub: 'Teasers, team events and private screenings with a premium feel.',
        img: u('1540575467063-178a50c2df87'),
        events: [
          { label: 'Corporate Events', slug: 'corporate', icon: 'Handshake', img: u('1540575467063-178a50c2df87'), desc: 'Team outings, town-halls and client evenings with a premium feel.' },
          { label: 'Teaser Launches', slug: 'teaser-launches', icon: 'Rocket', tag: 'Launch day', img: u('1505373877841-8d25f7d46678'), desc: 'Unveil your teaser or trailer to press and fans in cinema quality.' },
          { label: 'Private Screenings', slug: 'private-screenings', icon: 'Eye', img: u('1517604931442-7e0c8ed2963c'), desc: 'Exclusive, invite-only screenings for your guests.' },
        ],
      },
    ],
  },
  personalise: {
    enabled: true,
    eyebrow: 'Personalise Your Surprise',
    title: 'Your Story. Your Screen. Your Surprise.',
    subtitle: "Make your celebration truly yours — from personalised videos to big-screen surprises they'll never expect.",
    buttonText: 'Create Your Screen Surprise',
    buttonLink: '/personalise',
    ideaPrompt: 'Have your own surprise idea?',
    ideaLinkText: 'Plan It Here',
    ideaLink: '/personalise',
    ideas: HOME_IDEAS,
  },
  // no built-in photos: the strip stays hidden until the server sends them
  moments: {
    enabled: true,
    eyebrow: 'Real Moments, Real Memories',
    label: 'Recent Celebrations',
    photos: [],
  },
}

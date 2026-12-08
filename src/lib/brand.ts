// The logo on the site and in the admin panel, imported (not served from public/) so every
// build names the file after its content: a new logo is never hidden behind an old copy kept
// by browsers or the CDN. public/logo.png stays for share previews and search engines, which
// need a fixed address.
import logoUrl from '@/assets/bob_logo.png'

export const LOGO_URL = logoUrl

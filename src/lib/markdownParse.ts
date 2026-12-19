/*
 * Markdown parsing for blog posts (see markdown.tsx for rendering): blocks, and plain text
 * for descriptions and previews.
 */

export type Block =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'quote'; text: string }
  | { type: 'image'; alt: string; src: string; title: string }
  | { type: 'hr' }

/** link targets a post may use: site paths, anchors, http(s), mailto and tel */
export const SAFE_LINK = /^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i
/** picture sources a post may use: site paths and http(s) */
export const SAFE_IMAGE = /^(\/(?!\/)|https?:\/\/)/i
/** ![alt text](link) or ![alt text](link "picture title") alone on a line */
const IMAGE_LINE = /^!\[([^\]]*)\]\(\s*([^)\s]+)(?:\s+"([^"]*)")?\s*\)$/
const HEADING = /^(#{1,6})\s+(.*)$/
const UL_ITEM = /^\s*[-*+]\s+(.*)$/
const OL_ITEM = /^\s*\d+[.)]\s+(.*)$/
const HR = /^\s*([-*_])(\s*\1){2,}\s*$/

/** Markdown text -> blocks. */
export function parseBlocks(source: string): Block[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n')
  const blocks: Block[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ type: 'paragraph', text: para.join(' ') })
    para = []
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim()
    if (!line) { flush(); continue }

    const heading = HEADING.exec(line)
    if (heading) { flush(); blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].replace(/\s*#+$/, '') }); continue }

    if (HR.test(line)) { flush(); blocks.push({ type: 'hr' }); continue }

    const image = IMAGE_LINE.exec(line)
    if (image) { flush(); blocks.push({ type: 'image', alt: image[1], src: image[2], title: image[3] ?? '' }); continue }

    if (line.startsWith('>')) {
      flush()
      const quote = [line.replace(/^>\s?/, '')]
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith('>')) quote.push(lines[++i].trim().replace(/^>\s?/, ''))
      blocks.push({ type: 'quote', text: quote.join(' ') })
      continue
    }

    const ordered = OL_ITEM.test(line)
    if (ordered || UL_ITEM.test(line)) {
      flush()
      const pattern = ordered ? OL_ITEM : UL_ITEM
      const items: string[] = []
      for (; i < lines.length; i++) {
        const m = pattern.exec(lines[i])
        if (m) items.push(m[1].trim())
        else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) items[items.length - 1] += ` ${lines[i].trim()}`
        else { i--; break }
      }
      blocks.push({ type: 'list', ordered, items })
      continue
    }

    para.push(line)
  }
  flush()
  return blocks
}

/** Plain text of a Markdown document (for descriptions and previews). */
export function markdownToText(source: string): string {
  return parseBlocks(source)
    .map((b) => (b.type === 'list' ? b.items.join(' ') : 'text' in b ? b.text : ''))
    .join(' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

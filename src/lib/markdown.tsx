import { Fragment, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { SAFE_IMAGE, SAFE_LINK, parseBlocks } from './markdownParse'

/*
 * A small Markdown renderer for blog posts (written in Admin → Blog). It builds React
 * elements, never HTML strings, so a post cannot inject markup or scripts; links and
 * pictures only accept site paths and http(s) / mailto / tel addresses.
 *
 * Supported: # headings, paragraphs, **bold**, *italic*, `code`, [links](/path),
 * ![pictures](https://…) with an optional "title", - and 1. lists, > quotes, --- lines.
 */

export interface MarkdownClasses {
  h2?: string
  h3?: string
  h4?: string
  p?: string
  ul?: string
  ol?: string
  li?: string
  quote?: string
  hr?: string
  link?: string
  img?: string
  code?: string
  strong?: string
}

// inline: `code`, ![img](src "title"), [text](href), **bold** / __bold__, *em* / _em_
const INLINE = /(`([^`]+)`)|(!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\))|(\[([^\]]+)\]\(([^)\s]+)\))|(\*\*([^*]+)\*\*|__([^_]+)__)|(\*([^*\s][^*]*)\*|(?<![\w])_([^_\s][^_]*)_(?![\w]))/g

/** One line of Markdown text -> React nodes. */
function renderInline(text: string, c: MarkdownClasses = {}, keyPrefix = 'i'): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  let n = 0
  for (const m of text.matchAll(INLINE)) {
    const at = m.index ?? 0
    if (at > last) out.push(text.slice(last, at))
    const key = `${keyPrefix}-${n++}`
    if (m[1]) out.push(<code key={key} className={c.code}>{m[2]}</code>)
    else if (m[3]) out.push(SAFE_IMAGE.test(m[5]) ? <img key={key} src={m[5]} alt={m[4]} title={m[6] || undefined} loading="lazy" className={c.img} /> : m[4])
    else if (m[7]) {
      const href = m[9]
      const label = renderInline(m[8], c, key)
      if (!SAFE_LINK.test(href)) out.push(<Fragment key={key}>{label}</Fragment>)
      else if (href.startsWith('/')) out.push(<Link key={key} to={href} className={c.link}>{label}</Link>)
      else if (href.startsWith('#')) out.push(<a key={key} href={href} className={c.link}>{label}</a>)
      else out.push(<a key={key} href={href} className={c.link} target="_blank" rel="noopener noreferrer">{label}</a>)
    } else if (m[10]) out.push(<strong key={key} className={c.strong}>{renderInline(m[11] ?? m[12], c, key)}</strong>)
    else if (m[13]) out.push(<em key={key}>{renderInline(m[14] ?? m[15], c, key)}</em>)
    last = at + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Renders a Markdown document; `classes` styles each kind of element. */
export function Markdown({ source, classes = {}, className }: { source: string; classes?: MarkdownClasses; className?: string }) {
  const c = classes
  return (
    <div className={className}>
      {parseBlocks(source).map((b, i) => {
        const key = `b${i}`
        switch (b.type) {
          case 'heading': {
            // the page title is the h1, so # and ## both become h2
            const inner = renderInline(b.text, c, key)
            if (b.level <= 2) return <h2 key={key} className={c.h2}>{inner}</h2>
            if (b.level === 3) return <h3 key={key} className={c.h3}>{inner}</h3>
            return <h4 key={key} className={c.h4}>{inner}</h4>
          }
          case 'list': {
            const items = b.items.map((item, j) => <li key={j} className={c.li}>{renderInline(item, c, `${key}-${j}`)}</li>)
            return b.ordered ? <ol key={key} className={c.ol}>{items}</ol> : <ul key={key} className={c.ul}>{items}</ul>
          }
          case 'quote':
            return <blockquote key={key} className={c.quote}>{renderInline(b.text, c, key)}</blockquote>
          case 'image':
            return SAFE_IMAGE.test(b.src) ? <img key={key} src={b.src} alt={b.alt} title={b.title || undefined} loading="lazy" className={c.img} /> : null
          case 'hr':
            return <hr key={key} className={c.hr} />
          default:
            return <p key={key} className={c.p}>{renderInline(b.text, c, key)}</p>
        }
      })}
    </div>
  )
}

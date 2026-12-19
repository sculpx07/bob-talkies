import { describe, expect, it } from 'vitest'
import { markdownToText, parseBlocks } from './markdownParse'

describe('blog pictures', () => {
  it('reads alt text and an optional title', () => {
    expect(parseBlocks('![Couple at a birthday](https://cdn.example/a.jpg "Birthday surprise")')).toEqual([
      { type: 'image', alt: 'Couple at a birthday', src: 'https://cdn.example/a.jpg', title: 'Birthday surprise' },
    ])
    expect(parseBlocks('![Decorated theatre](/uploads/b.jpg)')).toEqual([
      { type: 'image', alt: 'Decorated theatre', src: '/uploads/b.jpg', title: '' },
    ])
  })

  it('leaves pictures out of the plain text', () => {
    expect(markdownToText('Intro\n\n![alt](/a.jpg "title")\n\nEnd')).toBe('Intro End')
  })
})

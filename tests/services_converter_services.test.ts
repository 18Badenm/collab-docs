import { describe, expect, it } from 'vitest'
import { UnprocessableContent } from '@/backend/core/errors'
import { convertFile } from '@/backend/core/services/converter-service'

const convert = (markdown: string) =>
  JSON.stringify(convertFile('a.md', Buffer.from(markdown)).content)

describe('services converter', () => {
  it.each(['javascript:alert(1)', './other.md', '/path', 'data:text/html,x'])(
    'removes the link to %s and keeps its text',
    (href) => {
      const content = convert(`see [the text](${href})`)

      expect(content).toContain('the text')
      expect(content).not.toContain('"link"')
    },
  )

  it.each(['http://a.test', 'https://a.test', 'mailto:a@a.test'])('keeps the link to %s', (href) => {
    expect(convert(`[x](${href})`)).toContain(`"href":"${href}"`)
  })

  it.each([
    ['tables', '| a | b |\n|---|---|\n| 1 | 2 |'],
    ['images', 'text ![alt](https://a.test/x.png)'],
    ['task lists', '- [ ] todo\n- plain'],
    ['footnotes', 'x[^1]\n\n[^1]: note'],
    ['footnotes', 'x[^1]\n\n[^1]: a longer note with spaces'],
  ])('rejects %s by name', (name, markdown) => {
    expect(() => convert(markdown)).toThrow(UnprocessableContent)
    expect(() => convert(markdown)).toThrow(name)
  })

  it('limits Markdown to 256 KB and plain text to 1 MB', () => {
    const over = Buffer.from('a\n\n'.repeat(90_000))

    expect(() => convertFile('a.md', over)).toThrow('256 KB')
    expect(() => convertFile('a.txt', Buffer.alloc(1024 * 1024 + 1, 'a'))).toThrow('1 MB')
  })

  it('keeps raw HTML as plain text', () => {
    expect(convert('a <script>alert(1)</script>')).toContain('"text":"a <script>alert(1)</script>"')
  })

  it.each([
    '**`bold code`** and [`linked code`](https://a.test)',
    '> quote\n\n```js\nconst a = 1\n```\n\n---\n\n~~gone~~',
    '- a\n  - b\n\n3. x\n\n#\n\n- \n',
    '*a **b** c*  \nnext line',
  ])('converts other Markdown into a document the editor accepts: %j', (markdown) => {
    expect(() => convert(markdown)).not.toThrow()
  })
})

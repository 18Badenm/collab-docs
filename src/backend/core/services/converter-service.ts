// .txt and .md to editor JSON. La Suite: core/services/converter_services.py
import { MarkdownManager } from '@tiptap/markdown'
import type { JSONContent, MarkdownToken as Token } from '@tiptap/core'
import { extensions, isSafeHref } from '../../../frontend/features/docs/doc-editor/extensions'
import { parseContent, parseTitle } from '../api/serializers'
import {
  PayloadTooLarge,
  UnprocessableContent,
  UnsupportedMediaType,
  ValidationError,
} from '../errors'
import { ACCEPTED_FILES, fileSizeProblem } from '../upload-limits'

const markdown = new MarkdownManager({ extensions })

const unsupported = (what: string) =>
  new UnprocessableContent(`This file contains ${what}, which cannot be imported. Remove them and try again.`)

/** The parser drops or mangles these, so they are refused instead of silently lost. */
function rejectUnsupported(text: string): void {
  const footnote = /^ {0,3}\[\^[^\]\s]+\]:/m
  // Own loop: marked's walkTokens slows down quadratically on long documents.
  const stack: Token[] = [...markdown.instance.lexer(text)]
  while (stack.length) {
    const token = stack.pop() as Token & { tokens?: Token[]; items?: Token[]; task?: boolean; tag?: string }
    if (token.type === 'table') throw unsupported('tables')
    if (token.type === 'image') throw unsupported('images')
    if (token.type === 'list_item' && token.task) throw unsupported('task lists')
    const isFootnote =
      (token.type === 'def' && String(token.tag).startsWith('^')) ||
      (token.type === 'paragraph' && footnote.test(token.raw ?? ''))
    if (isFootnote) throw unsupported('footnotes')
    for (const child of token.tokens ?? []) stack.push(child)
    for (const item of token.items ?? []) stack.push(item)
  }
}

/** Drops unsafe and relative links but keeps their text, and fits marks to the schema. */
function clean(node: JSONContent): JSONContent {
  let marks = node.marks?.filter((mark) => mark.type !== 'link' || isSafeHref(mark.attrs?.href))
  // The editor's code mark cannot be combined with others. A link matters more than code style.
  if (marks?.some((mark) => mark.type === 'code') && marks.length > 1) {
    const link = marks.find((mark) => mark.type === 'link')
    marks = link ? [link] : marks.filter((mark) => mark.type === 'code')
  }
  return {
    ...node,
    ...(marks && { marks }),
    ...(node.content && {
      content: node.content.filter((child) => child.text !== '').map(clean),
    }),
  }
}

function fromText(text: string): JSONContent {
  const lines = text.replace(/\n$/, '').split('\n')
  return {
    type: 'doc',
    content: lines.map((line) => ({
      type: 'paragraph',
      ...(line && { content: [{ type: 'text', text: line }] }),
    })),
  }
}

function fromMarkdown(text: string): JSONContent {
  rejectUnsupported(text)
  return clean(markdown.parse(text))
}

export function convertFile(
  fileName: string,
  bytes: Uint8Array,
): { title: string; content: Record<string, unknown> } {
  const extension = ACCEPTED_FILES.exec(fileName)?.[1].toLowerCase()
  if (!extension) throw new UnsupportedMediaType('Only .txt and .md files can be imported.')
  const tooLarge = fileSizeProblem(fileName, bytes.length)
  if (tooLarge) throw new PayloadTooLarge(tooLarge)

  let text: string
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/\r\n?/g, '\n')
  } catch (error) {
    if (!(error instanceof TypeError)) throw error
    throw new UnprocessableContent('The file is not readable UTF-8 text.')
  }
  if (text.includes('\0')) throw new UnprocessableContent('The file is not a plain text file.')
  if (!text.trim()) throw new ValidationError('The file is empty.')

  const name = fileName.replace(ACCEPTED_FILES, '').slice(0, 200).toWellFormed().trim()
  const title = parseTitle(name || 'Untitled document')

  try {
    const content = extension === 'md' ? fromMarkdown(text) : fromText(text)
    if (!content.content?.length) throw new ValidationError('The file has no text to import.')
    return { title, content: parseContent(content) }
  } catch (error) {
    // Deep nesting overflows the parser.
    if (error instanceof RangeError) {
      throw new UnprocessableContent('The file is too deeply nested to import.')
    }
    throw error
  }
}

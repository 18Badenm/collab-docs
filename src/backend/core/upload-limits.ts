// Shared by the server check and the file picker.
export const MAX_FILE_BYTES = 1024 * 1024
// Lower, because the Markdown parser's time grows with the square of a paragraph's length.
export const MAX_MARKDOWN_BYTES = 256 * 1024
export const ACCEPTED_FILES = /\.(txt|md)$/i

export function fileSizeProblem(fileName: string, bytes: number): string {
  if (/\.md$/i.test(fileName)) {
    return bytes > MAX_MARKDOWN_BYTES ? 'Markdown files can be at most 256 KB.' : ''
  }
  return bytes > MAX_FILE_BYTES ? 'The file is larger than 1 MB.' : ''
}

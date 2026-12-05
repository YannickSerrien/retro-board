import { useState } from 'react'

interface CopyMarkdownButtonProps {
  buildMarkdown: () => string
}

type CopyResult = 'none' | 'copied' | 'failed'

/** A button that copies the Markdown from `buildMarkdown` to the clipboard, and tells the user whether the copy worked. */
export function CopyMarkdownButton({ buildMarkdown }: CopyMarkdownButtonProps) {
  const [result, setResult] = useState<CopyResult>('none')

  /** Copies the Markdown of the board as it is at the time of the click. */
  async function copy() {
    try {
      await navigator.clipboard.writeText(buildMarkdown())
      setResult('copied')
    } catch {
      setResult('failed')
    }
  }

  return (
    <div className="copy-markdown">
      <button type="button" onClick={() => void copy()}>
        Copy as Markdown
      </button>
      {result === 'copied' && <p role="status">Copied to the clipboard.</p>}
      {result === 'failed' && (
        <p role="alert">
          The browser blocked copying. Allow clipboard access and try again.
        </p>
      )}
    </div>
  )
}

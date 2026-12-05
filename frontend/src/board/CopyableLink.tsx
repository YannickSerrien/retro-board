import { useState } from 'react'

interface CopyableLinkProps {
  label: string
  url: string
}

/** Shows a link in a read-only field with a button that copies it. The field stays selectable when the browser blocks copying. */
export function CopyableLink({ label, url }: CopyableLinkProps) {
  const [copied, setCopied] = useState(false)

  /** Copies the link, and keeps the button label unchanged when the browser blocks it. */
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="copyable-link">
      <label>
        {label}
        <input
          readOnly
          value={url}
          onFocus={(event) => event.target.select()}
        />
      </label>
      <button type="button" onClick={() => void copy()}>
        {copied ? 'Copied' : `Copy ${label.toLowerCase()}`}
      </button>
    </div>
  )
}

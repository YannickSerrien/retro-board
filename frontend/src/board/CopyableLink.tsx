import { useId, useState } from 'react'

interface CopyableLinkProps {
  label: string
  url: string
  /** Visible text under the field that says who the link is for. */
  hint: string
  /** Marks a link that grants more rights than the others, so it looks different. */
  restricted?: boolean
}

/** Shows a link in a read-only field with a button that copies it. The field stays selectable when the browser blocks copying. */
export function CopyableLink({
  label,
  url,
  hint,
  restricted = false,
}: CopyableLinkProps) {
  const hintId = useId()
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
    <div
      className={
        restricted ? 'copyable-link copyable-link-restricted' : 'copyable-link'
      }
    >
      <label>
        {label}
        <input
          readOnly
          aria-describedby={hintId}
          value={url}
          onFocus={(event) => event.target.select()}
        />
      </label>
      <small id={hintId}>{hint}</small>
      <button type="button" onClick={() => void copy()}>
        {copied ? 'Copied' : `Copy ${label.toLowerCase()}`}
      </button>
    </div>
  )
}

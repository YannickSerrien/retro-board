import type { Column } from '@retro-board/shared'
import type { ReactNode } from 'react'

interface ColumnControlsProps {
  column: Column
  isFirst: boolean
  isLast: boolean
  locked: boolean
  onMove: (offset: number) => void
  onDelete: () => void
}

/** The facilitator's icon buttons for one column: move it left or right, delete it. */
export function ColumnControls({
  column,
  isFirst,
  isLast,
  locked,
  onMove,
  onDelete,
}: ColumnControlsProps) {
  return (
    <div className="column-controls">
      <IconButton
        label={`Move ${column.title} left`}
        disabled={locked || isFirst}
        onClick={() => onMove(-1)}
      >
        <path d="M10 3L5 8l5 5" />
      </IconButton>
      <IconButton
        label={`Move ${column.title} right`}
        disabled={locked || isLast}
        onClick={() => onMove(1)}
      >
        <path d="M6 3l5 5-5 5" />
      </IconButton>
      <IconButton
        label={`Delete ${column.title}`}
        className="icon-button-danger"
        disabled={locked}
        onClick={onDelete}
      >
        <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.5 9.5h7L12 4" />
      </IconButton>
    </div>
  )
}

interface IconButtonProps {
  /** Accessible name and tooltip. */
  label: string
  className?: string
  disabled: boolean
  onClick: () => void
  /** The shapes of the icon, drawn as strokes on a 16 by 16 grid. */
  children: ReactNode
}

function IconButton({
  label,
  className,
  disabled,
  onClick,
  children,
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={className ? `icon-button ${className}` : 'icon-button'}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
    >
      <svg
        viewBox="0 0 16 16"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {children}
      </svg>
    </button>
  )
}

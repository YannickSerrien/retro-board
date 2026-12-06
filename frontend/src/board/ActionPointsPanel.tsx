import type { ActionPoint, ActionPointFields } from '@retro-board/shared'
import { useId, useState } from 'react'
import { ActionPointForm } from './ActionPointForm.tsx'

interface ActionPointsPanelProps {
  actionPoints: ActionPoint[]
  presentNames: string[]
  locked: boolean
  onAdd: (fields: ActionPointFields) => void
  onEdit: (actionPointId: string, fields: ActionPointFields) => void
  onDelete: (actionPointId: string) => void
}

/** A button that shows the number of action points and opens the list, with the controls to add, edit and delete them. */
export function ActionPointsPanel({
  actionPoints,
  presentNames,
  locked,
  onAdd,
  onEdit,
  onDelete,
}: ActionPointsPanelProps) {
  const panelId = useId()
  const [open, setOpen] = useState(false)

  return (
    <div className="action-points">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
      >
        Action points ({actionPoints.length})
      </button>
      {open && (
        <section id={panelId} aria-label="Action points">
          <ul>
            {actionPoints.map((actionPoint) => (
              <ActionPointItem
                key={actionPoint.id}
                actionPoint={actionPoint}
                presentNames={presentNames}
                locked={locked}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
          </ul>
          <ActionPointForm
            submitLabel="Add action point"
            disabled={locked}
            ownerSuggestions={presentNames}
            onSubmit={onAdd}
          />
        </section>
      )}
    </div>
  )
}

interface ActionPointItemProps {
  actionPoint: ActionPoint
  presentNames: string[]
  locked: boolean
  onEdit: (actionPointId: string, fields: ActionPointFields) => void
  onDelete: (actionPointId: string) => void
}

/** Shows one action point, and swaps to its edit form on request. */
function ActionPointItem({
  actionPoint,
  presentNames,
  locked,
  onEdit,
  onDelete,
}: ActionPointItemProps) {
  const [editing, setEditing] = useState(false)
  const { id, description, owner } = actionPoint

  if (editing) {
    return (
      <li>
        <ActionPointForm
          initial={actionPoint}
          submitLabel="Save"
          disabled={locked}
          ownerSuggestions={presentNames}
          onSubmit={(fields) => {
            onEdit(id, fields)
            setEditing(false)
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    )
  }

  return (
    <li>
      <p>{description}</p>
      {owner && <p className="action-point-owner">Owner: {owner}</p>}
      <div className="action-point-actions">
        <button
          type="button"
          disabled={locked}
          onClick={() => setEditing(true)}
        >
          Edit
        </button>
        <button
          type="button"
          className="action-point-delete"
          disabled={locked}
          onClick={() => onDelete(id)}
        >
          Delete
        </button>
      </div>
    </li>
  )
}

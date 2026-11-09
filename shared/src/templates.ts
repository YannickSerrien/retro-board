export interface TemplateColumn {
  title: string
}

/** A named starting layout for a new board. */
export interface Template {
  id: string
  title: string
  columns: TemplateColumn[]
}

export const teamTemplate: Template = {
  id: 'team',
  title: 'Retrospective',
  columns: [
    { title: 'Happiness' },
    { title: 'Good' },
    { title: 'Bad' },
    { title: 'Start' },
    { title: 'Stop' },
    { title: 'Kudos' },
  ],
}

export const templates: readonly Template[] = [teamTemplate]

export function findTemplate(templateId: string): Template | undefined {
  return templates.find((template) => template.id === templateId)
}

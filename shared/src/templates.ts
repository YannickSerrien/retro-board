export interface TemplateColumn {
  title: string
  description: string
}

/** A named starting layout for a new board. */
export interface Template {
  id: string
  /** The board title a new board starts with. */
  title: string
  columns: TemplateColumn[]
  timerDurationSeconds: number
  anonymousByDefault: boolean
}

const defaultTimerDurationSeconds = 5 * 60

export const teamTemplate: Template = {
  id: 'team',
  title: 'Retrospective',
  columns: [
    { title: 'Happiness', description: '' },
    { title: 'Good', description: '' },
    { title: 'Bad', description: '' },
    { title: 'Start', description: '' },
    { title: 'Stop', description: '' },
    { title: 'Kudos', description: '' },
  ],
  timerDurationSeconds: defaultTimerDurationSeconds,
  anonymousByDefault: true,
}

const madSadGladTemplate: Template = {
  id: 'mad-sad-glad',
  title: 'Mad Sad Glad',
  columns: [
    { title: 'Mad', description: 'What frustrated or annoyed you?' },
    { title: 'Sad', description: 'What disappointed you?' },
    { title: 'Glad', description: 'What made you happy?' },
  ],
  timerDurationSeconds: defaultTimerDurationSeconds,
  anonymousByDefault: true,
}

const likedLearnedLackedTemplate: Template = {
  id: 'liked-learned-lacked',
  title: 'Liked Learned Lacked',
  columns: [
    { title: 'Liked', description: 'What did you enjoy?' },
    { title: 'Learned', description: 'What did you learn?' },
    { title: 'Lacked', description: 'What was missing?' },
  ],
  timerDurationSeconds: defaultTimerDurationSeconds,
  anonymousByDefault: true,
}

const startStopContinueTemplate: Template = {
  id: 'start-stop-continue',
  title: 'Start Stop Continue',
  columns: [
    { title: 'Start', description: 'What should we begin doing?' },
    { title: 'Stop', description: 'What should we stop doing?' },
    { title: 'Continue', description: 'What should we keep doing?' },
  ],
  timerDurationSeconds: defaultTimerDurationSeconds,
  anonymousByDefault: true,
}

const blankTemplate: Template = {
  id: 'blank',
  title: 'Blank board',
  columns: [],
  timerDurationSeconds: defaultTimerDurationSeconds,
  anonymousByDefault: true,
}

export const templates: readonly Template[] = [
  teamTemplate,
  madSadGladTemplate,
  likedLearnedLackedTemplate,
  startStopContinueTemplate,
  blankTemplate,
]

export function findTemplate(templateId: string): Template | undefined {
  return templates.find((template) => template.id === templateId)
}

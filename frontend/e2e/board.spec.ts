import {
  expect,
  test,
  type Browser,
  type BrowserContextOptions,
  type Page,
} from '@playwright/test'

function cardsIn(page: Page, columnTitle: string) {
  return page
    .getByRole('region', { name: columnTitle })
    .getByRole('listitem')
    .locator('.card-text')
}

function draftsIn(page: Page, columnTitle: string) {
  return page
    .getByRole('region', { name: columnTitle })
    .getByRole('group', { name: `Your drafts in ${columnTitle}` })
}

function columnHeadingsOn(page: Page) {
  return page.getByRole('region').getByRole('heading', { level: 2 })
}

async function saveDraft(page: Page, columnTitle: string, text: string) {
  const input = page.getByLabel(`New draft in ${columnTitle}`)
  await input.fill(text)
  await input.press('Enter')
}

async function openBrowserPage(
  browser: Browser,
  options: BrowserContextOptions = {},
) {
  return (await browser.newContext(options)).newPage()
}

/** Switches the template to Mad Sad Glad and back, so that the form shows the title of the team template. */
async function pickTeamTemplate(facilitator: Page) {
  await facilitator.getByLabel('Mad Sad Glad').check()
  await expect(facilitator.getByLabel('Board title')).toHaveValue(
    'Mad Sad Glad',
  )
  await facilitator.getByLabel('Retrospective').check()
  await expect(facilitator.getByLabel('Board title')).toHaveValue(
    'Retrospective',
  )
}

/** Creates a board from the team template under a new title, and returns its participant link. */
async function createTeamBoard(facilitator: Page, title: string) {
  await facilitator.goto('/')
  await expect(facilitator.getByLabel('Retrospective')).toBeChecked()
  await expect(facilitator.getByLabel('Board title')).toHaveValue(
    'Retrospective',
  )
  await pickTeamTemplate(facilitator)
  await expect(facilitator.getByLabel('Anonymous mode')).toBeChecked()
  await facilitator.getByLabel('Board title').fill(title)
  await facilitator.getByRole('button', { name: 'Create board' }).click()

  await expect(
    facilitator.getByRole('heading', { level: 1, name: title }),
  ).toBeVisible()
  await expect(columnHeadingsOn(facilitator)).toHaveText([
    'Happiness',
    'Good',
    'Bad',
    'Start',
    'Stop',
    'Kudos',
  ])
  return facilitator.getByLabel('Participant link').inputValue()
}

/** Opens the participant link in a browser, and checks that the board shows without facilitator controls. */
async function joinBoard(
  participant: Page,
  participantLink: string,
  title: string,
) {
  await participant.goto(participantLink)
  await expect(
    participant.getByRole('heading', { level: 1, name: title }),
  ).toBeVisible()
  await expect(
    participant.getByRole('button', { name: 'Lock board' }),
  ).toHaveCount(0)
}

/** Opens the facilitator link in a new browser, and checks that it gives facilitator controls and drops the token from the URL. */
async function joinAsCoFacilitator(
  browser: Browser,
  facilitatorLink: string,
  participantLink: string,
) {
  const coFacilitator = await openBrowserPage(browser)
  await coFacilitator.goto(facilitatorLink)
  await expect(
    coFacilitator.getByRole('button', { name: 'Lock board' }),
  ).toBeVisible()
  expect(coFacilitator.url()).toBe(participantLink)
}

/** Sets, starts and resets the timer, and checks that the participant follows it across a reload and the end of the countdown. */
async function runTimer(facilitator: Page, participant: Page) {
  await expect(participant.getByRole('timer')).toHaveText('05:00')
  await expect(
    participant.getByRole('button', { name: 'Start timer' }),
  ).toHaveCount(0)

  await facilitator.getByLabel('Timer minutes').fill('2')
  await facilitator.getByRole('button', { name: 'Set' }).click()
  await expect(participant.getByRole('timer')).toHaveText('02:00')
  await facilitator.getByRole('button', { name: 'Start timer' }).click()
  await expect(participant.getByRole('timer')).toHaveText(/^01:5\d$/)

  await participant.clock.install()
  await participant.reload()
  await expect(participant.getByRole('timer')).toHaveText(/^01:\d\d$/)
  await participant.clock.fastForward('02:00')
  await expect(participant.getByRole('alert')).toHaveText('Time is up.')
  await expect(participant.getByRole('timer')).toHaveText('00:00')

  await facilitator.getByRole('button', { name: 'Reset timer' }).click()
  await expect(participant.getByRole('timer')).toHaveText('02:00')
  await expect(participant.getByRole('alert')).toHaveCount(0)
}

/** Saves drafts as the participant, and checks that they survive a reload and stay hidden from the facilitator. */
async function saveParticipantDrafts(participant: Page, facilitator: Page) {
  await saveDraft(participant, 'Good', 'First')
  await saveDraft(participant, 'Good', 'Second')
  await saveDraft(participant, 'Good', 'Third')
  await saveDraft(participant, 'Bad', 'Other column')
  await saveDraft(participant, 'Kudos', 'Ship it :rocket: <b>bold</b>')
  await expect(participant.getByRole('alert')).toHaveCount(0)
  await participant.reload()

  await expect(draftsIn(participant, 'Good')).toContainText('First')
  await expect(draftsIn(participant, 'Good')).toContainText('Third')
  await expect(draftsIn(participant, 'Bad')).toContainText('Other column')
  await expect(draftsIn(facilitator, 'Good')).not.toContainText('First')
  await expect(cardsIn(facilitator, 'Good')).toHaveCount(0)
}

/** Saves a text of 281 characters, and checks that the board refuses it with a message and keeps no draft. */
async function checkTextOverTheLimitIsRefused(participant: Page) {
  await saveDraft(participant, 'Good', 'a'.repeat(281))
  await expect(participant.getByRole('alert')).toContainText('280 characters')
  await expect(draftsIn(participant, 'Good')).not.toContainText('aaaa')
}

/** Publishes one draft, then all drafts of a column, and checks that both browsers show the cards in order. */
async function publishParticipantCards(participant: Page, facilitator: Page) {
  await participant
    .getByRole('button', { name: 'Publish draft: Second' })
    .click()
  await expect(cardsIn(facilitator, 'Good')).toHaveText(['Second'])
  await expect(draftsIn(participant, 'Good')).not.toContainText('Second')

  await participant
    .getByRole('region', { name: 'Good' })
    .getByRole('button', { name: 'Publish all' })
    .click()
  await expect(cardsIn(facilitator, 'Good')).toHaveText([
    'Second',
    'First',
    'Third',
  ])
  await expect(draftsIn(participant, 'Good')).not.toContainText('First')

  await participant
    .getByRole('region', { name: 'Kudos' })
    .getByRole('button', { name: /^Publish draft/ })
    .click()
  await expect(cardsIn(facilitator, 'Kudos')).toHaveText([
    'Ship it 🚀 <b>bold</b>',
  ])
  await expect(facilitator.locator('.card b')).toHaveCount(0)

  await expect(draftsIn(participant, 'Bad')).toContainText('Other column')
  await expect(cardsIn(facilitator, 'Bad')).toHaveCount(0)
}

/** Publishes a card as the facilitator, and checks that both browsers show it after the cards of the participant. */
async function publishFacilitatorCard(facilitator: Page, participant: Page) {
  await saveDraft(facilitator, 'Good', 'Fast reviews')
  await facilitator
    .getByRole('region', { name: 'Good' })
    .getByRole('button', { name: 'Publish draft' })
    .click()

  const goodCards = ['Second', 'First', 'Third', 'Fast reviews']
  await expect(cardsIn(participant, 'Good')).toHaveText(goodCards)
  await expect(cardsIn(facilitator, 'Good')).toHaveText(goodCards)
}

/** Lets the participant edit a card, and the facilitator delete it. */
async function editAndDeleteCard(facilitator: Page, participant: Page) {
  const participantStop = participant.getByRole('region', { name: 'Stop' })
  const facilitatorStop = facilitator.getByRole('region', { name: 'Stop' })
  await saveDraft(participant, 'Stop', 'Long meetings')
  await participantStop.getByRole('button', { name: 'Publish draft' }).click()
  await expect(cardsIn(facilitator, 'Stop')).toHaveText(['Long meetings'])
  await expect(
    facilitatorStop.getByRole('button', { name: 'Edit card' }),
  ).toHaveCount(0)
  await expect(participantStop.locator('.card-chip')).toHaveText('You')
  await expect(facilitatorStop.locator('.card-chip')).toHaveCount(0)

  await participantStop.getByRole('button', { name: 'Edit card' }).click()
  await participantStop.getByLabel('Card text').fill('Long standups')
  await participantStop.getByRole('button', { name: 'Save card' }).click()
  await expect(cardsIn(facilitator, 'Stop')).toHaveText(['Long standups'])

  await facilitatorStop.getByRole('button', { name: 'Delete card' }).click()
  await expect(cardsIn(participant, 'Stop')).toHaveCount(0)
}

/** Adds a column from the lane at the end of the board. */
async function addColumn(facilitator: Page, title: string) {
  await facilitator.getByRole('button', { name: 'Add column' }).click()
  const field = facilitator.getByLabel('New column title')
  await field.fill(title)
  await field.press('Enter')
  await expect(field).toHaveCount(0)
}

/** Replaces the text of a heading in place, and presses Enter. */
async function renameColumnInPlace(
  facilitator: Page,
  oldTitle: string,
  newTitle: string,
) {
  await facilitator
    .getByRole('heading', { level: 2, name: oldTitle, exact: true })
    .dblclick()
  const field = facilitator.getByLabel(`Title of ${oldTitle}`)
  await field.fill(newTitle)
  await field.press('Enter')
}

/** Adds, moves, renames and deletes a column, and checks that a column with cards cannot be deleted. */
async function manageColumns(facilitator: Page) {
  const headings = columnHeadingsOn(facilitator)
  const teamColumns = ['Happiness', 'Good', 'Bad', 'Start', 'Stop', 'Kudos']

  await addColumn(facilitator, 'Ideas')
  await expect(headings).toHaveText([...teamColumns, 'Ideas'])

  await facilitator.getByRole('button', { name: 'Move Ideas left' }).click()
  await expect(headings).toHaveText([
    'Happiness',
    'Good',
    'Bad',
    'Start',
    'Stop',
    'Ideas',
    'Kudos',
  ])

  await renameColumnInPlace(facilitator, 'Ideas', 'Experiments')
  await expect(headings.nth(5)).toHaveText('Experiments')

  const experiments = facilitator.getByRole('region', { name: 'Experiments' })
  await experiments.getByText('Add a description').dblclick()
  const description = facilitator.getByLabel('Description of Experiments')
  await description.fill('Things to try')
  await description.press('Enter')
  await expect(experiments.getByText('Things to try')).toBeVisible()

  await facilitator.getByRole('button', { name: 'Delete Experiments' }).click()
  await expect(headings).toHaveText(teamColumns)

  await facilitator.getByRole('button', { name: 'Delete Good' }).click()
  await expect(facilitator.getByRole('alert')).toContainText('still has cards')
  await expect(headings).toHaveText(teamColumns)
}

/** Double clicks the board title and a column title as a participant, and checks that no edit field opens. */
async function checkParticipantCannotEditTitles(participant: Page) {
  await participant
    .getByRole('heading', { level: 1, name: 'Sprint 42' })
    .dblclick()
  await participant
    .getByRole('heading', { level: 2, name: 'Good', exact: true })
    .dblclick()

  await expect(participant.getByLabel('Board title')).toHaveCount(0)
  await expect(participant.getByLabel('Title of Good')).toHaveCount(0)
  await expect(participant.getByText('Add a description')).toHaveCount(0)
}

/** Locks the board, and checks that the participant sees the lock and cannot publish. */
async function lockBoard(facilitator: Page, participant: Page) {
  await facilitator.getByRole('button', { name: 'Lock board' }).click()

  await expect(participant.getByRole('status')).toContainText('locked')
  await saveDraft(participant, 'Good', 'Too late')
  const good = participant.getByRole('region', { name: 'Good' })
  await expect(
    good.getByRole('button', { name: 'Publish draft: Too late' }),
  ).toBeDisabled()
  await expect(good.getByRole('button', { name: 'Publish all' })).toBeDisabled()
  await expect(cardsIn(participant, 'Good')).toHaveCount(4)
}

/** Unlocks the board, and checks that the participant can publish the draft that the lock refused. */
async function unlockBoard(facilitator: Page, participant: Page) {
  await facilitator.getByRole('button', { name: 'Unlock board' }).click()

  const good = participant.getByRole('region', { name: 'Good' })
  const publishTooLate = good.getByRole('button', {
    name: 'Publish draft: Too late',
  })
  await expect(publishTooLate).toBeEnabled()
  await publishTooLate.click()
  await expect(cardsIn(facilitator, 'Good')).toHaveCount(5)
}

/** Copies the board as Markdown, and checks that it holds the published cards and no draft. */
async function checkCopiedMarkdown(facilitator: Page, participant: Page) {
  await expect(
    participant.getByRole('button', { name: 'Copy as Markdown' }),
  ).toHaveCount(0)
  await facilitator.getByRole('button', { name: 'Copy as Markdown' }).click()
  await expect(facilitator.getByText('Copied to the clipboard.')).toBeVisible()

  const markdown = await facilitator.evaluate(() =>
    navigator.clipboard.readText(),
  )
  expect(markdown).toContain('# Sprint 42')
  expect(markdown).toContain(
    '## Good\n\n- Second\n- First\n- Third\n- Fast reviews\n',
  )
  expect(markdown).toContain('## Kudos\n\n- Ship it :rocket: <b>bold</b>\n')
  expect(markdown).not.toContain('Other column')
  expect(markdown).not.toContain('Too late')
}

/** Turns dark mode on, checks that a reload keeps it, and turns it off again. */
async function checkThemeSwitch(page: Page) {
  await page.goto('/')
  const themeSwitch = page.getByRole('switch', { name: 'Dark mode' })
  const root = page.locator('html')
  await expect(themeSwitch).not.toBeChecked()
  await expect(root).toHaveAttribute('data-theme', 'light')

  await themeSwitch.click()
  await expect(themeSwitch).toBeChecked()
  await expect(root).toHaveAttribute('data-theme', 'dark')

  await page.reload()
  await expect(themeSwitch).toBeChecked()
  await expect(root).toHaveAttribute('data-theme', 'dark')

  await themeSwitch.click()
  await expect(themeSwitch).not.toBeChecked()
  await expect(root).toHaveAttribute('data-theme', 'light')
}

test('a team shares a board, publishes cards, locks the board and copies the result', async ({
  browser,
}) => {
  const facilitator = await openBrowserPage(browser, {
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  const participant = await openBrowserPage(browser)

  await checkThemeSwitch(facilitator)
  const participantLink = await createTeamBoard(facilitator, 'Sprint 42')
  await joinBoard(participant, participantLink, 'Sprint 42')
  await joinAsCoFacilitator(
    browser,
    await facilitator.getByLabel('Facilitator link').inputValue(),
    participantLink,
  )

  await checkTextOverTheLimitIsRefused(participant)
  await saveParticipantDrafts(participant, facilitator)
  await publishParticipantCards(participant, facilitator)
  await publishFacilitatorCard(facilitator, participant)
  await editAndDeleteCard(facilitator, participant)
  await manageColumns(facilitator)
  await checkParticipantCannotEditTitles(participant)

  await lockBoard(facilitator, participant)
  await checkCopiedMarkdown(facilitator, participant)
  await unlockBoard(facilitator, participant)

  await runTimer(facilitator, participant)
})

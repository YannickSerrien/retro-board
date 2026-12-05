import { expect, test, type Page } from '@playwright/test'

function cardsIn(page: Page, columnTitle: string) {
  return page
    .getByRole('region', { name: columnTitle })
    .getByRole('listitem')
    .locator('.card-text')
}

test('a board is shared by link, shows cards live and can be locked', async ({
  browser,
}) => {
  const facilitator = await (await browser.newContext()).newPage()
  const participant = await (await browser.newContext()).newPage()
  const coFacilitator = await (await browser.newContext()).newPage()

  await facilitator.goto('/')
  await facilitator.getByRole('button', { name: 'Create board' }).click()

  await expect(
    facilitator.getByRole('heading', { level: 1, name: 'Retrospective' }),
  ).toBeVisible()
  await expect(
    facilitator.getByRole('region').getByRole('heading', { level: 2 }),
  ).toHaveText(['Happiness', 'Good', 'Bad', 'Start', 'Stop', 'Kudos'])

  const participantLink = await facilitator
    .getByLabel('Participant link')
    .inputValue()
  const facilitatorLink = await facilitator
    .getByLabel('Facilitator link')
    .inputValue()
  expect(facilitatorLink).toContain('#')

  await participant.goto(participantLink)
  await expect(
    participant.getByRole('heading', { level: 1, name: 'Retrospective' }),
  ).toBeVisible()
  await expect(
    participant.getByRole('button', { name: 'Lock board' }),
  ).toHaveCount(0)
  const good = participant.getByRole('region', { name: 'Good' })
  await good.getByLabel('New card in Good').fill('Fast reviews')
  await good.getByRole('button', { name: 'Add card' }).click()

  await expect(cardsIn(participant, 'Good')).toHaveText(['Fast reviews'])
  await expect(cardsIn(facilitator, 'Good')).toHaveText(['Fast reviews'])

  await coFacilitator.goto(facilitatorLink)
  await expect(
    coFacilitator.getByRole('button', { name: 'Lock board' }),
  ).toBeVisible()
  expect(coFacilitator.url()).toBe(participantLink)

  await facilitator.getByRole('button', { name: 'Lock board' }).click()

  await expect(participant.getByRole('status')).toContainText('locked')
  await expect(good.getByLabel('New card in Good')).toBeDisabled()
  await expect(good.getByRole('button', { name: 'Add card' })).toBeDisabled()
  await expect(cardsIn(participant, 'Good')).toHaveText(['Fast reviews'])

  await coFacilitator.getByRole('button', { name: 'Unlock board' }).click()

  await expect(good.getByLabel('New card in Good')).toBeEnabled()
})

test('the timer counts down for everyone, survives a reload and signals time is up', async ({
  browser,
}) => {
  const facilitator = await (await browser.newContext()).newPage()
  const participant = await (await browser.newContext()).newPage()
  await facilitator.goto('/')
  await facilitator.getByRole('button', { name: 'Create board' }).click()
  const participantLink = await facilitator
    .getByLabel('Participant link')
    .inputValue()
  await participant.goto(participantLink)
  await expect(participant.getByRole('timer')).toHaveText('05:00')
  await expect(
    participant.getByRole('button', { name: 'Start timer' }),
  ).toHaveCount(0)

  await facilitator.getByLabel('Timer minutes').fill('2')
  await facilitator.getByRole('button', { name: 'Set' }).click()
  await expect(participant.getByRole('timer')).toHaveText('02:00')
  await facilitator.getByRole('button', { name: 'Start timer' }).click()

  await expect(participant.getByRole('timer')).toHaveText(/^01:5\d$/)
  await participant.reload()
  await expect(participant.getByRole('timer')).toHaveText(/^01:5\d$/)

  await participant.clock.install()
  await participant.reload()
  await expect(participant.getByRole('timer')).toHaveText(/^01:\d\d$/)
  await participant.clock.fastForward('02:00')
  await expect(participant.getByRole('alert')).toHaveText('Time is up.')
  await expect(participant.getByRole('timer')).toHaveText('00:00')

  await facilitator.getByRole('button', { name: 'Reset timer' }).click()
  await expect(facilitator.getByRole('timer')).toHaveText('02:00')
})

test('the facilitator picks a template, names the board and edits its columns', async ({
  page,
}) => {
  await page.goto('/')
  await expect(page.getByLabel('Retrospective')).toBeChecked()
  await expect(page.getByLabel('Board title')).toHaveValue('Retrospective')

  await page.getByLabel('Mad Sad Glad').check()
  await expect(page.getByLabel('Board title')).toHaveValue('Mad Sad Glad')
  await page.getByLabel('Board title').fill('Sprint 42')
  await page.getByRole('button', { name: 'Create board' }).click()

  await expect(
    page.getByRole('heading', { level: 1, name: 'Sprint 42' }),
  ).toBeVisible()
  const columnHeadings = page.getByRole('region').getByRole('heading')
  await expect(columnHeadings).toHaveText(['Mad', 'Sad', 'Glad'])

  await page.getByLabel('New column title').fill('Ideas')
  await page.getByRole('button', { name: 'Add column' }).click()
  await expect(columnHeadings).toHaveText(['Mad', 'Sad', 'Glad', 'Ideas'])

  await page.getByRole('button', { name: 'Move Ideas left' }).click()
  await expect(columnHeadings).toHaveText(['Mad', 'Sad', 'Ideas', 'Glad'])

  await page.getByLabel('Title of Ideas').fill('Experiments')
  await page.getByRole('button', { name: 'Save Ideas' }).click()
  await expect(columnHeadings).toHaveText(['Mad', 'Sad', 'Experiments', 'Glad'])

  await page.getByRole('button', { name: 'Delete Experiments' }).click()
  await expect(columnHeadings).toHaveText(['Mad', 'Sad', 'Glad'])

  const mad = page.getByRole('region', { name: 'Mad' })
  await mad.getByLabel('New card in Mad').fill('Flaky tests')
  await mad.getByRole('button', { name: 'Add card' }).click()
  await page.getByRole('button', { name: 'Delete Mad' }).click()
  await expect(page.getByRole('alert')).toContainText('still has cards')
  await expect(columnHeadings).toHaveText(['Mad', 'Sad', 'Glad'])
})

test('only the author edits a card, and the facilitator can delete it', async ({
  browser,
}) => {
  const facilitator = await (await browser.newContext()).newPage()
  const participant = await (await browser.newContext()).newPage()
  await facilitator.goto('/')
  await expect(facilitator.getByLabel('Anonymous mode')).toBeChecked()
  await facilitator.getByRole('button', { name: 'Create board' }).click()
  const participantLink = await facilitator
    .getByLabel('Participant link')
    .inputValue()
  await participant.goto(participantLink)
  const good = participant.getByRole('region', { name: 'Good' })
  await good.getByLabel('New card in Good').fill('Fast reviews')
  await good.getByRole('button', { name: 'Add card' }).click()

  await expect(cardsIn(facilitator, 'Good')).toHaveText(['Fast reviews'])
  const facilitatorGood = facilitator.getByRole('region', { name: 'Good' })
  await expect(
    facilitatorGood.getByRole('button', { name: 'Edit card' }),
  ).toHaveCount(0)
  await expect(
    facilitatorGood.getByRole('button', { name: 'Delete card' }),
  ).toBeVisible()

  await good.getByRole('button', { name: 'Edit card' }).click()
  await good.getByLabel('Card text').fill('Faster reviews')
  await good.getByRole('button', { name: 'Save card' }).click()

  await expect(cardsIn(facilitator, 'Good')).toHaveText(['Faster reviews'])

  await facilitatorGood.getByRole('button', { name: 'Delete card' }).click()

  await expect(cardsIn(participant, 'Good')).toHaveCount(0)
})

import { expect, test, type Page } from '@playwright/test'

function cardsIn(page: Page, columnTitle: string) {
  return page.getByRole('region', { name: columnTitle }).getByRole('listitem')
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

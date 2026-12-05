import { expect, test, type Page } from '@playwright/test'

function cardsIn(page: Page, columnTitle: string) {
  return page.getByRole('region', { name: columnTitle }).getByRole('listitem')
}

test('a card added in one browser appears in another', async ({ browser }) => {
  const facilitator = await (await browser.newContext()).newPage()
  const participant = await (await browser.newContext()).newPage()

  await facilitator.goto('/')
  await facilitator.getByRole('button', { name: 'Create board' }).click()

  await expect(
    facilitator.getByRole('heading', { level: 1, name: 'Retrospective' }),
  ).toBeVisible()
  await expect(
    facilitator.getByRole('region').getByRole('heading', { level: 2 }),
  ).toHaveText(['Happiness', 'Good', 'Bad', 'Start', 'Stop', 'Kudos'])

  await participant.goto(facilitator.url())
  const good = participant.getByRole('region', { name: 'Good' })
  await good.getByLabel('New card in Good').fill('Fast reviews')
  await good.getByRole('button', { name: 'Add card' }).click()

  await expect(cardsIn(participant, 'Good')).toHaveText(['Fast reviews'])
  await expect(cardsIn(facilitator, 'Good')).toHaveText(['Fast reviews'])
})

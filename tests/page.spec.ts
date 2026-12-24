import { pathToFileURL } from 'node:url'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const settled = (page: Page) => expect(page.locator('.answer')).toHaveAttribute('aria-busy', 'false', { timeout: 40_000 })
const open = async (page: Page, name: string) => { await page.locator('.modes').getByRole('button', { name }).click(); await settled(page) }
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (e) => { throw e })
  await page.goto('/')
  await settled(page)
})

test.describe('moving day', () => {
  test('opens on a first answer that the test overturns', async ({ page }) => {
    await expect(page.locator('.answers')).toContainText('1 trip')
    await expect(page.locator('.tested')).toContainText('No. Two trips.')
    await expect(page.locator('.proof')).toContainText('The couch and the armchair can’t share a cargo van.')
    await expect(page.getByRole('img', { name: /Cargo van loaded with/ })).toBeVisible()
  })
  test('switching to the bigger truck brings it down to one trip', async ({ page }) => {
    await page.getByRole('button', { name: '10 ft truck' }).click()
    await settled(page)
    await expect(page.locator('.tested')).toContainText('Yes. One trip.')
    // The saved first answer was about the van, so it must not carry over to the truck.
    await expect(page.locator('.answers')).toContainText('What did your AI model say?')
  })
  test('answers plain words and compares them with what your AI model said', async ({ page }) => {
    await page.getByLabel(/Say what you’re moving/).fill('a couch, an armchair and 3 boxes in a cargo van')
    await page.getByRole('button', { name: 'Test it' }).click()
    await settled(page)
    await page.locator('.mine').getByRole('button', { name: '1', exact: true }).click()
    await expect(page.locator('.tested')).toContainText('That was too few.')
  })
  test('asks about a thing it doesn’t know, then counts it', async ({ page }) => {
    await page.getByRole('button', { name: 'Something odd' }).click()
    await settled(page)
    await expect(page.locator('.tested')).toContainText('Not counting the kayak.')
    await page.getByRole('group', { name: /kayak/ }).getByRole('button', { name: 'A couch' }).click()
    await settled(page)
    await expect(page.locator('.tested')).not.toContainText('kayak')
    await expect(page.locator('.sizes')).toContainText('kayak')
  })
  test('steps through the loading order', async ({ page }) => {
    await page.getByRole('slider', { name: 'Loading order' }).fill('2')
    await expect(page.locator('.steps')).toContainText('2 of 8')
  })
})

test.describe('cooking dinner', () => {
  test('says when it could be ready, and what would fix it', async ({ page }) => {
    await open(page, 'Cooking dinner')
    await expect(page.locator('.tested')).toContainText('No. 7:16 pm at the soonest.')
    await page.getByRole('button', { name: /Have a second oven/ }).click()
    await settled(page)
    await expect(page.locator('.tested')).toContainText(/Yes|Almost certainly/)
    await expect(page.getByLabel('Dishes in the oven at once')).toHaveValue('2')
  })
  test('tests again when a timing is changed', async ({ page }) => {
    await open(page, 'Cooking dinner')
    await page.getByLabel('Minutes for: Roast the chicken').fill('30')
    await settled(page)
    await expect(page.locator('.tested')).not.toContainText('No.')
  })
  test('shows what’s going on at any time', async ({ page }) => {
    await open(page, 'Cooking dinner')
    await page.getByRole('slider', { name: 'Time of day' }).fill('1000')
    await expect(page.locator('.steps')).toContainText('4:40 pm')
    await expect(page.locator('.steps')).toContainText('Roast the chicken')
  })
})

test.describe('running errands', () => {
  test('finds the order that the AI model missed', async ({ page }) => {
    await open(page, 'Running errands')
    await expect(page.locator('.answers .crossed')).toHaveText('No')
    await expect(page.locator('.tested')).toContainText('Yes, just. Done by 4:20 pm.')
    await expect(page.locator('.plan li').first()).toContainText('Gas station')
  })
})

test.describe('your own question', () => {
  test('tries what an AI model sent back', async ({ page }) => {
    await open(page, 'Your own question')
    await page.getByText('Bring your own question').click()
    await page.getByLabel(/Paste it into any AI model/).fill('Here it is: {"kind":"time","question":"Can I paint two doors by noon?","start":"9:00 am","by":"12:00 pm","steps":[{"name":"Paint door one","minutes":30,"uses":["me"]},{"name":"Dry door one","minutes":120,"after":["Paint door one"]},{"name":"Paint door two","minutes":30,"uses":["me"]},{"name":"Dry door two","minutes":120,"after":["Paint door two"]}]}')
    await page.getByRole('button', { name: 'Try it' }).click()
    await settled(page)
    await expect(page.locator('.asked')).toHaveText('Can I paint two doors by noon?')
    await expect(page.locator('.tested')).toContainText('Yes, just. Done by noon.')
  })
  test('explains a reply it can’t read', async ({ page }) => {
    await open(page, 'Your own question')
    await page.getByText('Bring your own question').click()
    await page.getByLabel(/Paste it into any AI model/).fill('Sorry, I can’t help with that.')
    await page.getByRole('button', { name: 'Try it' }).click()
    await expect(page.getByRole('alert')).toContainText('There’s no JSON in that.')
  })
  test('packs something that isn’t a van', async ({ page }) => {
    await open(page, 'Your own question')
    await page.getByRole('button', { name: 'Packing the car' }).click()
    await settled(page)
    await expect(page.locator('.tested')).toContainText('Probably')
    await expect(page.locator('.question')).toContainText('What is the stroller like?')
  })
})

test('a link to the film lands on the film', async ({ page }) => {
  await page.goto('about:blank')
  await page.goto('/#film')
  await settled(page)
  await expect(page.locator('#film video')).toBeInViewport({ ratio: 0.5 })
})

test('the one-file version works on its own, straight from a folder', async ({ page, context }) => {
  await context.setOffline(true)
  await page.goto(pathToFileURL('dist/tryfirst.html').href)
  await settled(page)
  await expect(page.locator('.tested')).toContainText('No. Two trips.')
  await open(page, 'Running errands')
  await expect(page.locator('.tested')).toContainText('Yes, just. Done by 4:20 pm.')
})

for (const [name, size] of [['a laptop', { width: 1440, height: 900 }], ['a phone', { width: 390, height: 844 }]] as const) {
  test(`has no accessibility faults and no sideways scroll on ${name}`, async ({ page }) => {
    await page.setViewportSize(size)
    for (const mode of ['Moving day', 'Cooking dinner', 'Running errands', 'Your own question']) {
      await open(page, mode)
      if (mode === 'Your own question') await page.getByText('Bring your own question').click()
      expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${mode}, ${v.id}: ${v.nodes[0].html.slice(0, 120)}`)).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    }
  })
}

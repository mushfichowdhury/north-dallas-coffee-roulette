import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const LOCKED = 'http://localhost:4174'
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' })
const title = (page: Page) => page.getByRole('heading', { level: 1 })

async function toFilters(page: Page) {
  await page.goto('/')
  await page.getByText('Plano', { exact: true }).click()
  await page.getByText('Frisco', { exact: true }).click()
  await button(page, 'Find coffee').click()
  await expect(button(page, /^Lock in/)).toBeVisible()
}

async function toResult(page: Page) {
  await button(page, 'Not this one').waitFor({ timeout: 10_000 })
  return (await title(page).textContent())!
}

/** axe, sideways scrolling, and the size of everything you can tap. */
async function checkScreen(page: Page, name: string) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`), `${name}: axe`).toEqual([])
  const { overflow, small } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    small: [...document.querySelectorAll<HTMLElement>('button, select, .choice, footer a, .main-button')]
      .filter((el) => el.offsetParent && (el.offsetHeight < 44 || el.offsetWidth < 44))
      .map((el) => `${el.textContent} ${el.offsetWidth}x${el.offsetHeight}`),
  }))
  expect.soft(overflow, `${name}: sideways scroll`).toBeLessThanOrEqual(0)
  expect.soft(small, `${name}: small targets`).toEqual([])
}

test('filter, lock in, spin, and rule one out', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await toFilters(page)
  await button(page, /^All filters/).click()
  await page.getByRole('dialog').getByText('4.3+').click()
  await button(page, /^Show \d+ shops$/).click()
  const count = Number((await title(page).textContent())!.match(/\d+/)![0])
  await button(page, `Lock in ${count} shops`).click()
  await expect(title(page)).toHaveText(`${count} shops, equal odds`)
  await button(page, 'Spin').click()
  const first = await toResult(page)
  const address = await page.getByText('Address').locator('+ dd').textContent()
  await page.waitForTimeout(700)
  await button(page, 'Not this one').click()
  await expect(title(page)).toHaveText(`${count - 1} shops, equal odds`)
  const second = await toResult(page)
  expect(`${second} ${await page.getByText('Address').locator('+ dd').textContent()}`).not.toBe(`${first} ${address}`)
  expect(errors).toEqual([])
})

test('Back moves one screen at a time and never searches again', async ({ page }) => {
  let searches = 0
  page.on('request', (r) => { if (r.url().endsWith('/api/shops')) searches++ })
  await toFilters(page)
  const matches = (await title(page).textContent())!
  await button(page, /^Lock in/).click()
  await button(page, 'Spin').click()
  await button(page, 'Skip').click()
  await toResult(page)
  await page.getByRole('link', { name: 'Privacy and terms' }).click()
  await page.getByRole('link', { name: 'Back to coffee' }).click()
  await expect(button(page, 'Not this one')).toBeVisible()
  await page.goBack()
  await expect(title(page)).toHaveText(matches)
  await page.goBack()
  await expect(title(page)).toHaveText('Where to?')
  await expect(page.getByLabel('Plano')).toBeChecked()
  await page.goForward()
  await expect(title(page)).toHaveText(matches)
  await button(page, 'Change place').click()
  await expect(title(page)).toHaveText('Where to?')
  await button(page, 'Find coffee').click()
  await expect(title(page)).toHaveText(matches)
  await button(page, /^Lock in/).click()
  await page.goBack()
  await expect(title(page)).toHaveText(matches)
  expect(searches).toBe(2)
})

test('the whole journey works from the keyboard', async ({ page }) => {
  await page.goto('/')
  await expect(title(page)).toBeFocused()
  /** Tabs to a control, the way someone without a mouse would. */
  const tabTo = async (name: RegExp) => {
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab')
      const label = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement
        return el.getAttribute('aria-label') ?? (el as HTMLInputElement).labels?.[0]?.textContent ?? el.textContent ?? ''
      })
      if (name.test(label)) return
    }
    throw new Error(`Tab never reached ${name}`)
  }
  await tabTo(/^Plano$/)
  await page.keyboard.press('Space')
  await tabTo(/^Find coffee$/)
  await page.keyboard.press('Enter')
  await expect(title(page)).toBeFocused()
  await expect(button(page, /^Lock in/)).toBeVisible()
  await tabTo(/^All filters/)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(button(page, /^All filters/)).toBeFocused()
  await tabTo(/^Lock in/)
  await page.keyboard.press('Enter')
  await expect(title(page)).toBeFocused()
  await tabTo(/^Spin$/)
  await page.keyboard.press('Enter')
  await toResult(page)
  await expect(title(page)).toBeFocused()
  await page.waitForTimeout(700)
  await tabTo(/^Not this one$/)
  await page.keyboard.press('Enter')
  await toResult(page)
})

test('with reduced motion the wheel never turns', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await toFilters(page)
  await button(page, /^Lock in/).click()
  await button(page, 'Spin').click()
  await expect(button(page, 'Picked')).toBeVisible({ timeout: 1500 })
  await toResult(page)
})

for (const width of [390, 320, 1280]) {
  test(`every screen is accessible at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(LOCKED)
    await expect(page.getByLabel('Passcode')).toBeVisible()
    await button(page, 'Enter').click()
    await checkScreen(page, 'passcode')
    await page.goto('/#privacy')
    await expect(title(page)).toHaveText('Privacy and terms')
    await checkScreen(page, 'privacy')
    await page.goto('/')
    await button(page, 'Near me').waitFor()
    await checkScreen(page, 'cities')
    await toFilters(page)
    await checkScreen(page, 'filter')
    await button(page, /^All filters/).click()
    await checkScreen(page, 'filter sheet')
    await page.keyboard.press('Escape')
    await button(page, /^Lock in/).click()
    await checkScreen(page, 'spin')
    await button(page, 'Spin').click()
    await button(page, 'Skip').click()
    await toResult(page)
    await checkScreen(page, 'result')
  })
}

test('shops stay behind the passcode', async ({ page }) => {
  const ask = () => page.request.post(`${LOCKED}/api/shops`, { data: { city: 'plano' } })
  expect((await ask()).status()).toBe(401)
  await page.goto(LOCKED)
  await page.getByLabel('Passcode').fill('decaf')
  await button(page, 'Enter').click()
  await expect(page.getByRole('alert')).toContainText("isn't right")
  await page.getByLabel('Passcode').fill('beans')
  await button(page, 'Enter').click()
  await expect(button(page, 'Find coffee')).toBeVisible()
  await page.reload()
  await expect(button(page, 'Find coffee')).toBeVisible()
})

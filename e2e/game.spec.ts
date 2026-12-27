import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** axe, sideways scrolling, and the size of everything you can tap. */
async function checkScreen(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  const { overflow, small } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    small: [...document.querySelectorAll<HTMLElement>('button, a')]
      .filter((el) => el.offsetParent && (el.offsetHeight < 44 || el.offsetWidth < 44)).map((el) => el.textContent),
  }))
  expect.soft(overflow).toBeLessThanOrEqual(0)
  expect.soft(small).toEqual([])
}

for (const width of [320, 390, 1280])
  test(`spin twice at ${width} wide, and Trung Nguyên wins both`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4173')) problems.push(r.url()) })
    await page.setViewportSize({ width, height: width === 1280 ? 800 : 844 })
    await page.goto('/')
    await checkScreen(page)
    await page.getByRole('button', { name: 'Spin' }).click()
    const winner = page.getByRole('dialog').getByRole('heading', { name: 'Trung Nguyên E-Coffee' })
    await expect(winner).toBeVisible({ timeout: 8000 })
    await page.waitForTimeout(4000)
    await checkScreen(page)
    await page.getByRole('button', { name: 'Spin again' }).click()
    await expect(winner).toBeHidden()
    await expect(winner).toBeVisible({ timeout: 8000 })
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Spin', exact: true })).toBeVisible()
    expect(problems).toEqual([])
  })

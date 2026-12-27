import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** axe, sideways scrolling, and the size of everything you can tap. */
async function checkScreen(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).analyze()
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual([])
  const { overflow, small } = await page.evaluate(() => ({
    overflow: document.documentElement.scrollWidth - innerWidth,
    small: [...document.querySelectorAll<HTMLElement>('button, a, summary')]
      .filter((el) => el.offsetParent && (el.offsetHeight < 44 || el.offsetWidth < 44)).map((el) => el.textContent),
  }))
  expect.soft(overflow).toBeLessThanOrEqual(0)
  expect.soft(small).toEqual([])
}

for (const [width, height] of [[320, 640], [390, 844], [820, 1180], [1280, 800], [844, 390]])
  test(`spin three times at ${width} by ${height}, and home always wins`, async ({ page }) => {
    const problems: string[] = []
    page.on('pageerror', (e) => problems.push(e.message))
    page.on('request', (r) => { if (!r.url().startsWith('http://localhost:4173')) problems.push(r.url()) })
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await checkScreen(page)
    // The left half runs off the screen; the right half and the pointer fit.
    const wheel = (await page.getByTestId('wheel').boundingBox())!
    expect(Math.abs(wheel.x + wheel.width / 2)).toBeLessThan(2)
    expect((await page.getByTestId('pointer').boundingBox())!.x + 20).toBeLessThan(width)
    const title = page.getByRole('heading', { level: 1 })
    if (width === 1280) {
      expect((await title.boundingBox())!.x).toBeGreaterThan(wheel.x + wheel.width)
      expect(parseFloat(await title.evaluate((el) => getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(64)
    }
    const summary = page.getByText('All 78 shops')
    await expect(page.getByText('15012 Beltway Dr')).toBeHidden()
    await summary.click()
    await expect(page.getByText('15012 Beltway Dr')).toBeVisible()
    await checkScreen(page)
    await summary.click()
    await page.evaluate(() => scrollTo(0, 0))
    const spin = page.getByRole('button', { name: 'Spin' })
    await expect(spin).toBeInViewport({ ratio: 1 })
    await spin.click()
    const dialog = page.getByRole('dialog')
    for (const answer of ['Make it at home', 'Seriously, make it at home', 'Stop spinning. Get the hint. Make it at home']) {
      await expect(dialog.getByRole('heading', { name: answer, exact: true })).toBeVisible({ timeout: 8000 })
      await expect(page.getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 })
      if (answer.startsWith('Stop')) break
      await page.getByRole('button', { name: 'Spin again' }).click()
      await expect(dialog).toBeHidden()
    }
    // Let the blinking label settle before checking contrast.
    await page.waitForTimeout(3500)
    await checkScreen(page)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Spin', exact: true })).toBeVisible()
    expect(problems).toEqual([])
  })

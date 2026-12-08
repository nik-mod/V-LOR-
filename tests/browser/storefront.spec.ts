import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

test('full-bleed homepage links through to the launch collection', async ({ page }) => {
  const failures: string[] = []
  page.on('pageerror', (error) => failures.push(error.message))
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const hero = await page.locator('.hero').boundingBox()
  expect(hero).toMatchObject({ x: 0, y: 0, width: 1440 })
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Made to be seen.')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main-content')).toBeFocused()
  await expect(page.getByRole('button', { name: 'Subscribe' })).toBeAttached()
  await page.locator('.hero-cta').click()
  await expect(page).toHaveURL(/\/collections\/the-art-of-contrast$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('The Art of Contrast')
  expect(failures).toEqual([])
})

test('guest can save, buy through the demo flow and clear their bag', async ({ page }) => {
  await page.goto('/product/sculpture-jacket')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Sculpture Jacket')
  await page.getByRole('button', { name: /^Save / }).first().click()
  await page.goto('/wishlist')
  await expect(page.getByRole('main')).toContainText('Sculpture Jacket')
  await page.goto('/product/sculpture-jacket')
  await page.getByRole('button', { name: /add to bag/i }).click()
  await expect(page.getByRole('status')).toHaveText(/select a size/i)
  await page.getByLabel('Size', { exact: true }).selectOption('S')
  await page.getByRole('button', { name: /add to bag/i }).click()
  await page.getByRole('link', { name: 'View bag' }).click()
  await page.getByRole('button', { name: /increase quantity/i }).click()
  await page.reload()
  await expect(page.getByRole('main')).toContainText('Sculpture Jacket')
  await page.getByRole('link', { name: 'Continue to checkout' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Demonstration checkout')
  await page.getByRole('button', { name: 'Place demo order' }).click()
  await expect(page.getByText('Demo order complete.')).toBeVisible()
  await page.goto('/cart')
  await expect(page.getByText('Your bag is empty.')).toBeVisible()
})

test('search filters seed catalog and unknown routes render a branded result', async ({ page }) => {
  await page.goto('/shop?search=nocturne')
  await expect(page.getByRole('main')).toContainText('Nocturne Coat')
  await expect(page.getByRole('main')).not.toContainText('Sculpture Jacket')
  await page.goto('/not-a-velor-route')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Out of frame.')
})

test('mobile hero and storefront are full bleed and have no horizontal scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  for (const path of ['/', '/shop', '/product/sculpture-jacket', '/contact', '/lookbook']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  }
  await page.goto('/')
  expect(await page.locator('.hero').boundingBox()).toMatchObject({ x: 0, y: 0, width: 390 })
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(results.violations).toEqual([])
})

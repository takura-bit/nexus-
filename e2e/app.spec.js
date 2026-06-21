const { test, expect, _electron: electron } = require('@playwright/test')
const path = require('path')

const root = path.join(__dirname, '..')

// Launches the built Electron app (run `npm run build` first) and exercises the
// core flows: render, agent switching, command palette, agents guide.
test.describe('NEXUS app', () => {
  let app
  let page

  test.beforeAll(async () => {
    app = await electron.launch({
      args: [root],
      env: { ...process.env, NODE_ENV: 'production' }
    })
    page = await app.firstWindow()
    await page.waitForLoadState('domcontentloaded')
  })

  test.afterAll(async () => {
    await app?.close()
  })

  test('renders the sidebar with built-in agents', async () => {
    await expect(page.locator('.sidebar__title')).toHaveText('NEXUS')
    const names = page.locator('.agent-item__name')
    await expect(names).toHaveCount(2)
    await expect(names.nth(0)).toHaveText('ATLAS')
    await expect(names.nth(1)).toHaveText('NOVA')
  })

  test('switches the active agent', async () => {
    await page.locator('.agent-item__name', { hasText: 'NOVA' }).click()
    await expect(page.locator('.chat__agent-name')).toHaveText('NOVA')
  })

  test('opens the command palette via the Navigate button', async () => {
    await page.locator('.sidebar__nav').first().click()
    await expect(page.locator('.palette__input')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.palette__input')).toHaveCount(0)
  })

  test('opens the agents guide', async () => {
    await page.locator('.sidebar__nav').nth(1).click()
    await expect(page.locator('.guide__card')).toHaveCount(2)
    await page.locator('.modal__close').click()
  })
})

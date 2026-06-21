const { defineConfig } = require('@playwright/test')

// E2E tests drive the built Electron app directly (see e2e/app.spec.js).
module.exports = defineConfig({
  testDir: './e2e',
  timeout: 60000,
  fullyParallel: false,
  workers: 1,
  reporter: 'list'
})

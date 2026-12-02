import { defineConfig, devices } from "@playwright/test"

const mockPort = process.env.MOCK_API_PORT ?? "18081"

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: "http://localhost:18080",
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], timezoneId: "UTC" },
    },
  ],
  webServer: [
    {
      command: "node e2e/mock-api.ts",
      url: `http://127.0.0.1:${mockPort}/healthz`,
      env: { MOCK_API_PORT: mockPort },
      reuseExistingServer: false,
    },
    {
      command: "pnpm build && pnpm start",
      url: "http://localhost:18080",
      env: {
        PORT: "18080",
        GLANCED_API_URL: `http://127.0.0.1:${mockPort}`,
        NEXT_TELEMETRY_DISABLED: "1",
      },
      timeout: 240_000,
      reuseExistingServer: false,
    },
  ],
})

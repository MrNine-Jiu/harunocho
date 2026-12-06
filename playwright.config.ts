import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests",
  workers: 1,
  use: {
    baseURL: "http://127.0.0.1:5189",
    channel: process.env.CHROME_CHANNEL || undefined,
    viewport: {width:1440,height:900},
  },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --port 5189 --strictPort",
    url: "http://127.0.0.1:5189",
    reuseExistingServer: false,
  },
});

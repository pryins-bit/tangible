import { expect, test } from "@playwright/test";

test("loading becomes a deliberate start and never autoplays", async ({ page }, testInfo) => {
  if (testInfo.project.name === "mobile-webkit") await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/?arrival");

  const screen = page.locator(".xv-start-screen");
  await expect(screen).toHaveAttribute("data-state", "loading");
  await expect(page.locator(".xv-start-title")).toHaveText("The unit circle");
  await expect(page.locator(".xv-start-promise")).toHaveCount(0);
  await expect(page.locator(".xv-start-meta")).toHaveCount(0);
  await expect(page.locator(".xv-start-button")).toBeDisabled();
  await expect(page.locator("canvas")).toBeVisible();
  const card = await page.locator(".xv-start-content").boundingBox();
  const player = await page.locator(".xv-player").boundingBox();
  expect(card!.width).toBeLessThanOrEqual(player!.width - 12);
  expect(card!.height).toBeLessThan(player!.height * 0.95);
  await expect(screen).toHaveCSS("background-color", "rgba(4, 8, 15, 0.46)");
  await expect.poll(() => page.evaluate(() => (window as any).__player.clock.playing)).toBe(false);

  await expect(screen).toHaveAttribute("data-state", "ready");
  await expect(page.locator(".xv-start-status")).toHaveText("준비 완료");
  await page.locator(".xv-start-button").click();
  await expect(screen).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as any).__player.clock.playing)).toBe(true);
});

test("static-style blob narration remains playable", async ({ page }, testInfo) => {
  if (testInfo.project.name === "mobile-webkit") await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/?arrival=blob");
  const screen = page.locator(".xv-start-screen");
  await expect(screen).toHaveAttribute("data-state", "ready");
  await page.locator(".xv-start-button").click();
  await expect(screen).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => (window as any).__player.clock.playing)).toBe(true);
});

test("portrait learners can start by keyboard and review five seconds at a time", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/?arrival");
  const start = page.getByRole("button", { name: "학습 시작" });
  await expect(start).toBeEnabled();
  await page.keyboard.press("Tab");
  await expect(start).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator(".xv-start-screen")).toHaveCount(0);
  await page.getByRole("button", { name: "일시정지", exact: true }).click();
  await page.getByRole("button", { name: "5초 앞으로" }).click();
  await expect.poll(() => page.evaluate(() => window.__player.clock.t)).toBeGreaterThanOrEqual(5);
  await page.getByRole("button", { name: "5초 뒤로" }).click();
  await expect.poll(() => page.evaluate(() => window.__player.clock.t)).toBeLessThan(2);
  await expect(page.getByRole("button", { name: "재생", exact: true })).toBeVisible();
});

test("phone landscape shows the lesson introduction", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/?arrival");
  await expect(page.locator(".xv-start-screen")).toBeVisible();
});

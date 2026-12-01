import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";

test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

test("the same bundled lesson can be read before starting or downloaded without JavaScript", async ({ page, browser }) => {
  await page.goto("/multi/index.html");
  await page.getByRole("link", { name: "글로 읽기", exact: true }).tap();
  await expect(page).toHaveURL(/\/multi\/reading\/lesson\.html$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/unit circle/i);
  await page.locator('a[href="../index.html"]').tap();
  await expect(page.getByRole("button", { name: "학습 시작", exact: true })).toBeVisible();

  const offlineReader = await browser.newContext({ javaScriptEnabled: false });
  try {
    const doc = await offlineReader.newPage();
    await doc.goto(page.url());
    const nav = doc.getByRole("navigation", { name: "읽기 자료" });
    await expect(nav.getByRole("link")).toHaveCount(4);
    for (const [name, filename] of [["EPUB 받기", "lesson.epub"], ["위키 원본 ZIP", "lesson-wiki.zip"], ["MDX 원본 ZIP", "lesson-mdx.zip"]] as const) {
      const pending = doc.waitForEvent("download");
      await nav.getByRole("link", { name, exact: true }).click();
      const file = await pending;
      expect(file.suggestedFilename()).toBe(filename);
      expect((await readFile((await file.path())!)).subarray(0, 4)).toEqual(Buffer.from([80, 75, 3, 4]));
    }
    await nav.getByRole("link", { name: "웹에서 읽기" }).click();
    await expect(doc.getByRole("heading", { level: 1 })).toHaveText(/unit circle/i);
  } finally {
    await offlineReader.close();
  }
});

test("manual steps keep the scene and captions paused across touch, keyboard, and reload", async ({ page }) => {
  await page.goto("/multi/index.html");
  await page.getByRole("button", { name: "학습 시작", exact: true }).tap();
  await page.getByRole("button", { name: "화면 설정", exact: true }).tap();
  await page.getByRole("combobox", { name: "이동 단위", exact: true }).selectOption("step");
  const play = page.getByRole("button", { name: "재생", exact: true });
  const forward = page.getByRole("button", { name: "다음 설명", exact: true });
  await expect(play).toBeVisible();
  await forward.tap();
  await expect(page.locator(".xv-captions")).toHaveText("At zero degrees, it is one.");
  const at = await page.evaluate(() => window.__player.clock.t);
  await forward.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".xv-captions")).toContainText("Turn through ninety");
  await page.keyboard.press("ArrowLeft");
  await expect.poll(() => page.evaluate(() => window.__player.clock.t)).toBe(at);
  await expect(play).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "학습 시작", exact: true }).tap();
  await expect(play).toBeVisible();
  await expect(forward).toBeVisible();
});

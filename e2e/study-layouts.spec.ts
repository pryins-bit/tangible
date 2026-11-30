import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 360, height: 780 }, hasTouch: true });

test("all five study layouts work on a portrait phone in the published lesson", async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/multi/index.html");
  const chooser = page.getByRole("combobox", { name: "학습 화면 선택" });
  await expect(chooser).toBeHidden();
  await page.getByRole("button", { name: "학습 시작", exact: true }).tap();
  await page.getByRole("button", { name: "일시정지", exact: true }).tap();
  await expect(chooser).toHaveValue("focus");
  await expect(chooser.locator("option")).toHaveCount(5);
  const section = page.getByRole("region", { name: "학습 화면", exact: true });

  async function checkLayout(layout: string) {
    await expect(section).toHaveAttribute("data-layout", layout);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
    const targets = section.locator("button:visible, select:visible, textarea:visible");
    for (const control of await targets.all()) {
      const bounds = (await control.boundingBox())!;
      expect(bounds.width).toBeGreaterThanOrEqual(44);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
    }
    await section.scrollIntoViewIfNeeded();
    await page.screenshot({ path: testInfo.outputPath(`portrait-${layout}.png`) });
  }

  await checkLayout("focus");
  await chooser.selectOption("chapters");
  await section.getByRole("button", { name: /Cosine as a graph/ }).tap();
  await expect(page.getByRole("heading", { name: "Cosine as a graph", exact: true })).toBeVisible();
  await checkLayout("chapters");

  await chooser.selectOption("transcript");
  const firstLine = section.locator(".xv-study-entry button:visible").first();
  await firstLine.focus();
  await page.keyboard.press("Enter");
  await expect(firstLine).toHaveAttribute("aria-current", "true");
  await checkLayout("transcript");

  await chooser.selectOption("recall");
  await section.getByRole("button", { name: "정답 확인" }).tap();
  await expect(section.locator(".xv-study-response")).toHaveText(/On the unit circle/);
  await section.getByRole("button", { name: "다음", exact: true }).tap();
  await expect(section.getByRole("button", { name: "정답 확인" })).toHaveAttribute("aria-expanded", "false");
  await checkLayout("recall");

  await chooser.selectOption("notes");
  await section.getByRole("textbox", { name: "이 장면에 메모" }).fill("반 바퀴에서 다시 확인");
  await section.getByRole("button", { name: /노트 저장/ }).tap();
  await expect(section.getByRole("status")).toContainText("저장했습니다");
  await checkLayout("notes");

  await page.reload();
  await page.getByRole("button", { name: "학습 시작", exact: true }).tap();
  await chooser.selectOption("notes");
  await section.getByRole("button", { name: /메모 위치로 이동/ }).tap();
  await expect(section.getByText("반 바퀴에서 다시 확인")).toBeVisible();
  expect(errors).toEqual([]);
});

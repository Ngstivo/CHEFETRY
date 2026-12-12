import { test, expect } from "@playwright/test";
for (const width of [390, 1440]) {
  test("Opening, skip and replay at " + width, async ({ page }, info) => {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const intro = page.getByRole("dialog", { name: "CHEFETRY" });
    await expect(intro).toBeVisible();
    await expect(intro.getByText("Sound on")).toHaveCount(0);
    await expect(intro.locator("p")).toHaveText(
      "Where chefs create experiences.",
    );
    await intro.click({ position: { x: 12, y: 120 } });
    await page.waitForFunction(
      () => document.querySelector("audio")!.currentTime > 0.15,
      null,
      { timeout: 5000 },
    );
    await page.waitForFunction(
      () =>
        document
          .querySelector(".signature p span:last-child")
          ?.getAnimations()[0]?.playState === "finished",
    );
    await page.screenshot({
      path: info.outputPath("opening.jpg"),
      quality: 84,
    });
    await intro.getByRole("button", { name: "Enter" }).click();
    await expect(intro).not.toBeVisible();
    expect(
      await page
        .locator(".overture audio")
        .evaluate((a: HTMLAudioElement) => a.paused),
    ).toBe(true);
    await page.reload();
    await expect(page.getByPlaceholder("Enter your city")).toBeVisible();
    await expect(intro).not.toBeVisible();
    await page.getByRole("button", { name: "Replay intro" }).click();
    await expect(intro).toBeVisible();
    await expect(intro.getByText("Sound on")).toHaveCount(0);
    await expect(intro.getByText("Mute")).toBeVisible();
    await intro.getByText("Mute").click();
    await intro.click({ position: { x: 12, y: 120 } });
    await expect(intro.getByText("Unmute")).toBeVisible();
    await expect(intro.locator("audio")).toHaveJSProperty("muted", true);
    await page.keyboard.press("Escape");
    await expect(intro).not.toBeVisible();
  });
}
test("Automatic entry and accessible bypasses", async ({ page }) => {
  await page.goto("/?view=studio");
  await expect(page.locator("dialog")).toHaveCount(0);
  await page.goto("/#how");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.goto("/?intro=check");
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).not.toBeVisible({ timeout: 13500 });
  await page.evaluate(() => sessionStorage.clear());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.getByPlaceholder("Enter your city").fill("Warsaw");
});

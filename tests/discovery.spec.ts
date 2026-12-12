import { test, expect } from "@playwright/test";
for (const width of [390, 1440]) {
  test("discovery and navigation " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Exceptional dining",
    );
    await expect(
      page.getByText("Private dining", { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await expect(
      page.getByText("Restaurant chefs at home", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText(/The restaurant sends a chef from its team/),
    ).toBeVisible();
    await page.getByRole("button", { name: "Next dish" }).click();
    await expect(page.getByText("Scallops & garden peas")).toBeVisible();
    await page.getByRole("button", { name: "Previous dish" }).click();
    await expect(page.getByText("Lobster tagliatelle")).toBeVisible();
    if (width === 1440) {
      await page.getByRole("button", { name: "Pause motion" }).click();
      await expect(
        page.getByRole("button", { name: "Resume motion" }),
      ).toBeVisible();
    }
    await page.getByPlaceholder("Enter your city").fill("Warsaw");
    await page.getByPlaceholder("Add guests").fill("4");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Choose a restaurant",
    );
    await expect(page.locator("input[name=city]")).toHaveValue("Warsaw");
    await expect(page.locator("input[name=guests]")).toHaveValue("4");
    await page.goto("/?view=staff");
    await expect(page.getByText("My assignments")).toHaveCount(0);
  });
}

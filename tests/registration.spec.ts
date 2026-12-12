import { test, expect } from "@playwright/test";
test("Restaurant signup preserves context and validates new passwords", async ({
  page,
}) => {
  await page.goto("/?view=studio");
  if (
    await page.getByText("Account services are awaiting configuration.").count()
  ) {
    test.skip(true, "Requires a configured Supabase URL and public key");
  }
  await page.locator("main input[name=email]").fill("validation@example.com");
  await page.locator("main input[name=password]").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(
    page.getByRole("heading", { name: "Restaurant registration" }),
  ).toBeVisible();
  await expect(
    page.getByText("Choose a password with at least 10 characters."),
  ).toBeVisible();
  await page
    .context()
    .addCookies([
      {
        name: "auth_destination",
        value: "studio",
        url: new URL("/auth", page.url()).href,
      },
    ]);
  await page.goto("/auth");
  await expect(
    page.getByRole("heading", { name: "Restaurant registration" }),
  ).toBeVisible();
  await expect(
    page.getByText(/could not complete the email link/),
  ).toBeVisible();
});

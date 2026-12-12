import { test, expect } from "@playwright/test";
test("hot dishes, dessert, reduced motion and responsive controls", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.setViewportSize({ width: 980, height: 850 });
  await page.goto("/");
  const steam = page.locator("canvas.steam");
  await steam.waitFor();
  const active = await steam.evaluate(async (node: HTMLCanvasElement) => {
    const gl = node.getContext("webgl");
    if (!gl) return "no gpu";
    for (let i = 0; i < 120; i++) {
      await new Promise(requestAnimationFrame);
      const program = gl.getParameter(gl.CURRENT_PROGRAM);
      const uniform = program ? gl.getUniformLocation(program, "tick") : null;
      if (
        program &&
        gl.getProgramParameter(program, gl.LINK_STATUS) &&
        uniform &&
        gl.getUniform(program, uniform) > 0
      )
        return "drawing";
    }
    return "failed";
  });
  console.log("WebGL:", active);
  expect(active).not.toBe("failed");
  await page.getByRole("button", { name: "Previous dish" }).click();
  await expect(steam).toHaveCount(0);
  await page.getByRole("button", { name: "Next dish" }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(steam).not.toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pause motion" }),
  ).not.toBeVisible();
  await page.locator("#occasions").scrollIntoViewIfNeeded();
  await expect(
    page.getByText("Private dining", { exact: true }),
  ).toBeInViewport();
  await page.screenshot({ path: "test-results/occasions.jpg", quality: 80 });
  expect(errors).toEqual([]);
});

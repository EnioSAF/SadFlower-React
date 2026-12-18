import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("version", "1.2.0");
    localStorage.setItem("hasVisited", "true");
    localStorage.setItem("sadflower-privacy-v1", '{"analytics":false,"externalMedia":false}');
  });
});

test("Articles.exe loads both sections through the narrowed blog contract", async ({ page }) => {
  await page.route("**/api/blogs?*", async (route) => {
    const featured = new URL(route.request().url()).searchParams.get("featured");
    if (featured !== "true" && featured !== "false") {
      await route.fulfill({ status: 400, json: { error: "Invalid feature selection" } });
      return;
    }
    await route.fulfill({
      json: {
        data: [{
          id: featured === "true" ? 1 : 2,
          Title: featured === "true" ? "Article en vedette" : "Article du journal",
          Summary: "Annonce SadFlower",
          Category: "Music",
          createdAt: "2026-12-01T10:00:00Z",
        }],
      },
    });
  });

  await page.goto("/");
  const icon = page.getByAltText("Articles.exe");
  await expect.poll(() => icon.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await icon.click();

  await expect(page.getByRole("cell", { name: "Article en vedette" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Article du journal" })).toBeVisible();
});

test("an expired session returns to the sign-in flow", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("authToken", "expired-test-session");
  });
  await page.route("**/api/users/me", async (route) => {
    const headers = {
      "access-control-allow-origin": "*",
      "access-control-allow-headers": "authorization",
      "access-control-allow-methods": "GET, OPTIONS",
    };
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({ status: 401, headers, json: { error: "Session expired" } });
  });
  await page.route("**/api/blogs?*", (route) => route.fulfill({ json: { data: [] } }));

  await page.goto("/");

  await expect.poll(() => page.evaluate(() => localStorage.getItem("authToken"))).toBeNull();
  await page.getByRole("button", { name: "Start" }).click();
  await page.getByRole("button", { name: /SignIn/ }).click();
  await expect(page.getByRole("heading", { name: "SignIn" })).toBeVisible();
});

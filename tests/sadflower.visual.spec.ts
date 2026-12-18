import { expect, test } from "@playwright/test";

test.describe("SadFlower visual smoke", () => {
  test("home desktop renders visible first screen", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    await expect(page.getByAltText("Overlay Image")).toBeVisible();
    const screenshot = await page.screenshot({
      fullPage: true,
      animations: "disabled",
    });

    expect(screenshot.byteLength).toBeGreaterThan(10_000);
  });

  test("MyWork icon opens faux browser window", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("version", "1.2.0");
      localStorage.setItem("hasVisited", "true");
      localStorage.setItem("sadflower-privacy-v1", '{"analytics":false,"externalMedia":false}');
    });
    await page.goto("/");
    await page.getByAltText("MyWork.exe").click();
    await expect(page.getByText("MyWork.exe", { exact: true }).last()).toBeVisible();
    await expect(page.getByText("WELCOME TO MY WORK")).toBeVisible();
    await page.getByRole("button", { name: /Ask about it/ }).first().click();
    await expect(page.getByText("Quick quote / reservation")).toBeVisible();
  });

  test("WhoAmI keeps its title fixed while its content scrolls", async ({ page }, testInfo) => {
    if (testInfo.project.name === "chromium") {
      await page.setViewportSize({ width: 700, height: 615 });
    }
    await page.addInitScript(() => {
      localStorage.setItem("version", "1.2.0");
      localStorage.setItem("hasVisited", "true");
      localStorage.setItem("sadflower-privacy-v1", '{"analytics":false,"externalMedia":false}');
    });
    await page.goto("/");
    await page.getByAltText("WhoAmI.exe").click();

    const windowBody = page.locator(".window-body");
    const title = page.getByRole("heading", { name: "Who Am I" });
    const scrollContent = page.locator(".whoami-scroll-content");
    const timeline = page.locator(".section-timeline");
    const [titleBefore, bodyMetrics] = await Promise.all([
      title.boundingBox(),
      windowBody.evaluate((element) => ({
        clientHeight: element.clientHeight,
        scrollHeight: element.scrollHeight,
      })),
    ]);
    if (!titleBefore) throw new Error("WhoAmI title layout is unavailable.");
    expect(bodyMetrics.scrollHeight - bodyMetrics.clientHeight).toBeLessThanOrEqual(1);
    expect(await scrollContent.evaluate((element) => element.scrollHeight > element.clientHeight)).toBe(true);

    const [gitCalendarBox, chatContentBox, timelineContentBox] = await Promise.all([
      page.locator(".GitCalendar").boundingBox(),
      page.locator(".ChatGPT").boundingBox(),
      timeline.boundingBox(),
    ]);
    if (!gitCalendarBox || !chatContentBox || !timelineContentBox) {
      throw new Error("WhoAmI section content layout is unavailable.");
    }
    expect(gitCalendarBox.y + gitCalendarBox.height).toBeLessThanOrEqual(chatContentBox.y + 1);
    expect(chatContentBox.y + chatContentBox.height).toBeLessThanOrEqual(timelineContentBox.y + 1);

    await scrollContent.evaluate((element) => {
      element.scrollTop = element.clientHeight * 0.95;
    });
    await page.waitForTimeout(2_000);
    const [chatBox, timelineTransitionBox] = await Promise.all([
      page.locator(".section-chatGPT").boundingBox(),
      timeline.boundingBox(),
    ]);
    if (!chatBox || !timelineTransitionBox) throw new Error("WhoAmI section transition is unavailable.");
    const sectionOverlap = Math.max(
      0,
      Math.min(chatBox.y + chatBox.height, timelineTransitionBox.y + timelineTransitionBox.height)
        - Math.max(chatBox.y, timelineTransitionBox.y),
    );
    expect(sectionOverlap).toBeLessThanOrEqual(1);

    await scrollContent.evaluate((element) => {
      element.scrollTop = element.scrollHeight;
    });
    await page.waitForTimeout(2_000);

    const [titleAfter, scrollContentBox, timelineBox] = await Promise.all([
      title.boundingBox(),
      scrollContent.boundingBox(),
      timeline.boundingBox(),
    ]);
    if (!titleAfter || !scrollContentBox || !timelineBox) throw new Error("WhoAmI scroll layout is unavailable.");

    expect(Math.abs(titleAfter.y - titleBefore.y)).toBeLessThanOrEqual(1);
    const bottomGap = scrollContentBox.y + scrollContentBox.height - (timelineBox.y + timelineBox.height);
    expect(Math.abs(bottomGap)).toBeLessThanOrEqual(2);
  });

  test("privacy setup gates optional services after boot", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("version", "1.2.0");
      localStorage.setItem("hasVisited", "true");
      localStorage.removeItem("sadflower-privacy-v1");
    });
    await page.goto("/");
    await expect(page.getByRole("dialog", { name: /Configuration de confidentialité/ })).toBeVisible();
    const consentBox = await page.getByRole("dialog", { name: /Configuration de confidentialité/ }).boundingBox();
    if (!consentBox) throw new Error("La fenêtre de confidentialité est introuvable.");
    expect(consentBox.x).toBeGreaterThanOrEqual(0);
    expect(consentBox.y).toBeGreaterThanOrEqual(0);
    expect(consentBox.x + consentBox.width).toBeLessThanOrEqual(page.viewportSize().width);
    expect(consentBox.y + consentBox.height).toBeLessThanOrEqual(page.viewportSize().height);
    await page.getByRole("button", { name: "Refuser l’optionnel" }).click();
    await expect(page.getByRole("dialog", { name: /Configuration de confidentialité/ })).toBeHidden();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("sadflower-privacy-v1"))).toBe('{"analytics":false,"externalMedia":false}');

    await page.getByAltText("Twitch.exe").click();
    await expect(page.getByRole("heading", { name: "Contenu externe bloqué" })).toBeVisible();
    await page.getByRole("button", { name: "Autoriser Twitch" }).click();
    await expect.poll(() => page.evaluate(() => localStorage.getItem("sadflower-privacy-v1"))).toBe('{"analytics":false,"externalMedia":true}');
  });

  test("MentionLegal behaves like a physical point-and-click book", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile-chrome", "La scène mobile plein écran sera conçue séparément.");
    await page.addInitScript(() => {
      localStorage.setItem("version", "1.2.0");
      localStorage.setItem("hasVisited", "true");
      localStorage.setItem("sadflower-privacy-v1", '{"analytics":false,"externalMedia":false}');
    });
    await page.goto("/");
    await page.getByAltText("MentionLegal.exe").click();
    await expect(page.getByRole("dialog", { name: "MentionLegal.exe" })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Legal Library/ })).toBeVisible();
    await page.getByRole("button", { name: "Ouvrir le registre" }).click();
    await expect(page.getByRole("heading", { name: "Le registre de bord" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("heading", { name: "Sommaire" })).toBeVisible();
    await page.locator(".contents-page").getByRole("button", { name: /RGPD/ }).click();
    await expect(page.getByRole("heading", { name: "Vie privée & données personnelles" })).toBeVisible();
    await page.waitForTimeout(200);
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("heading", { name: "API et données" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("heading", { name: "Vie privée & données personnelles" })).toBeVisible();
    for (let turn = 0; turn < 3; turn += 1) {
      await page.keyboard.press("ArrowLeft");
      await expect(page.locator(".book-leaf.is-active-turn")).toHaveCount(0);
    }
    await expect(page.getByRole("heading", { name: "Sommaire" })).toBeVisible();
    await page.locator(".contents-page").getByRole("button", { name: /CGV/ }).click();
    await expect(page.getByRole("heading", { name: "Conditions générales de vente" })).toBeVisible();
    await page.waitForTimeout(200);
    for (let turn = 0; turn < 3; turn += 1) {
      await page.keyboard.press("ArrowRight");
      await expect(page.locator(".book-leaf.is-active-turn")).toHaveCount(0);
    }
    await expect(page.getByRole("button", { name: "Rouvrir le registre" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Fin du registre" })).toBeVisible();
    await page.getByRole("button", { name: "Fermer le livre" }).click();
    await expect(page.getByRole("dialog", { name: "MentionLegal.exe" })).toBeHidden();
  });

  test("MentionLegal keeps turned verso bookmarks compact", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile-chrome", "La scène mobile plein écran sera conçue séparément.");
    await page.addInitScript(() => {
      localStorage.setItem("version", "1.2.0");
      localStorage.setItem("hasVisited", "true");
      localStorage.setItem("sadflower-privacy-v1", '{"analytics":false,"externalMedia":false}');
    });
    await page.goto("/");
    await page.getByAltText("MentionLegal.exe").click();
    await page.getByRole("button", { name: "Ouvrir le registre" }).click();
    await page.waitForTimeout(500);
    for (let turn = 0; turn < 4; turn += 1) {
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(350);
    }
    await expect(page.locator('.bookmark-back.is-current-bookmark')).toHaveCount(0);
    await expect(page.locator('.bookmark-front.is-current-bookmark')).toHaveCount(1);

    const turnedBookmarkStyles = await page.locator('.book-leaf.is-turned .bookmark-tab').evaluateAll(
      (bookmarks) => bookmarks.map((bookmark) => ({
        right: getComputedStyle(bookmark).right,
        transform: getComputedStyle(bookmark).transform,
      })),
    );
    expect(turnedBookmarkStyles.length).toBeGreaterThan(0);
    expect(turnedBookmarkStyles.every(({ right }) => right === '-8px')).toBe(true);
    expect(turnedBookmarkStyles.every(({ transform }) => transform.startsWith('matrix3d(1,'))).toBe(true);
  });

  test("MentionLegal uses a full-screen single-page reader on mobile", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chrome", "Vérification dédiée au lecteur mobile.");
    await page.addInitScript(() => {
      localStorage.setItem("version", "1.2.0");
      localStorage.setItem("hasVisited", "true");
      localStorage.setItem("sadflower-privacy-v1", '{"analytics":false,"externalMedia":false}');
    });
    await page.goto("/");
    await page.getByAltText("MentionLegal.exe").click();
    await expect(page.locator(".mobile-book-reader")).toBeVisible();
    await expect(page.locator(".desktop-book-object")).toBeHidden();
    await expect(page.getByRole("heading", { name: /Legal Library/ })).toBeVisible();
    await page.getByRole("button", { name: "Suivant" }).click();
    await page.waitForTimeout(320);
    await page.getByRole("button", { name: "Suivant" }).click();
    await page.waitForTimeout(320);
    await expect(page.getByRole("heading", { name: "Le registre de bord" })).toBeVisible();
    await page.getByRole("button", { name: "Précédent" }).click();
    await page.waitForTimeout(320);
    await expect(page.locator(".mobile-book-folio")).toContainText("Feuille 2");
  });

  test("MentionLegal preserves the physical sheet during both flip directions", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "mobile-chrome", "La scène mobile plein écran sera conçue séparément.");
    await page.addInitScript(() => {
      localStorage.setItem("version", "1.2.0");
      localStorage.setItem("hasVisited", "true");
      localStorage.setItem("sadflower-privacy-v1", '{"analytics":false,"externalMedia":false}');
    });
    await page.goto("/");
    await page.getByAltText("MentionLegal.exe").click();
    const paper = page.locator(".leaf-paper");
    const bookmarks = page.locator(".bookmark-tab");
    const paperCount = await paper.count();
    const bookmarkCount = await bookmarks.count();
    expect(paperCount).toBeGreaterThan(0);
    expect(bookmarkCount).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Ouvrir le registre" }).click();
    await expect(page.locator(".leaf-front-cover.is-turned .leaf-back.is-visible-face .bookplate")).toBeVisible();

    await expect(page.locator(".book-object > .book-close")).toBeVisible();
    const sceneBeforeDrag = await page.locator(".mention-book-scene").boundingBox();
    const topBorder = await page.locator(".drag-top").boundingBox();
    if (!sceneBeforeDrag || !topBorder) throw new Error("Le livre ou sa bordure de déplacement est introuvable.");
    await page.mouse.move(topBorder.x + topBorder.width / 2, topBorder.y + topBorder.height / 2);
    await page.mouse.down();
    await page.mouse.move(topBorder.x + topBorder.width / 2 + 35, topBorder.y + topBorder.height / 2 + 20, { steps: 4 });
    await page.mouse.up();
    const sceneAfterDrag = await page.locator(".mention-book-scene").boundingBox();
    if (!sceneAfterDrag) throw new Error("Le livre est introuvable après déplacement.");
    expect(sceneAfterDrag.x - sceneBeforeDrag.x).toBeGreaterThan(25);
    expect(sceneAfterDrag.y - sceneBeforeDrag.y).toBeGreaterThan(10);

    const firstPaper = paper.first();
    await expect(firstPaper.locator(".leaf-front")).toHaveCSS("backface-visibility", "hidden");
    await expect(firstPaper.locator(".leaf-back")).toHaveCSS("backface-visibility", "hidden");
    await page.keyboard.press("ArrowRight");
    await expect(firstPaper).toHaveClass(/turn-forward/);
    await expect(firstPaper.locator(".leaf-back")).toHaveAttribute("aria-hidden", "false");
    await expect(firstPaper.locator(".leaf-front")).toHaveAttribute("aria-hidden", "true");

    await page.keyboard.press("ArrowLeft");
    await expect(firstPaper).toHaveClass(/turn-backward/);
    await expect(firstPaper.locator(".leaf-back")).toHaveAttribute("aria-hidden", "true");
    await expect(firstPaper.locator(".leaf-front")).toHaveAttribute("aria-hidden", "false");
    await expect(paper).toHaveCount(paperCount);

    await expect(page.locator(".book-toolbar")).toHaveCount(0);
    await expect(page.locator(".book-drag-handle")).toHaveCount(0);
    await expect(page.locator(".page-corner")).toHaveCount(0);
    await expect(page.locator(".book-drag-zone")).toHaveCount(4);
    await expect(bookmarks).toHaveCount(bookmarkCount);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "MentionLegal.exe" })).toBeHidden();
  });

  test("privacy route exposes the same legal document", async ({ page }) => {
    await page.goto("/confidentialite");
    await expect(page.getByRole("heading", { name: "Vie privée & données personnelles" })).toBeVisible();
    await expect(page.getByRole("link", { name: "RGPD", exact: true })).toHaveClass(/active/);
  });

  test("legal document exposes the published micro-enterprise register", async ({ page }) => {
    await page.goto("/mentions-legales");
    await expect(page.getByRole("heading", { name: "Éditeur" })).toBeVisible();
    await expect(page.getByText("SIREN : 848 268 330. SIRET : 848 268 330 00034", { exact: false })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Hébergement du site" })).toBeVisible();
  });
});

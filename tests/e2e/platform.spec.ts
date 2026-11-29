import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
const nav = (page: any, name: string) =>
  page.getByRole("navigation").getByRole("button", { name, exact: true });
test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Performance commerciale" }),
  ).toBeVisible();
});
test("dashboard responds to region, channel and period; CSV export works", async ({
  page,
}) => {
  const original = await page.locator(".stat>strong").first().textContent();
  await page.getByLabel("Zone commerciale").selectOption("Ouest");
  await expect(page.locator(".stat>strong").first()).not.toHaveText(original!);
  await page.getByLabel("Circuit commercial").selectOption("Distribution");
  await page.getByLabel("Période d’analyse").selectOption("56");
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Exporter les données", exact: true })
    .click();
  expect((await download).suggestedFilename()).toBe(
    "ccep-performance-demo.csv",
  );
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/overview-filtered.png",
    fullPage: true,
  });
});
test("customer detail -> plan -> reload -> filtered plan", async ({ page }) => {
  await nav(page, "Adoption digitale").click();
  await page.locator(".table-name").first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("button", {
      name: "Ajouter au plan d’accompagnement",
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("button", { name: "Déjà dans le plan" }),
  ).toBeDisabled();
  await page.getByLabel("Fermer la fenêtre").click();
  await page.reload();
  await nav(page, "Adoption digitale").click();
  await page.getByRole("button", { name: "Dans le plan", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/adoption.png",
    fullPage: true,
  });
});
test("customer search handles empty results and pagination", async ({
  page,
}) => {
  await nav(page, "Adoption digitale").click();
  await page.getByRole("button", { name: "Suivant", exact: true }).click();
  await expect(page.locator(".pagination")).toContainText("11–20");
  await page.getByLabel("Filtrer les comptes").fill("inexistant-xxxx");
  await expect(
    page.getByText("Aucun résultat pour ces critères."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Suivant", exact: true }),
  ).toBeDisabled();
});
test("forecast simulation changes the result, resets and exports", async ({
  page,
}) => {
  await nav(page, "Prévisions & revenus").click();
  const before = await page.locator(".scenario-result>strong").textContent();
  await page.getByLabel("Variation du prix catalogue").fill("8");
  await expect(page.locator(".scenario-result>strong")).not.toHaveText(before!);
  await page
    .getByRole("button", { name: "Réinitialiser", exact: true })
    .click();
  await expect(page.locator(".scenario-result>strong")).toHaveText(before!);
  const d = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exporter la prévision" }).click();
  expect((await d).suggestedFilename()).toBe("ccep-previsions-demo.csv");
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/forecast.png",
    fullPage: true,
  });
});
test("product correction updates quality and survives reload", async ({
  page,
}) => {
  await nav(page, "Qualité des produits").click();
  await page
    .getByRole("button", { name: "Fiches à compléter", exact: true })
    .click();
  const count = await page.locator(".product-card").count();
  await page.getByRole("button", { name: "Examiner la fiche" }).first().click();
  await page.getByLabel("Visuel présent dans le référentiel").check();
  await page.getByLabel("Description renseignée").check();
  await page.getByLabel("Unité de vente renseignée").check();
  await page.getByLabel("Titre renseigné", { exact: true }).check();
  await page
    .getByRole("button", { name: "Enregistrer la fiche locale" })
    .click();
  await expect(page.locator(".product-card")).toHaveCount(count - 1);
  await page.reload();
  await nav(page, "Qualité des produits").click();
  await page
    .getByRole("button", { name: "Fiches à compléter", exact: true })
    .click();
  await expect(page.locator(".product-card")).toHaveCount(count - 1);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/catalogue.png",
    fullPage: true,
  });
});
test("operations resolve a request and record an audit event", async ({
  page,
}) => {
  await nav(page, "Opérations digitales").click();
  const count = await page.locator("tbody tr").count();
  await page.locator(".table-name").first().click();
  await page.getByRole("button", { name: "Marquer comme résolue" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(count - 1);
  await page
    .getByRole("button", { name: "Journal local", exact: true })
    .click();
  await expect(page.locator(".audit-list")).toContainText("Résolu");
  await page
    .getByRole("button", { name: "Automatisation", exact: true })
    .click();
  await expect(page.locator(".rule-list>div")).toHaveCount(6);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/operations.png",
    fullPage: true,
  });
});
test("global search opens the account detail and Escape closes it", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Rechercher", exact: false })
    .first()
    .click();
  await page
    .getByLabel("Rechercher un compte", { exact: true })
    .fill("DEMO-0001");
  await page.locator(".search-results>button").click();
  await expect(page.getByRole("dialog")).toContainText("DEMO-0001");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
test("local demo reset restores state", async ({ page }) => {
  await nav(page, "Adoption digitale").click();
  await page.locator(".table-add").first().click();
  await page
    .getByRole("button", { name: "Méthode & sources", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Réinitialiser la démonstration" })
    .click();
  await page
    .getByRole("button", {
      name: "Réinitialiser les données locales",
      exact: true,
    })
    .click();
  await nav(page, "Adoption digitale").click();
  await page.getByRole("button", { name: "Dans le plan", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(0);
});
test("guided tour visits every module", async ({ page }) => {
  test.setTimeout(90000); // Eight steps create multiple 3D contexts under software rendering.
  await page.getByRole("button", { name: "Visite guidée · 3 min" }).click();
  for (let i = 0; i < 7; i++)
    await page
      .locator(".tour")
      .getByRole("button", { name: "Continuer" })
      .click();
  await expect(page.locator(".tour")).toContainText("8 / 8");
  await page
    .locator(".tour")
    .getByRole("button", { name: "Terminer", exact: true })
    .click();
  await expect(page.locator(".tour")).toHaveCount(0);
});
test("all modules render without application errors or failed requests", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  for (const name of [
    "Adoption digitale",
    "Prévisions & revenus",
    "Qualité des produits",
    "Opérations digitales",
  ]) {
    await nav(page, name).click();
    await expect(page.locator("main h1")).toBeVisible();
  }
  await page
    .getByRole("button", { name: "Méthode & sources", exact: true })
    .click();
  await expect(
    page.getByText("Une architecture proportionnée au démonstrateur"),
  ).toBeVisible();
  expect(errors).toEqual([]);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/methodology.png",
    fullPage: true,
  });
});
test("dashboard and modal pass automated accessibility checks", async ({
  page,
}) => {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page
    .getByRole("button", { name: "Rechercher", exact: false })
    .first()
    .click();
  const modal = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  expect(modal.violations).toEqual([]);
});
test("mobile navigation, no page overflow and full screenshot", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByLabel("Ouvrir le menu")).toBeVisible();
  await page.getByLabel("Ouvrir le menu").click();
  await nav(page, "Qualité des produits").click();
  await expect(page.locator("main h1")).toContainText("Référentiel produits");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/mobile-catalogue.png",
    fullPage: true,
  });
  await page.getByLabel("Ouvrir le menu").click();
  await nav(page, "Vue d’ensemble").click();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/mobile-overview.png",
    fullPage: true,
  });
});
test("desktop dashboard capture", async ({ page }) => {
  await page.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo({ top: 0, behavior: "instant" });
  });
  await page.screenshot({
    path: "docs/screenshots/overview.png",
    fullPage: true,
  });
});

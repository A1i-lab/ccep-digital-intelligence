import { test, expect, type Page } from "@playwright/test";
import { writeFileSync, mkdirSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
test.setTimeout(90000);
test.use({
  viewport: { width: 1500, height: 1080 },
  reducedMotion: "no-preference",
});
const nav = (p: Page, name: string) =>
  p.getByRole("navigation").getByRole("button", { name, exact: true });
async function openTwin(p: Page) {
  await p.goto("/");
  await nav(p, "Supply Chain Twin").click();
  await expect(p.getByTestId("supply-page")).toBeVisible();
  await expect(p.getByTestId("twin-canvas").locator("canvas")).toBeVisible({
    timeout: 20000,
  });
}
async function capture(p: Page, name: string) {
  await p.evaluate(() => {
    (document.activeElement as HTMLElement)?.blur();
    window.scrollTo(0, 0);
  });
  if (/product|exploded|pallet|trailer/.test(name))
    await p
      .locator(".product-studio")
      .screenshot({ path: "docs/screenshots/" + name + ".png" });
  else
    await p.screenshot({
      path: "docs/screenshots/" + name + ".png",
      fullPage: true,
    });
}
test("national 3D, live vehicles, cameras and selected facility", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openTwin(page);
  await page.waitForTimeout(1800);
  await capture(page, "v2-national");
  await page
    .locator(".network-directory")
    .getByRole("button", { name: "Socx Production" })
    .click();
  await expect(page.locator(".twin-context")).toContainText(
    "Site de production",
  );
  await page.waitForTimeout(1100);
  await capture(page, "v2-facility");
  await page.getByLabel("Vue régionale", { exact: true }).click();
  await page.waitForTimeout(1000);
  await capture(page, "v2-regional");
  await page
    .getByRole("button", { name: "Vue nationale", exact: true })
    .click();
  await expect(page.locator(".twin-context")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("mission selection, pause and coherent arrival panel", async ({
  page,
}) => {
  await openTwin(page);
  await expect(
    page.getByLabel("Comprimer les temps morts", { exact: false }),
  ).toBeChecked();
  await page
    .getByLabel("Comprimer les temps morts", { exact: false })
    .uncheck();
  await page.locator(".mission-strip>button").first().click();
  await expect(page.locator(".twin-context")).toContainText("Arrivée estimée");
  await page
    .getByRole("button", { name: "Mettre la simulation en pause", exact: true })
    .click();
  const clock = await page.locator(".simulation-play>strong").textContent();
  await page.waitForTimeout(500);
  await expect(page.locator(".simulation-play>strong")).toHaveText(clock!);
  await capture(page, "v2-mission");
  await page
    .getByRole("button", { name: "Lire la simulation", exact: true })
    .click();
  await page.getByLabel("Vitesse de simulation").selectOption("3");
  await expect(page.locator(".simulation-play>strong")).not.toHaveText(clock!);
});
test("Scenario Lab changes allocations and shortages without hiding infeasibility", async ({
  page,
}) => {
  await openTwin(page);
  await page.getByRole("button", { name: "Scenario Lab", exact: true }).click();
  await page.getByLabel("Horizon logistique").selectOption("30");
  const before = await page
    .locator(".supply-kpis>.supply-metric")
    .nth(1)
    .textContent();
  await page.getByLabel("Type de perturbation").selectOption("heat");
  await page.getByLabel("Hypothèse de scénario").selectOption("heat-150");
  await expect(
    page.locator(".supply-kpis>.supply-metric").nth(1),
  ).not.toHaveText(before!);
  await capture(page, "v2-heat");
  await page.getByLabel("Type de perturbation").selectOption("outage");
  await page.getByLabel("Hypothèse de scénario").selectOption("stop-grigny-0");
  await expect(
    page.locator(".facility-label[data-facility=grigny]"),
  ).toHaveClass(/unavailable/);
  await capture(page, "v2-disruption");
  await page.getByRole("button", { name: "Optimisation", exact: true }).click();
  await expect(page.locator(".optimization-explanation")).toContainText(
    "HiGHS",
  );
  await capture(page, "v2-optimization");
  await page.getByRole("button", { name: "État initial", exact: true }).click();
  await expect(page.getByLabel("Type de perturbation")).toHaveValue("baseline");
});
test("stock filtering, service definitions and 2D fallback remain functional", async ({
  page,
}) => {
  await openTwin(page);
  await page
    .getByRole("button", { name: "Stocks & demande", exact: true })
    .click();
  const before = await page.locator(".supply-analysis tbody tr").count();
  await page.getByLabel("Territoire logistique").selectOption("Ouest");
  expect(await page.locator(".supply-analysis tbody tr").count()).toBeLessThan(
    before,
  );
  await capture(page, "v2-inventory");
  await page
    .getByRole("button", { name: "Transport & service", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Formule : OTIF agrégé" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Réseau", exact: true }).click();
  await page.getByRole("button", { name: "2D", exact: true }).click();
  await expect(page.locator(".network-2d svg")).toBeVisible();
  await page.getByLabel("Sélectionner Infineo", { exact: true }).click();
  await expect(page.locator(".twin-context")).toContainText("PET/rPET");
  await capture(page, "v2-fallback");
});
test("Product Studio model, exploded view, physical packing and audited correction", async ({
  page,
}) => {
  await page.goto("/");
  await nav(page, "Qualité des produits").click();
  await expect(page.getByTestId("product-scene").locator("canvas")).toBeVisible(
    { timeout: 20000 },
  );
  await page.waitForTimeout(1000);
  await capture(page, "v2-product");
  await page.getByRole("button", { name: "Vue éclatée", exact: true }).click();
  await page.waitForTimeout(1000);
  await capture(page, "v2-exploded");
  await page.getByRole("button", { name: "Palette", exact: true }).click();
  await page.waitForTimeout(600);
  await capture(page, "v2-pallet");
  await page.getByRole("button", { name: "Remorque", exact: true }).click();
  await page.getByLabel("Nombre de palettes dans la remorque").fill("36");
  await expect(page.locator(".trailer-capacity")).toContainText("limité à 33");
  await capture(page, "v2-trailer");
  await page.getByLabel("Produit du Studio 3D").selectOption("SKU-003");
  await expect(page.locator(".quality-anomalies")).toContainText(
    "Conditionnement incohérent",
  );
  await page
    .getByRole("button", { name: "Proposer une correction", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Valider la correction locale", exact: true })
    .click();
  await expect(page.locator(".quality-anomalies")).not.toContainText(
    "Conditionnement incohérent",
  );
  await page.reload();
  await nav(page, "Qualité des produits").click();
  await page.getByLabel("Produit du Studio 3D").selectOption("SKU-003");
  await expect(page.locator(".quality-anomalies")).not.toContainText(
    "Conditionnement incohérent",
  );
  await nav(page, "Opérations digitales").click();
  await page
    .getByRole("button", { name: "Journal local", exact: true })
    .click();
  await expect(page.locator(".audit-list")).toContainText("SKU-003");
});
test("mobile twins and studio do not overflow the screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Ouvrir le menu").click();
  await nav(page, "Supply Chain Twin").click();
  await expect(page.getByTestId("twin-canvas").locator("canvas")).toBeVisible();
  await page.waitForTimeout(500);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await capture(page, "v2-mobile-twin");
  await page.getByLabel("Ouvrir le menu").click();
  await nav(page, "Qualité des produits").click();
  await expect(page.getByTestId("product-scene").locator("canvas")).toBeVisible(
    { timeout: 20000 },
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await capture(page, "v2-mobile-product");
});
test("collect v2 accessibility and actual render performance evidence", async ({
  page,
}) => {
  await openTwin(page);
  const results: any[] = [];
  for (let i = 0; i < 4; i++) {
    await page.waitForTimeout(1600);
    results.push(await page.locator(".simulation-bar>small").textContent());
  }
  const twin = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  await nav(page, "Qualité des produits").click();
  await expect(page.getByTestId("product-scene").locator("canvas")).toBeVisible(
    { timeout: 20000 },
  );
  const product = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa"])
    .analyze();
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    "test-results/v2-evidence.json",
    JSON.stringify(
      {
        fpsSamples: results,
        twin: twin.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
        product: product.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => ({
            target: n.target,
            summary: n.failureSummary,
          })),
        })),
      },
      null,
      2,
    ),
  );
  expect(twin.violations).toEqual([]);
  expect(product.violations).toEqual([]);
  console.log("FPS samples:", results);
});

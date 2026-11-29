import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { writeFileSync, mkdirSync } from "node:fs";
test("collect automated accessibility evidence for all modules", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("heading", { name: "Chaque donnée, une décision." })
    .waitFor();
  const report: any[] = [];
  for (const name of [
    "Vue d’ensemble",
    "Adoption digitale",
    "Prévisions & revenus",
    "Qualité des produits",
    "Opérations digitales",
    "Méthode & sources",
  ]) {
    if (name === "Méthode & sources")
      await page.getByRole("button", { name, exact: true }).click();
    else
      await page
        .getByRole("navigation")
        .getByRole("button", { name, exact: true })
        .click();
    const r = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa"])
      .analyze();
    report.push({
      page: name,
      violations: r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => ({
          target: n.target,
          html: n.html,
          summary: n.failureSummary,
        })),
      })),
    });
  }
  mkdirSync("test-results", { recursive: true });
  writeFileSync(
    "test-results/accessibility.json",
    JSON.stringify(report, null, 2),
  );
  for (const p of report) expect(p.violations, p.page).toEqual([]);
  console.log(
    JSON.stringify(
      report.map((p) => ({
        page: p.page,
        violations: p.violations.map((v: any) => ({
          id: v.id,
          nodes: v.nodes.length,
        })),
      })),
    ),
  );
});

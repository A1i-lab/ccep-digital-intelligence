import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
test("deployed portfolio loads at its public subpath and supports decisions", async ({
  page,
}) => {
  test.skip(
    !process.env.TEST_BASE_URL,
    "Run with TEST_BASE_URL after publication.",
  );
  test.setTimeout(90000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  await page.goto(process.env.TEST_BASE_URL!);
  await expect(
    page.getByRole("heading", { name: "Performance commerciale" }),
  ).toBeVisible();
  const r = await page.request.get(
    new URL("data/platform.json", process.env.TEST_BASE_URL!).href,
  );
  expect(r.ok()).toBeTruthy();
  const hash = (b: Buffer) => createHash("sha256").update(b).digest("hex");
  expect(hash(await r.body())).toBe(
    hash(readFileSync("public/data/platform.json")),
  );
  const before = await page.locator(".stat>strong").first().textContent();
  await page.getByLabel("Zone commerciale").selectOption("Nord");
  await expect(page.locator(".stat>strong").first()).not.toHaveText(before!);
  const nav = (s: string) =>
    page.getByRole("navigation").getByRole("button", { name: s, exact: true });
  await nav("Adoption digitale").click();
  await page.locator(".table-add").first().click();
  await page.getByRole("button", { name: "Dans le plan", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await nav("Qualité des produits").click();
  await expect(page.locator(".product-card")).toHaveCount(12);
  await nav("Opérations digitales").click();
  const count = await page.locator("tbody tr").count();
  await page.locator(".table-name").first().click();
  await page.getByRole("button", { name: "Marquer comme résolue" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(count - 1);
  await nav("Prévisions & revenus").click();
  await expect(page.getByText("Le modèle, sans boîte noire")).toBeVisible();
  await page
    .getByRole("button", { name: "Méthode & sources", exact: true })
    .click();
  await expect(
    page.getByText("Une architecture proportionnée au démonstrateur"),
  ).toBeVisible();
  const supply = await page.request.get(
    new URL("data/supply.json", process.env.TEST_BASE_URL!).href,
  );
  expect(supply.ok()).toBeTruthy();
  expect(hash(await supply.body())).toBe(
    hash(readFileSync("public/data/supply.json")),
  );
  await nav("Supply Chain Twin").click();
  await expect(page.getByTestId("twin-canvas").locator("canvas")).toBeVisible({
    timeout: 20000,
  });
  await expect(
    page.getByLabel("Comprimer les temps morts", { exact: false }),
  ).toBeChecked();
  await page
    .getByRole("button", { name: "Socx Production", exact: true })
    .click();
  await expect(page.locator(".twin-context")).toContainText(
    "Site de production",
  );
  await nav("Qualité des produits").click();
  await expect(page.getByTestId("product-scene").locator("canvas")).toBeVisible(
    { timeout: 20000 },
  );
  await page.getByRole("button", { name: "Vue éclatée", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Assembler", exact: true }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

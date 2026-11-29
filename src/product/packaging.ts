import type { Product } from "../domain";
export type Packaging = {
  productId: string;
  volumeMl: number;
  container: "can" | "pet";
  unitsCase: number;
  logisticUnitsCase: number;
  casesPallet: number;
  caseDimensions: [number, number, number];
  palletDimensions: [number, number, number];
  trailerDimensions: [number, number, number];
  maxPayload: number;
  maxPallets: number;
};
export function packaging(p: Product): Packaging {
  const bottle = p.pack.includes("50");
  return {
    productId: p.id,
    volumeMl: p.volumeMl ?? (bottle ? 500 : 330),
    container: bottle ? "pet" : "can",
    unitsCase: p.unitsPerCase ?? (bottle ? 12 : 24),
    logisticUnitsCase:
      p.logisticUnitsPerCase ?? (p.id === "SKU-003" ? 12 : bottle ? 12 : 24),
    casesPallet: 48,
    caseDimensions: bottle ? [0.4, 0.27, 0.24] : [0.4, 0.27, 0.13],
    palletDimensions: [1.2, 0.8, 0.15],
    trailerDimensions: [13.6, 2.45, 2.7],
    maxPayload: 24000,
    maxPallets: 33,
  };
}
export function packageMetrics(spec: Packaging, level: string, pallets = 16) {
  const palletHeight = 0.15 + 8 * spec.caseDimensions[2];
  const unitMass =
    spec.volumeMl / 1000 + (spec.container === "can" ? 0.015 : 0.028);
  const massPallet = spec.unitsCase * 48 * unitMass + 48 * 0.4 + 25;
  const maxByMass = Math.floor(spec.maxPayload / massPallet);
  const maxAllowed = Math.min(spec.maxPallets, maxByMass);
  const requested = level === "trailer" ? pallets : level === "pallet" ? 1 : 0;
  const actual = Math.min(maxAllowed, Math.max(0, requested));
  const cases =
    level === "trailer" || level === "pallet"
      ? actual * 48
      : level === "case"
        ? 1
        : 0;
  const units = cases ? cases * spec.unitsCase : level === "pack" ? 6 : 1;
  const mass = actual
    ? actual * massPallet
    : units * unitMass + (cases ? 0.4 : 0);
  return {
    units,
    cases,
    pallets: actual,
    litres: (units * spec.volumeMl) / 1000,
    mass,
    maxAllowed,
    palletHeight,
    fill: (actual / spec.maxPallets) * 100,
    overload: pallets > maxAllowed,
    heightValid: palletHeight <= spec.trailerDimensions[2],
    massValid: mass <= spec.maxPayload,
    dimensionsValid:
      3 * 0.8 <= spec.trailerDimensions[1] &&
      11 * 1.2 <= spec.trailerDimensions[0] &&
      3 * spec.caseDimensions[0] <= 1.2 + 1e-9 &&
      2 * spec.caseDimensions[1] <= 0.8,
    casePositions: Array.from({ length: 48 }, (_, i) => ({
      x: (i % 3) * spec.caseDimensions[0],
      z: (Math.floor(i / 3) % 2) * spec.caseDimensions[1],
      y: Math.floor(i / 6) * spec.caseDimensions[2],
    })),
    palletPositions: Array.from({ length: actual }, (_, i) => ({
      x: (i % 3) * 0.8,
      z: Math.floor(i / 3) * 1.2,
    })),
  };
}
export function productIssues(p: Product, all: Product[]) {
  const spec = packaging(p);
  const issues: string[] = [];
  if (!p.title) issues.push("Titre absent");
  if (!p.image) issues.push("Visuel absent");
  if (!p.description) issues.push("Description absente");
  if (!p.unit) issues.push("Unité absente");
  if (spec.unitsCase !== spec.logisticUnitsCase)
    issues.push(
      `Conditionnement incohérent : catalogue ${spec.unitsCase}, logistique ${spec.logisticUnitsCase} unités`,
    );
  const packVolume = p.pack.includes("50") ? 500 : 330;
  if (spec.volumeMl !== packVolume)
    issues.push("Volume incompatible avec le conditionnement affiché");
  if (!/^SKU-\d{3}$/.test(p.id))
    issues.push("Code interne hors du format SKU-000");
  if (all.filter((x) => x.id === p.id).length > 1)
    issues.push("Référence dupliquée");
  if (!p.active) issues.push("Produit inactif");
  return issues;
}
export function referenceQuality(p: Product, all: Product[]) {
  const errors = productIssues(p, all).length;
  return Math.max(0, 100 - Math.round((errors / 9) * 100));
}

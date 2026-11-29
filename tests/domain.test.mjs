import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  summarize,
  windowRows,
  chartRows,
  quality,
  scenario,
  csv,
  shiftDate,
} from "../src/domain.ts";
const data = JSON.parse(
  readFileSync(new URL("../public/data/platform.json", import.meta.url)),
);
test("synthetic provenance and fixture size are explicit", () => {
  assert.equal(data.meta.synthetic, true);
  assert.equal(data.meta.customers, data.customers.length);
  assert.equal(
    data.meta.orders,
    data.daily.reduce((a, r) => a + r.orders, 0),
  );
  assert.equal(data.customers.length, 240);
});
test("global aggregation equals sum of regions, across every measure", () => {
  const global = summarize(windowRows(data.daily, data.meta.asof, 28));
  const sums = data.regions.map((r) =>
    summarize(windowRows(data.daily, data.meta.asof, 28, r)),
  );
  for (const key of [
    "revenue",
    "margin",
    "orders",
    "digital",
    "ontime",
    "units",
  ])
    assert.ok(
      Math.abs(global[key] - sums.reduce((a, r) => a + r[key], 0)) < 0.01,
    );
});
test("customer snapshot reconciles with 28 day dashboard", () => {
  const sum = summarize(windowRows(data.daily, data.meta.asof, 28));
  assert.ok(
    Math.abs(sum.revenue - data.customers.reduce((a, c) => a + c.revenue, 0)) <
      0.01,
  );
  assert.equal(
    sum.orders,
    data.customers.reduce((a, c) => a + c.orders, 0),
  );
  assert.equal(
    sum.digital,
    data.customers.reduce((a, c) => a + c.digital, 0),
  );
});
test("period boundaries and prior window have no overlap", () => {
  const current = windowRows(data.daily, data.meta.asof, 28);
  const prev = windowRows(
    data.daily,
    data.meta.asof,
    28,
    "France",
    "Tous les circuits",
    28,
  );
  assert.equal(current[0].date, "2026-11-01");
  assert.equal(prev.at(-1).date, "2026-10-31");
  assert.ok(prev.every((r) => r.date < current[0].date));
  assert.equal(shiftDate("2026-03-01", -1), "2026-02-28");
});
test("channel and region filters enforce both conditions", () => {
  const selected = windowRows(
    data.daily,
    data.meta.asof,
    56,
    "Ouest",
    "Distribution",
  );
  assert.ok(selected.length > 0);
  assert.ok(
    selected.every((r) => r.region === "Ouest" && r.channel === "Distribution"),
  );
  assert.ok(summarize(selected).revenue > 0);
});
test("chart totals exactly reconcile to KPI totals", () => {
  const rows = windowRows(data.daily, data.meta.asof, 84);
  assert.ok(
    Math.abs(
      chartRows(rows).reduce((a, r) => a + r.revenue, 0) -
        summarize(rows).revenue,
    ) < 0.01,
  );
});
test("empty aggregates remain finite", () => {
  for (const x of Object.values(summarize([]))) assert.ok(Number.isFinite(x));
  assert.equal(summarize([]).adoption, 0);
});
test("quality score responds only to the four declared fields", () => {
  const p = data.products[0];
  assert.equal(
    quality({ ...p, title: true, image: true, description: true, unit: true }),
    100,
  );
  assert.equal(
    quality({
      ...p,
      title: true,
      image: false,
      description: false,
      unit: true,
    }),
    50,
  );
});
test("pricing scenario preserves baseline at no change", () => {
  const r = scenario(100000, 0.28, 0, -1.2, 0);
  assert.equal(r.revenue, 100000);
  assert.equal(r.contribution, 28000);
  assert.equal(r.delta, 0);
  assert.equal(r.volumeChange, 0);
});
test("price elasticity and discounts affect volume and margin coherently", () => {
  const r = scenario(100000, 0.28, 5, -1.5, 0);
  assert.ok(r.volumeChange < 0);
  assert.ok(r.revenue < 100000);
  const discount = scenario(100000, 0.28, 0, 0, 10);
  assert.equal(discount.revenue, 90000);
  assert.equal(discount.contribution, 18000);
});
test("CSV escapes quotes, delimiters, line breaks and spreadsheet formulas", () => {
  const out = csv([
    { name: '=HYPERLINK("x")', note: "a;b\nc", negative: "-danger" },
  ]);
  assert.ok(out.startsWith("\ufeff"));
  assert.ok(out.includes("'=") && out.includes("'-danger"));
  assert.ok(out.includes('"a;b\nc"'));
  assert.ok(out.includes('""x""'));
  assert.equal(csv([]), "");
});
test("forecast output starts after observation cutoff, intervals ordered", () => {
  for (const f of Object.values(data.forecasts)) {
    assert.equal(f.future.length, 28);
    assert.equal(f.future[0].date, "2026-11-29");
    assert.equal(f.future.at(-1).date, "2026-12-26");
    assert.ok(
      f.future.every(
        (r) => r.lower <= r.forecast && r.forecast <= r.upper && r.lower >= 0,
      ),
    );
  }
});
test("test metrics do not include future production dates", () => {
  for (const m of Object.values(data.metrics)) {
    assert.ok(m.training_end < m.test_start);
    assert.ok(m.calibration_end < m.test_start);
    assert.equal(m.test_end, data.meta.asof);
    assert.ok(m.wape >= 0 && m.coverage >= 0 && m.coverage <= 100);
  }
});
test("all local entity IDs are unique and fictitious", () => {
  for (const key of ["customers", "products", "tickets"])
    assert.equal(new Set(data[key].map((x) => x.id)).size, data[key].length);
  assert.ok(
    data.customers.every(
      (c) =>
        /^DEMO-/.test(c.id) &&
        c.adoption >= 0 &&
        c.adoption <= 100 &&
        c.priority <= 100,
    ),
  );
});

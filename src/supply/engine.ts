import type { Ledger, Mission, Result, SupplyData } from "./types";
export const smoothTravel = (t: number) => {
  const x = Math.max(0, Math.min(1, t));
  const ramp = 0.12;
  const v = 1 / (1 - ramp);
  if (x < ramp) return (0.5 * v * x * x) / ramp;
  if (x > 1 - ramp) return 1 - (0.5 * v * (1 - x) * (1 - x)) / ramp;
  return v * (x - ramp / 2);
};
export type LiveBalance = Ledger & { backlog: number };
/** Fixed-step event simulation, independent of rendering and React. All units: pallets/hours. */
export class SupplyEngine {
  data: SupplyData;
  result: Result;
  time = 0;
  cycle = 1;
  accumulator = 0;
  missions: Mission[] = [];
  balances: Record<string, LiveBalance> = {};
  events: { time: number; text: string }[] = [];
  produced = 0;
  consumed = 0;
  initial = 0;
  constructor(data: SupplyData, result: Result) {
    this.data = data;
    this.result = result;
    this.reset();
    this.advance(12);
  }
  reset() {
    this.time = 0;
    this.accumulator = 0;
    this.missions = [];
    this.events = [];
    this.produced = 0;
    this.consumed = 0;
    this.initial = 0;
    this.balances = {};
    for (const r of this.data.inventory) {
      this.balances[r.facility + "|" + r.product] = {
        facility: r.facility,
        product: r.product,
        initial: r.initial,
        receipts: 0,
        production: 0,
        shipments: 0,
        consumption: 0,
        final: r.initial,
        reserved: r.reserved,
        backlog: 0,
      };
      this.initial += r.initial;
    }
    let k = 0;
    for (const flow of this.result.optimized.flows) {
      const route = this.data.routes.find((r) => r.id === flow.route)!;
      let left = flow.pallets;
      const count = Math.ceil(left / 20);
      for (let i = 0; i < count; i++) {
        const load = Math.min(20, left);
        left -= load;
        const planned =
          2 +
          (i / Math.max(1, count)) *
            Math.max(1, this.result.horizon * 24 - route.distance / 62 - 20) +
          (k % 5) * 0.7;
        const sc = this.data.scenarios.find(
          (s) => s.id === this.result.scenario,
        )!;
        const delay = ["paris", "lille"].includes(flow.destination)
          ? sc.delay
          : 0;
        this.missions.push({
          id: "SIM-" + String(++k).padStart(3, "0"),
          origin: flow.origin,
          destination: flow.destination,
          product: flow.product,
          load,
          planned,
          departure: null,
          arrival: null,
          phase: "planned",
          progress: 0,
          returnProgress: 0,
          travel: route.distance / 62 + delay,
          distance: route.distance,
          deadline: planned + route.distance / 62 + 3,
          route: route.id,
          kind: "outbound",
          delayed: delay > 0,
        });
      }
    }
    // A separate PET collection stream has its own material ledger, never beverage/aluminium stock.
    const sc = this.data.scenarios.find((s) => s.id === this.result.scenario)!;
    for (const flow of this.result.optimized.reverse_flows) {
      const hub = this.data.facilities.find((f) => f.id === flow.origin)!;
      const route = this.data.routes.find(
        (r) => r.origin === hub.id && r.destination === "infineo",
      )!;
      const total = flow.pallets;
      const count = Math.max(1, Math.ceil(total / 20));
      for (let i = 0; i < count; i++) {
        this.missions.push({
          id: "PET-" + String(++k).padStart(3, "0"),
          origin: hub.id,
          destination: "infineo",
          product: "PET-RETURN",
          load: Math.min(20, total - i * 20),
          planned: 4 + i * 24,
          departure: null,
          arrival: null,
          phase: "planned",
          progress: 0,
          returnProgress: 0,
          travel: route.distance / 62,
          distance: route.distance,
          deadline: 4 + i * 24 + route.distance / 62 + 3,
          route: route.id,
          kind: "recycling",
          delayed: false,
        });
      }
    }
    // Spread the actual planned loads across the horizon instead of dispatching
    // every one-load SKU at 02:00. Weight slots by vehicle occupation so that
    // short corridors do not create long artificial gaps in the demonstration.
    const outbound = this.missions
      .filter((m) => m.kind === "outbound")
      .sort((a, b) => a.planned - b.planned);
    const occupation = outbound.reduce(
      (sum, m) => sum + m.travel + 1 + m.distance / 62,
      0,
    );
    const lastTravel = Math.max(0, ...outbound.map((m) => m.travel));
    const scheduleWindow = Math.max(
      1,
      this.result.horizon * 24 - lastTravel - 6,
    );
    let occupied = 0;
    for (const m of outbound) {
      m.planned = 2 + (occupied / Math.max(1, occupation)) * scheduleWindow;
      m.deadline = m.planned + m.distance / 62 + 3;
      occupied += m.travel + 1 + m.distance / 62;
    }
    this.event("État initial de la simulation chargé · " + sc.label);
  }
  event(text: string) {
    this.events.unshift({ time: this.time, text });
    this.events = this.events.slice(0, 60);
  }
  advance(hours: number) {
    if (!Number.isFinite(hours) || hours < 0)
      throw Error("Invalid simulation delta");
    this.accumulator += hours;
    const step = 0.025;
    while (this.accumulator + 1e-10 >= step) {
      this.accumulator -= step;
      this.tick(step);
    }
  }
  /** Presentation-only idle compression. Every intervening business tick is processed.
   * Stops at the first moving vehicle; an active journey is never skipped. */
  skipIdle() {
    let steps = 0;
    while (
      !this.missions.some(
        (m) => m.phase === "outbound" || m.phase === "return",
      ) &&
      steps < 20000
    ) {
      this.tick(0.025);
      steps++;
    }
    return steps * 0.025;
  }
  tick(dt: number) {
    this.time += dt;
    const duration = this.result.horizon * 24;
    if (this.time <= duration) {
      for (const r of this.result.optimized.inventory) {
        if (r.production <= 0) continue;
        const amount = (r.production / duration) * dt;
        const b = this.balances[r.facility + "|" + r.product];
        b.production += amount;
        b.final += amount;
        this.produced += amount;
      }
    }
    for (const m of this.missions) {
      if (m.phase === "planned" && this.time >= m.planned) {
        const b = this.balances[m.origin + "|" + m.product];
        if (m.kind === "recycling" || b.final - b.reserved + 1e-8 >= m.load) {
          if (b) {
            b.final -= m.load;
            b.shipments += m.load;
          }
          m.phase = "outbound";
          m.departure = this.time;
          this.event(m.id + " · départ " + m.origin + " vers " + m.destination);
        }
      }
      if (m.departure === null) continue;
      const elapsed = this.time - m.departure;
      if (m.phase === "outbound") {
        m.progress = smoothTravel(elapsed / m.travel);
        if (elapsed >= m.travel) {
          m.phase = "unloading";
          m.arrival = this.time;
          m.progress = 1;
          const b = this.balances[m.destination + "|" + m.product];
          if (b) {
            b.final += m.load;
            b.receipts += m.load;
          }
          this.event(m.id + " · arrivée " + m.destination);
        }
      }
      if (m.phase === "unloading" && elapsed >= m.travel + 1)
        m.phase = "return";
      if (m.phase === "return") {
        m.returnProgress = smoothTravel(
          (elapsed - m.travel - 1) / (m.distance / 62),
        );
        if (m.returnProgress >= 1) {
          m.phase = "done";
          this.event(m.id + " · véhicule revenu au départ");
        }
      }
    }
    if (this.time <= duration) {
      for (const d of this.data.demand) {
        if (d.day !== Math.floor(this.time / 24)) continue;
        const b = this.balances[d.facility + "|" + d.product];
        const sc = this.data.scenarios.find(
          (s) => s.id === this.result.scenario,
        )!;
        const requested = (d.forecast * sc.demand * dt) / 24;
        const consumed = Math.min(
          Math.max(0, b.final - b.reserved),
          requested + b.backlog,
        );
        b.final -= consumed;
        b.consumption += consumed;
        b.backlog = Math.max(0, b.backlog + requested - consumed);
        this.consumed += consumed;
      }
    }
    if (this.time > duration + 60) {
      this.cycle++;
      this.reset();
      this.event("Nouvelle boucle pédagogique, état initial restauré");
    }
  }
  get inTransit() {
    return this.missions
      .filter((m) => m.kind === "outbound" && m.phase === "outbound")
      .reduce((a, m) => a + m.load, 0);
  }
  get conservationResidual() {
    return (
      this.initial +
      this.produced -
      this.consumed -
      Object.values(this.balances).reduce((a, b) => a + b.final, 0) -
      this.inTransit
    );
  }
  snapshot() {
    const delivered = this.missions.filter(
      (m) => m.kind === "outbound" && m.arrival !== null,
    );
    const ontime = delivered.filter((m) => m.arrival! <= m.deadline);
    const travel = this.missions.reduce(
      (a, m) =>
        a +
        (m.phase === "done"
          ? m.distance * 2
          : m.phase === "return"
            ? m.distance * (1 + m.returnProgress)
            : m.phase === "unloading"
              ? m.distance
              : m.phase === "outbound"
                ? m.distance * m.progress
                : 0),
      0,
    );
    return {
      time: this.time,
      cycle: this.cycle,
      active: this.missions.filter(
        (m) => m.phase === "outbound" || m.phase === "return",
      ).length,
      delivered: delivered.length,
      late: this.missions.filter((m) => m.delayed && m.departure !== null)
        .length,
      otif: delivered.length ? (ontime.length / delivered.length) * 100 : null,
      distance: travel,
      co2: travel * 0.3 * 3.16,
      stock: Object.values(this.balances).reduce((a, b) => a + b.final, 0),
      inTransit: this.inTransit,
      conservationResidual: this.conservationResidual,
    };
  }
}
export const simulationTime = (hours: number) => {
  const d = 1 + Math.floor(hours / 24);
  const h = String(Math.floor(hours % 24)).padStart(2, "0"),
    m = String(Math.floor((hours % 1) * 60)).padStart(2, "0");
  return `J${d} · ${h}:${m}`;
};

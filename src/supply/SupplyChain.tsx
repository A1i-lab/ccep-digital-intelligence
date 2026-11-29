import {
  ArrowLeftRight,
  Box,
  Download,
  Factory,
  Focus,
  Globe2,
  Info,
  Layers3,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  ScanLine,
  Settings2,
  ShieldCheck,
  Truck,
  X,
} from "lucide-react";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { csv, money, number, percent } from "../domain";
import { download } from "../lib/utils";
import { simulationTime, SupplyEngine } from "./engine";
import type { CameraMode } from "./TwinScene";
import type { Geography, SupplyData } from "./types";
const TwinScene = lazy(() => import("./TwinScene"));
const formula: Record<string, string> = {
  OTIF: "Plan : part des couples zone × produit servis intégralement dans la fenêtre de 18 h. Les ordres sont agrégés, pas des commandes CCEP.",
  "Fill rate":
    "Palettes fournies / palettes demandées sur l’horizon, stock local inclus.",
  Couverture:
    "Stock final disponible / demande prévisionnelle moyenne quotidienne. Stock réservé exclu.",
  Utilisation:
    "Production planifiée / capacité de production disponible cumulée sur l’horizon.",
  Rotation:
    "Quantités fournies / moyenne des stocks initiaux et finaux, même horizon et mêmes unités (palettes).",
  Délai:
    "Moyenne pondérée par palettes du délai de transport + 2 h de manutention. Distinct du délai commande-client complet.",
};
export default function SupplyChain({ demoStep = -1 }: { demoStep?: number }) {
  const [data, setData] = useState<SupplyData | null>(null),
    [geo, setGeo] = useState<Geography | null>(null),
    [error, setError] = useState("");
  const [scenario, setScenario] = useState("baseline"),
    [horizon, setHorizon] = useState(7),
    [optimized, setOptimized] = useState(true),
    [selected, setSelected] = useState<string | null>(null),
    [missionId, setMissionId] = useState<string | null>(null),
    [mode, setMode] = useState<CameraMode>("national"),
    [playing, setPlaying] = useState(
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [speed, setSpeed] = useState(1),
    [compressIdle, setCompressIdle] = useState(true),
    [quality, setQuality] = useState("balanced"),
    [view, setView] = useState("3D"),
    [tab, setTab] = useState("Réseau"),
    [region, setRegion] = useState("Tous les territoires"),
    [scenarioOpen, setScenarioOpen] = useState(false),
    [stats, setStats] = useState({
      fps: 0,
      calls: 0,
      triangles: 0,
      renderer: "Initialisation",
    }),
    [tick, setTick] = useState(0),
    [epoch, setEpoch] = useState(0),
    [kind, setKind] = useState("baseline");
  const onTick = useCallback(() => setTick((n) => n + 1), []);
  const onManual = useCallback(() => setMode("regional"), []);
  const performance = useCallback((s: typeof stats) => setStats(s), []);
  const webglError = useCallback(() => setView("2D"), []);
  useEffect(() => {
    const a = new AbortController();
    Promise.all([
      fetch(import.meta.env.BASE_URL + "data/supply.json", {
        signal: a.signal,
      }).then((r) => {
        if (!r.ok) throw Error("Données logistiques indisponibles");
        return r.json();
      }),
      fetch(import.meta.env.BASE_URL + "data/geo/continental.json", {
        signal: a.signal,
      }).then((r) => r.json()),
    ])
      .then(([d, g]) => {
        setData(d);
        setGeo(g);
      })
      .catch((e) => {
        if (!a.signal.aborted) setError(String(e));
      });
    return () => a.abort();
  }, []);
  const result = data?.results[scenario + ":" + horizon];
  const engine = useMemo(
    () =>
      data && result
        ? new SupplyEngine(data, {
            ...result,
            optimized: optimized ? result.optimized : result.reference,
          })
        : null,
    [data, result, epoch, optimized],
  );
  useEffect(() => {
    setMissionId(null);
  }, [engine]);
  useEffect(() => {
    if (!data || !engine) return;
    if (demoStep === 1) {
      setScenario("baseline");
      setKind("baseline");
      setSelected(null);
      setMode("national");
      setTab("Réseau");
    }
    if (demoStep === 2) {
      const m = engine.missions.find((m) => m.phase === "outbound");
      if (m) {
        setMissionId(m.id);
        setMode("follow");
      }
    }
    if (demoStep === 3) {
      setKind("heat");
      setScenario("heat-150");
      setScenarioOpen(true);
      setTab("Réseau");
    }
    if (demoStep === 4) {
      setKind("outage");
      setScenario("stop-grigny-0");
      setScenarioOpen(true);
      setTab("Réseau");
    }
    if (demoStep === 7) setTab("Optimisation");
  }, [demoStep, !!data]);

  // 2D and hidden-WebGL fallback use the identical fixed-step simulation engine.
  const latest = useRef({ playing, speed, compressIdle });
  latest.current = { playing, speed, compressIdle };
  useEffect(() => {
    if (view !== "2D" || !engine) return;
    let last = performanceNow();
    const id = setInterval(() => {
      const now = performanceNow(),
        dt = Math.min(0.2, (now - last) / 1000);
      last = now;
      if (!document.hidden && latest.current.playing) {
        engine.advance(dt * latest.current.speed * 0.6);
        if (latest.current.compressIdle) engine.skipIdle();
      }
      onTick();
    }, 100);
    return () => clearInterval(id);
  }, [view, engine, onTick]);
  if (error)
    return (
      <div className="empty">
        <h1>Le réseau n’a pas pu être chargé.</h1>
        <p>{error}</p>
      </div>
    );
  if (!data || !geo || !engine || !result)
    return (
      <div className="twin-loading">
        <Layers3 size={30} />
        <h1>Préparation de la maquette</h1>
        <p>Géographie, missions et stocks de démonstration.</p>
      </div>
    );
  const sc = data.scenarios.find((s) => s.id === scenario)!;
  const plan = optimized ? result.optimized : result.reference;
  const baseline = data.results["baseline:" + horizon].optimized.metrics;
  const m = plan.metrics;
  const snapshot = engine.snapshot();
  void tick;
  const f = selected ? data.facilities.find((f) => f.id === selected) : null;
  const mission = missionId
    ? engine.missions.find((m) => m.id === missionId)
    : null;
  const filtered = data.facilities.filter(
    (f) =>
      f.kind !== "headquarters" &&
      f.kind !== "recycling" &&
      (region === "Tous les territoires" || f.region === region),
  );
  const facilityIds = new Set(filtered.map((f) => f.id));
  const ledger = plan.inventory.filter((r) => facilityIds.has(r.facility));
  const localDem = data.demand
    .filter((d) => d.day < horizon && facilityIds.has(d.facility))
    .reduce((a, d) => a + d.forecast * sc.demand, 0);
  const localBack = ledger.reduce((a, r) => a + (r.backlog || 0), 0);
  const localStock = ledger.reduce(
    (a, r) => a + Math.max(0, r.final - r.reserved),
    0,
  );
  const localSupply = localDem - localBack;
  const localProd = ledger.reduce((a, r) => a + r.production, 0);
  const localCapacity = Object.entries(result.capacities)
    .filter(([id]) => facilityIds.has(id))
    .reduce((a, [, c]) => a + c, 0);
  const localOrders = ledger.filter((r) => r.backlog !== undefined);
  const localOtif = localOrders.length
    ? (100 * localOrders.filter((r) => (r.backlog || 0) < 0.001).length) /
      localOrders.length
    : 0;
  const cover = localDem ? localStock / (localDem / horizon) : null;
  const turnover =
    localSupply /
    Math.max(
      0.01,
      ledger.reduce((a, r) => a + (r.initial + r.final) / 2, 0),
    );
  const select = (id: string) => {
    setSelected(id);
    setMissionId(null);
    setMode("industrial");
  };
  const pickMission = (id: string) => {
    setMissionId(id);
    setSelected(null);
    setMode("follow");
  };
  const reset = () => {
    setScenario("baseline");
    setKind("baseline");
    setEpoch((n) => n + 1);
    setSelected(null);
    setMissionId(null);
    setMode("national");
    setOptimized(true);
  };
  const selectScenario = (id: string) => {
    setScenario(id);
    setSelected(null);
    setMissionId(null);
    setMode("national");
    setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
  };
  const missionProgress = mission
    ? mission.phase === "return"
      ? mission.returnProgress
      : mission.progress
    : 0;
  const phaseLabel: Record<string, string> = {
    planned: "Planifiée",
    outbound: "En route",
    unloading: "Au quai",
    return: "Retour à vide",
    done: "Terminée",
  };
  return (
    <div className="supply-page" data-testid="supply-page">
      <div className="supply-heading">
        <div>
          <div className="technical-eyebrow">SUPPLY CHAIN DIGITAL TWIN</div>
          <h1>
            Réseau industriel français<span>01 / France continentale</span>
          </h1>
          <p>Implantations publiques. Exploitation et flux de démonstration.</p>
        </div>
        <div className="supply-heading-actions">
          <button className="button" onClick={() => setScenarioOpen((v) => !v)}>
            <Settings2 size={16} />
            Scenario Lab
          </button>
          <button
            className="button"
            onClick={() => download("ccep-logistique-simulee.csv", csv(ledger))}
          >
            <Download size={16} />
            Exporter
          </button>
        </div>
      </div>
      <div className="supply-nav">
        <div className="supply-tabs">
          {[
            "Réseau",
            "Stocks & demande",
            "Transport & service",
            "Optimisation",
          ].map((t) => (
            <button
              className={tab === t ? "active" : ""}
              onClick={() => setTab(t)}
              key={t}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="supply-selects">
          <label>
            Horizon{" "}
            <select
              aria-label="Horizon logistique"
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
            >
              <option value="7">7 jours</option>
              <option value="14">14 jours</option>
              <option value="30">30 jours</option>
            </select>
          </label>
          <label className="select-region">
            Territoire{" "}
            <select
              aria-label="Territoire logistique"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            >
              <option>Tous les territoires</option>
              {[...new Set(data.facilities.map((f) => f.region))].map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
        </div>
      </div>
      {scenarioOpen && (
        <section className="scenario-lab">
          <div className="scenario-lab-heading">
            <div>
              <span className="technical-eyebrow">
                SUPPLY CHAIN SCENARIO LAB
              </span>
              <h2>Modifier une hypothèse. Observer le réseau.</h2>
            </div>
            <button
              className="icon-button"
              aria-label="Fermer le Scenario Lab"
              onClick={() => setScenarioOpen(false)}
            >
              <X size={19} />
            </button>
          </div>
          <div className="lab-controls">
            <label>
              Événement
              <select
                aria-label="Type de perturbation"
                value={kind}
                onChange={(e) => {
                  setKind(e.target.value);
                  const s = data.scenarios.find(
                    (s) => s.kind === e.target.value,
                  )!;
                  selectScenario(s.id);
                }}
              >
                {[
                  ["baseline", "Référence"],
                  ["heat", "Hausse de la demande"],
                  ["outage", "Indisponibilité d’un site"],
                  ["cost", "Coût du transport"],
                  ["delay", "Retards ciblés"],
                  ["recycling", "Collecte PET accrue"],
                ].map(([id, label]) => (
                  <option value={id} key={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hypothèse appliquée
              <select
                aria-label="Hypothèse de scénario"
                value={scenario}
                onChange={(e) => selectScenario(e.target.value)}
              >
                {data.scenarios
                  .filter((s) => s.kind === kind)
                  .map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
              </select>
            </label>
            <button className="button" onClick={reset}>
              <RotateCcw size={16} />
              État initial
            </button>
          </div>
          <div className="scenario-comparison">
            <span>Par rapport au réseau de référence</span>
            <div>
              <strong>{number(m.unserved - baseline.unserved)}</strong>
              <span>palettes non satisfaites en plus</span>
            </div>
            <div>
              <strong>{money(m.cost - baseline.cost, false)}</strong>
              <span>variation du coût aller/retour</span>
            </div>
            <div>
              <strong>{number(m.reverse_pet_pallets)}</strong>
              <span>palettes équivalentes PET séparées</span>
            </div>
          </div>
          <p className="supply-small">
            Affectations calculées par programmation linéaire en Python. Options
            discrètes pré-calculées, sans cumul des perturbations. Les données
            opérationnelles sont fictives.
          </p>
        </section>
      )}
      <div className="supply-kpis">
        <Metric
          label="Stock disponible final"
          value={number(localStock) + " pal."}
          hint="Stock physique final moins réservations, sur les sites du territoire choisi."
        />
        <Metric
          label="Demande prévisionnelle"
          value={number(localDem) + " pal."}
          hint={data.meta.forecast_bridge}
        />
        <Metric
          label="Fill rate projeté"
          value={
            localDem ? percent((100 * localSupply) / localDem) : "Sans demande"
          }
          hint={formula["Fill rate"]}
        />
        <Metric
          label="Capacité utilisée"
          value={
            localCapacity
              ? percent((100 * localProd) / localCapacity)
              : "Sans production"
          }
          hint={formula.Utilisation}
        />
        <Metric
          label="Demande non satisfaite"
          value={number(localBack) + " pal."}
          warning={localBack > 0.01}
          hint="Demandes prévisionnelles non couvertes par stock local et affectations réalisables ; elles restent en attente."
        />
      </div>
      {tab === "Réseau" && (
        <>
          <div className="twin-stage">
            <div className="scene-topline">
              <div>
                <span className="simulation-indicator" />
                {sc.label}
                <span className="scene-context">
                  Simulation animée, aucun suivi GPS
                </span>
              </div>
              <div className="scene-view-toggle">
                {["3D", "2D"].map((v) => (
                  <button
                    key={v}
                    className={view === v ? "active" : ""}
                    onClick={() => setView(v)}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            {view === "3D" ? (
              <Suspense
                fallback={
                  <div className="twin-loading">Chargement du moteur 3D…</div>
                }
              >
                <TwinScene
                  data={data}
                  geo={geo}
                  engine={engine}
                  playing={playing}
                  compressIdle={compressIdle}
                  speed={speed}
                  selected={selected}
                  missionId={missionId}
                  mode={mode}
                  quality={quality}
                  onSelect={select}
                  onMission={pickMission}
                  onTick={onTick}
                  onManual={onManual}
                  onError={webglError}
                  onPerformance={performance}
                />
              </Suspense>
            ) : (
              <Network2D
                data={data}
                geo={geo}
                engine={engine}
                onSelect={select}
                onMission={pickMission}
              />
            )}
            <div className="camera-tools">
              <button
                aria-label="Vue nationale"
                title="Vue nationale"
                onClick={() => {
                  setSelected(null);
                  setMissionId(null);
                  setMode("national");
                }}
              >
                <Globe2 size={18} />
              </button>
              <button
                aria-label="Vue régionale"
                title="Vue régionale"
                onClick={() => {
                  if (!selected) setSelected("grigny");
                  setMode("regional");
                }}
              >
                <MapPin size={18} />
              </button>
              <button
                aria-label="Vue industrielle"
                title="Vue industrielle"
                onClick={() => {
                  if (!selected) setSelected("socx");
                  setMode("industrial");
                }}
              >
                <Factory size={18} />
              </button>
              <button
                aria-label="Mode cinématique"
                title="Mode cinématique"
                className={mode === "cinematic" ? "active" : ""}
                onClick={() => {
                  setSelected(null);
                  setMode(mode === "cinematic" ? "national" : "cinematic");
                }}
              >
                <ScanLine size={18} />
              </button>
              <div />
              <label>
                <span className="sr-only">Qualité du rendu</span>
                <select
                  aria-label="Qualité du rendu"
                  value={quality}
                  onChange={(e) => setQuality(e.target.value)}
                >
                  <option value="high">Haute qualité</option>
                  <option value="balanced">Équilibré</option>
                  <option value="eco">Économique</option>
                </select>
              </label>
            </div>
            {(f || mission) && (
              <aside className="twin-context">
                <div className="context-heading">
                  <span>
                    {mission
                      ? "MISSION DE TRANSPORT"
                      : f?.public
                        ? "IMPLANTATION PUBLIQUE"
                        : "ZONE FICTIVE"}
                  </span>
                  <button
                    aria-label="Fermer le panneau contextuel"
                    onClick={() => {
                      setSelected(null);
                      setMissionId(null);
                      setMode("national");
                    }}
                  >
                    <X size={16} />
                  </button>
                </div>
                {f && (
                  <>
                    <h2>{f.name}</h2>
                    <p className="facility-kind">
                      {f.kind === "production"
                        ? "Site de production"
                        : f.kind === "headquarters"
                          ? "Siège social"
                          : f.kind === "recycling"
                            ? "Recyclage PET & pédagogie"
                            : "Distribution agrégée fictive"}
                    </p>
                    <p>{f.address}</p>
                    {f.public && (
                      <a href={f.source!} target="_blank" rel="noreferrer">
                        Source officielle CCEP
                      </a>
                    )}
                    <div className="context-rule" />
                    <p className="supply-small">
                      Maquette architecturale conceptuelle. Position indicative
                      de commune.
                    </p>
                    {f.kind === "production" && (
                      <>
                        <div className="context-value">
                          <span>Capacité hypothétique</span>
                          <strong>
                            {result.capacities[f.id] / horizon} pal./jour
                          </strong>
                        </div>
                        <div className="context-value">
                          <span>Stock physique en simulation</span>
                          <strong>
                            {number(
                              Object.values(engine.balances)
                                .filter((b) => b.facility === f.id)
                                .reduce((a, b) => a + b.final, 0),
                            )}{" "}
                            pal.
                          </strong>
                        </div>
                      </>
                    )}
                    {f.kind === "headquarters" && (
                      <p className="supply-small">
                        Fonction tertiaire. Aucun stock, aucune production ni
                        livraison industrielle affectée au siège.
                      </p>
                    )}
                    {f.kind === "recycling" && (
                      <p className="supply-small">
                        Flux pédagogiques PET/rPET séparés du stock de boissons
                        et des canettes aluminium. Les quantités ne sont pas des
                        volumes Infineo réels.
                      </p>
                    )}
                    <h3>Connexions du scénario</h3>
                    {plan.flows
                      .filter(
                        (r) => r.origin === f.id || r.destination === f.id,
                      )
                      .slice(0, 5)
                      .map((r, i) => (
                        <div className="context-flow" key={i}>
                          <span>
                            {
                              data.facilities.find(
                                (s) =>
                                  s.id ===
                                  (r.origin === f.id
                                    ? r.destination
                                    : r.origin),
                              )?.name
                            }
                          </span>
                          <strong>{number(r.pallets)} pal.</strong>
                        </div>
                      ))}
                    <button
                      className="button"
                      onClick={() =>
                        setMode(mode === "regional" ? "industrial" : "regional")
                      }
                    >
                      <Focus size={15} />
                      {mode === "regional"
                        ? "Vue industrielle"
                        : "Vue régionale"}
                    </button>
                  </>
                )}
                {mission && (
                  <>
                    <h2>{mission.id}</h2>
                    <p className="facility-kind">
                      {phaseLabel[mission.phase]}
                      {mission.delayed ? " · retard simulé" : ""}
                    </p>
                    <div className="mission-stops">
                      <span>
                        {
                          data.facilities.find((f) => f.id === mission.origin)
                            ?.name
                        }
                      </span>
                      <span>
                        {
                          data.facilities.find(
                            (f) => f.id === mission.destination,
                          )?.name
                        }
                      </span>
                    </div>
                    <div className="context-value">
                      <span>Marchandise</span>
                      <strong>
                        {mission.kind === "recycling"
                          ? "PET collecté · flux séparé"
                          : data.products.find((p) => p.id === mission.product)
                              ?.name}
                      </strong>
                    </div>
                    <div className="context-value">
                      <span>Chargement</span>
                      <strong>{number(mission.load)} / 20 pal.</strong>
                    </div>
                    <div className="context-value">
                      <span>Distance du trajet</span>
                      <strong>{number(mission.distance)} km</strong>
                    </div>
                    <div className="context-value">
                      <span>
                        Progression{" "}
                        {mission.phase === "return" ? "du retour" : ""}
                      </span>
                      <strong>{percent(missionProgress * 100)}</strong>
                    </div>
                    <div className="progress">
                      <span style={{ width: missionProgress * 100 + "%" }} />
                    </div>
                    <div className="context-value">
                      <span>Arrivée estimée</span>
                      <strong>
                        {simulationTime(
                          (mission.departure ?? mission.planned) +
                            mission.travel,
                        )}
                      </strong>
                    </div>
                    <div className="context-value">
                      <span>Risque de retard</span>
                      <strong>
                        {mission.delayed ||
                        (mission.departure !== null &&
                          mission.departure > mission.planned + 2)
                          ? "Élevé · scénario"
                          : "Non déclenché"}
                      </strong>
                    </div>
                    <button
                      className="button"
                      onClick={() =>
                        setMode(mode === "follow" ? "national" : "follow")
                      }
                    >
                      <Truck size={16} />
                      {mode === "follow"
                        ? "Vue nationale"
                        : "Suivre le véhicule"}
                    </button>
                    <p className="supply-small">
                      La position et les valeurs utilisent la même horloge.
                      Accélération visuelle : 36 min simulées par seconde en
                      vitesse 1×, hors temps morts compressés.
                    </p>
                  </>
                )}
              </aside>
            )}
            <div className="scene-legend">
              <span>
                <i className="legend-site" />
                Implantations publiques
              </span>
              <span>
                <i className="legend-hub" />
                Zones fictives
              </span>
              <span>
                <i className="legend-line" />
                Distribution
              </span>
              <span>
                <i className="legend-line green" />
                Collecte PET
              </span>
              {sc.delay > 0 && (
                <span>
                  <i className="legend-line amber" />
                  Retards ciblés
                </span>
              )}
            </div>
          </div>
          <div className="simulation-bar">
            <div className="simulation-play">
              <button
                aria-label={
                  playing
                    ? "Mettre la simulation en pause"
                    : "Lire la simulation"
                }
                onClick={() => setPlaying((v) => !v)}
              >
                {playing ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button
                aria-label="Réinitialiser l’horloge"
                onClick={() => setEpoch((n) => n + 1)}
              >
                <RotateCcw size={16} />
              </button>
              <select
                aria-label="Vitesse de simulation"
                value={speed}
                onChange={(e) => setSpeed(Number(e.target.value))}
              >
                <option value="1">1×</option>
                <option value="3">3×</option>
                <option value="6">6×</option>
              </select>
              <strong>{simulationTime(snapshot.time)}</strong>
            </div>
            <div className="simulation-timeline">
              <div
                style={{
                  width:
                    Math.min(100, (snapshot.time / (horizon * 24)) * 100) + "%",
                }}
              />
            </div>
            <span>{snapshot.active} véhicules en mouvement</span>
            <span>{snapshot.delivered} livraisons terminées</span>
            <small
              data-testid="render-stats"
              data-calls={stats.calls}
              data-triangles={stats.triangles}
              title={`${stats.calls} appels de rendu · ${number(stats.triangles)} triangles`}
            >
              {view === "3D" ? stats.fps + " FPS" : "Mode 2D"}
            </small>
          </div>
          <label
            className="idle-control"
            title="Les périodes sans véhicule en mouvement sont accélérées jusqu’au prochain départ ou retour. Tous les stocks et événements intermédiaires sont calculés. Décocher pour conserver la cadence constante."
          >
            <input
              type="checkbox"
              checked={compressIdle}
              onChange={(e) => setCompressIdle(e.target.checked)}
            />
            Comprimer les temps morts · événements de stock conservés
          </label>
          <div className="network-directory">
            {data.facilities
              .filter((f) => f.public)
              .map((f) => (
                <button
                  className={selected === f.id ? "active" : ""}
                  key={f.id}
                  onClick={() => select(f.id)}
                >
                  <span>
                    {f.kind === "production" ? (
                      <Factory size={17} />
                    ) : f.kind === "headquarters" ? (
                      <Box size={17} />
                    ) : (
                      <ArrowLeftRight size={17} />
                    )}
                  </span>
                  <strong>{f.name}</strong>
                  <small>
                    {f.kind === "production"
                      ? "Production"
                      : f.kind === "headquarters"
                        ? "Siège"
                        : "Boucle PET"}
                  </small>
                </button>
              ))}
          </div>
          <div className="mission-strip">
            <div>
              <h2>Missions en simulation</h2>
              <p>Sélectionner un véhicule pour suivre son trajet.</p>
            </div>
            {engine.missions
              .filter((m) =>
                ["outbound", "return", "unloading"].includes(m.phase),
              )
              .slice(0, 5)
              .map((m) => (
                <button
                  key={m.id}
                  className={missionId === m.id ? "selected" : ""}
                  onClick={() => pickMission(m.id)}
                >
                  <Truck size={17} />
                  <strong>{m.id}</strong>
                  <span>{phaseLabel[m.phase]}</span>
                  <small>
                    {percent(
                      (m.phase === "return" ? m.returnProgress : m.progress) *
                        100,
                    )}
                  </small>
                </button>
              ))}
          </div>
        </>
      )}
      {tab === "Stocks & demande" && (
        <section className="supply-analysis">
          <div className="analysis-heading">
            <h2>Conservation des stocks, par site et produit</h2>
            <p>
              État final du plan sur {horizon} jours. Les réceptions, la
              production et la consommation sont exprimées en palettes.
            </p>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  {[
                    "Site / produit",
                    "Initial",
                    "Production",
                    "Réceptions",
                    "Expéditions",
                    "Consommation",
                    "Final",
                    "Réservé",
                    "Couverture",
                    "Réappro.",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ledger.map((r, i) => {
                  const spec = data.inventory.find(
                    (x) => x.facility === r.facility && x.product === r.product,
                  )!;
                  const dem =
                    data.demand
                      .filter(
                        (d) =>
                          d.facility === r.facility &&
                          d.product === r.product &&
                          d.day < horizon,
                      )
                      .reduce((a, d) => a + d.forecast * sc.demand, 0) /
                    horizon;
                  const available = Math.max(0, r.final - r.reserved);
                  const reorder = dem * spec.lead_days + spec.safety;
                  return (
                    <tr key={i}>
                      <td>
                        <strong>
                          {
                            data.facilities.find((f) => f.id === r.facility)
                              ?.name
                          }
                        </strong>
                        <small>
                          {data.products.find((p) => p.id === r.product)?.name}
                        </small>
                      </td>
                      {[
                        r.initial,
                        r.production,
                        r.receipts,
                        r.shipments,
                        r.consumption,
                        r.final,
                        r.reserved,
                      ].map((v, i) => (
                        <td className="numeric" key={i}>
                          {number(v)}
                        </td>
                      ))}
                      <td>
                        {dem
                          ? (available / dem).toFixed(1) + " j"
                          : "Sans demande"}
                      </td>
                      <td>
                        <span
                          className={
                            available < reorder ? "supply-alert" : "supply-ok"
                          }
                        >
                          {available < reorder
                            ? "À préparer"
                            : dem && available / dem > 20
                              ? "Surstock possible"
                              : "Couvert"}
                        </span>
                        <small>Seuil {number(reorder)} pal.</small>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="supply-formula">
            Stock final = initial + production + réceptions − expéditions −
            consommation. Aucun stock négatif. La demande non servie reste en
            attente.
          </div>
          <div className="forecast-bridge">
            <h3>De la prévision commerciale au besoin logistique</h3>
            <p>
              {data.meta.forecast_bridge}. Les bornes du modèle sont converties
              avec le même coefficient. J29 et J30 sont une extension
              hebdomadaire hypothétique, distincte du modèle à 28 jours.
            </p>
            <div className="demand-bars">
              {data.products.map((p) => {
                const rows = data.demand.filter(
                  (d) =>
                    d.product === p.id &&
                    d.day < horizon &&
                    facilityIds.has(d.facility),
                );
                const q = rows.reduce((a, d) => a + d.forecast * sc.demand, 0),
                  upper = rows.reduce((a, d) => a + d.upper * sc.demand, 0);
                return (
                  <div key={p.id}>
                    <span>{p.name}</span>
                    <div>
                      <i
                        style={{
                          width:
                            Math.min(100, (q / Math.max(1, localDem)) * 200) +
                            "%",
                          background: p.color,
                        }}
                      />
                    </div>
                    <strong>{number(q)} pal.</strong>
                    <small>Borne haute {number(upper)}</small>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      {tab === "Transport & service" && (
        <>
          <section className="supply-analysis">
            <div className="analysis-heading">
              <h2>Service et capacité du plan</h2>
              <p>
                Les indicateurs ci-dessous sont recalculés pour le territoire
                choisi.
              </p>
            </div>
            <div className="service-grid">
              <Metric
                label="OTIF agrégé"
                value={
                  localOrders.length ? percent(localOtif) : "Sans commande"
                }
                hint={formula.OTIF}
              />
              <Metric
                label="Couverture finale"
                value={
                  cover === null ? "Sans demande" : cover.toFixed(1) + " jours"
                }
                hint={formula.Couverture}
              />
              <Metric
                label="Rotation de stock"
                value={turnover.toFixed(2) + "× / " + horizon + " j"}
                hint={formula.Rotation}
              />
            </div>
            <div className="analysis-heading">
              <h2>Missions et coûts du réseau</h2>
              <p>
                Périmètre national : les corridors peuvent traverser plusieurs
                territoires. Aller chargé et retour à vide inclus.
              </p>
            </div>
            <div className="service-grid">
              <Metric
                label="Missions aller projetées"
                value={number(m.trips)}
                hint="Nombre de chargements de capacité 20 palettes, arrondi par corridor et référence, sans mélange de produits."
              />
              <Metric
                label="Distance aller + retour"
                value={number(m.distance) + " km"}
                hint="Somme distance de corridor × 2 × nombre de missions. Distances conceptuelles, facteur routier 1,13."
              />
              <Metric
                label="Taux de remplissage"
                value={percent(m.load_rate)}
                hint="Palettes expédiées / (nombre de chargements × capacité 20)."
              />
              <Metric
                label="Coût transport"
                value={money(m.cost, false)}
                hint={`${sc.cost} €/véhicule-km, hypothèse. Aller chargé et retour vide inclus, hors charges fixes.`}
              />
              <Metric
                label="Coût par palette expédiée"
                value={money(m.cost_pallet, false)}
                hint="Coût total aller-retour / palettes expédiées par le réseau, hors stock déjà au point de distribution."
              />
              <Metric
                label="Kilomètres à vide"
                value={percent(m.empty_km_pct)}
                hint="Retour intégralement vide de même longueur que l’aller, hypothèse explicite de 50 %."
              />
              <Metric
                label="CO₂e estimé"
                value={number(m.co2) + " kg"}
                hint="Distance × 0,30 l/km (hypothèse) × 3,16 kgCO₂e/l (guide ministériel historique, amont + usage)."
              />
              <Metric
                label="Délai transport + manutention"
                value={m.lead_time.toFixed(1) + " h"}
                hint={formula.Délai}
              />
              <Metric
                label="Collecte PET, flux séparé"
                value={number(m.reverse_co2) + " kg CO₂e"}
                hint="La collecte PET ajoute ses kilomètres et émissions, séparément des livraisons. Aucune circularité ou économie carbone nette revendiquée."
              />
            </div>
          </section>
          <section className="supply-analysis">
            <div className="analysis-heading">
              <h2>Événements de la simulation animée</h2>
              <p>
                Horloge en cours : {simulationTime(snapshot.time)}. Ce journal
                éphémère n’est pas un audit réglementaire.
              </p>
            </div>
            <div className="live-events">
              {engine.events.slice(0, 12).map((e, i) => (
                <div key={i}>
                  <time>{simulationTime(e.time)}</time>
                  <span>{e.text}</span>
                </div>
              ))}
            </div>
            <p className="supply-formula">
              Résidu de conservation global :{" "}
              {Math.abs(snapshot.conservationResidual).toExponential(2)}{" "}
              palettes. Stocks physiques + marchandises en transit +
              consommation = stock initial + production.
            </p>
          </section>
        </>
      )}
      {tab === "Optimisation" && (
        <section className="supply-analysis">
          <div className="analysis-heading">
            <h2>Affecter la demande sous contraintes</h2>
            <p>
              Référence : source la plus proche fixée, sans substitution en cas
              de perturbation. Solution optimisée : flux admissibles réaffectés,
              stocks et capacités respectés.
            </p>
          </div>
          <div className="optimization-toggle">
            <button
              className={!optimized ? "active" : ""}
              onClick={() => setOptimized(false)}
            >
              Affectation de référence
            </button>
            <button
              className={optimized ? "active" : ""}
              onClick={() => setOptimized(true)}
            >
              Affectation optimisée
            </button>
          </div>
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Indicateur national</th>
                <th>Référence du scénario</th>
                <th>Optimisé sous contraintes</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Demande non satisfaite", "unserved", "pal."],
                ["Coût aller-retour", "cost", "€"],
                ["Distance aller-retour", "distance", "km"],
                ["Fill rate", "fill_rate", "%"],
                ["CO₂e", "co2", "kg"],
              ].map(([label, key, unit]) => (
                <tr key={key}>
                  <td>{label}</td>
                  <td>
                    {number(result.reference.metrics[key as keyof typeof m])}{" "}
                    {unit}
                  </td>
                  <td>
                    {number(result.optimized.metrics[key as keyof typeof m])}{" "}
                    {unit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="optimization-explanation">
            <ShieldCheck size={22} />
            <div>
              <h3>Une solution calculée, pas une promesse de gain</h3>
              <p>
                HiGHS minimise les coûts de palettes-kilomètres, avec pénalité
                dominante pour la demande non satisfaite. Contraintes :
                disponibilité par produit, capacité cumulée du site, bilan des
                besoins et délai maximal de 18 h. Les coûts de camions entiers
                sont recalculés ensuite ; ils peuvent augmenter malgré une
                meilleure affectation continue. Aucun gain réel CCEP n’est
                revendiqué.
              </p>
              <p>
                Statut solveur : {result.status}.{" "}
                {m.unserved > 0.01
                  ? `${number(m.unserved)} palettes restent non satisfaites : les contraintes sont conservées, la demande n’est pas effacée.`
                  : "Toutes les demandes de cet agrégat sont réalisables dans les hypothèses du modèle."}
              </p>
            </div>
          </div>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Origine</th>
                  <th>Destination</th>
                  <th>Produit</th>
                  <th>Palettes affectées</th>
                </tr>
              </thead>
              <tbody>
                {plan.flows.map((flow, i) => (
                  <tr key={i}>
                    <td>
                      {data.facilities.find((f) => f.id === flow.origin)?.name}
                    </td>
                    <td>
                      {
                        data.facilities.find((f) => f.id === flow.destination)
                          ?.name
                      }
                    </td>
                    <td>
                      {data.products.find((p) => p.id === flow.product)?.name}
                    </td>
                    <td>{number(flow.pallets)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <div className="supply-provenance">
        <Info size={15} />
        <p>
          Implantations :{" "}
          <a
            href="https://www.cocacolaep.com/fr/qui-sommes-nous/nos-implantations/"
            target="_blank"
            rel="noreferrer"
          >
            CCEP France
          </a>
          . Géométrie : IGN / INSEE 2018, simplification Grégoire David, Licence
          Ouverte. Bâtiments conceptuels, coordonnées indicatives de communes.
          Stocks, capacités, consommation, distances et missions sont simulés.
        </p>
      </div>
    </div>
  );
}
function Metric({
  label,
  value,
  hint,
  warning = false,
}: {
  label: string;
  value: string;
  hint: string;
  warning?: boolean;
}) {
  return (
    <div className={"supply-metric " + (warning ? "warning" : "")}>
      <span>
        {label}
        <button
          className="metric-info"
          aria-label={"Formule : " + label}
          title={hint}
        >
          <Info size={13} />
          <span role="tooltip">{hint}</span>
        </button>
      </span>
      <strong>{value}</strong>
    </div>
  );
}
const performanceNow = () => globalThis.performance.now();
function Network2D({
  data,
  geo,
  engine,
  onSelect,
  onMission,
}: {
  data: SupplyData;
  geo: Geography;
  engine: SupplyEngine;
  onSelect: (s: string) => void;
  onMission: (s: string) => void;
}) {
  const d = (points: [number, number][]) =>
    points
      .map(
        ([x, z], i) => (i ? "L" : "M") + (x * 14 + 280) + "," + (z * 14 + 250),
      )
      .join(" ") + "Z";
  return (
    <div className="network-2d">
      <svg
        viewBox="0 0 560 500"
        role="group"
        aria-label="Alternative 2D du réseau français"
      >
        <path d={d(geo.outline)} fill="#e8dfd2" stroke="#cbbfae" />
        {geo.regions.flatMap((r) =>
          r.rings.map((p, i) => (
            <path
              key={r.code + i}
              d={d(p)}
              fill="#f4eee5"
              stroke="#ddd3c6"
              strokeWidth=".7"
            />
          )),
        )}
        {data.routes
          .filter(
            (r) =>
              engine.result.optimized.flows.some((f) => f.route === r.id) ||
              r.kind === "recycling",
          )
          .map((r) => (
            <polyline
              key={r.id}
              points={r.points
                .map(([x, z]) => `${x * 14 + 280},${z * 14 + 250}`)
                .join(" ")}
              fill="none"
              stroke={r.kind === "recycling" ? "#6c8a74" : "#c82635"}
              strokeWidth="1.5"
            />
          ))}
        {data.facilities.map((f) => (
          <g
            role="button"
            tabIndex={0}
            key={f.id}
            aria-label={"Sélectionner " + f.name}
            onClick={() => onSelect(f.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter") onSelect(f.id);
            }}
          >
            <circle
              cx={f.position[0] * 14 + 280}
              cy={f.position[1] * 14 + 250}
              r={f.public ? 5 : 3}
              fill={f.public ? "#bf2636" : "#7d8174"}
            />
            <text
              x={f.position[0] * 14 + 290}
              y={f.position[1] * 14 + 246}
              fontSize="8"
            >
              {f.name.replace(" · démo", "")}
            </text>
          </g>
        ))}
        {engine.missions
          .filter((m) => m.phase === "outbound" || m.phase === "return")
          .map((m) => {
            const r = data.routes.find((r) => r.id === m.route)!;
            const pts = r.points;
            const t = m.phase === "return" ? 1 - m.returnProgress : m.progress;
            const v = t * (pts.length - 1),
              i = Math.min(pts.length - 2, Math.floor(v)),
              frac = v - i;
            const x = pts[i][0] * (1 - frac) + pts[i + 1][0] * frac,
              z = pts[i][1] * (1 - frac) + pts[i + 1][1] * frac;
            return (
              <g
                role="button"
                tabIndex={0}
                key={m.id}
                aria-label={"Mission " + m.id}
                onClick={() => onMission(m.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") onMission(m.id);
                }}
              >
                <rect
                  x={x * 14 + 276}
                  y={z * 14 + 246}
                  width="8"
                  height="5"
                  rx="1"
                  fill={m.kind === "recycling" ? "#47715c" : "#b61e30"}
                />
              </g>
            );
          })}
      </svg>
      <span>Vue 2D fonctionnelle · Même moteur de simulation</span>
    </div>
  );
}

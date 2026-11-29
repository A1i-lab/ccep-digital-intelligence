import {
AlertCircle,
BookOpen,
CalendarDays,
CheckCircle2,
ChevronDown,
ChevronRight,
Clock,
Download,
Factory,
Globe2,
LayoutDashboard,
Menu,
MonitorSmartphone,
Network,
PackageCheck,
Play,
Plus,
Search,
ShieldCheck,
ShoppingCart,
SlidersHorizontal,
Target,
TrendingUp,
Truck,
Users,
Workflow,
X,
} from "lucide-react";
import { lazy,Suspense,useEffect,useRef,useState } from "react";
import {
Area,
AreaChart,
CartesianGrid,
ResponsiveContainer,
Tooltip,
XAxis,
YAxis,
} from "recharts";
import FranceMap from "./components/FranceMap";
import { Button,Card,Empty,Modal,Pill,Stat } from "./components/ui";
import {
chartRows,
csv,
money,
number,
percent,
quality,
shiftDate,
summarize,
windowRows,
type Customer,
type Platform,
type Product,
type Ticket,
} from "./domain";
import { CHART_TOOLTIP,dateLabel,download,useSaved } from "./lib/utils";
import About from "./pages/About";
import Customers from "./pages/Customers";
import Forecasts from "./pages/Forecasts";
import Operations from "./pages/Operations";
import Quality from "./pages/Quality";

const SupplyChain = lazy(() => import("./supply/SupplyChain"));

type Page =
  | "supply"
  | "overview"
  | "customers"
  | "forecast"
  | "quality"
  | "operations"
  | "about";
const nav = [
  { id: "overview", label: "Vue d’ensemble", icon: LayoutDashboard },
  { id: "supply", label: "Supply Chain Twin", icon: Network },
  { id: "customers", label: "Adoption digitale", icon: Users },
  { id: "forecast", label: "Prévisions & revenus", icon: TrendingUp },
  { id: "quality", label: "Qualité des produits", icon: PackageCheck },
  { id: "operations", label: "Opérations digitales", icon: Workflow },
] as const;
export default function App() {
  const [data, setData] = useState<Platform | null>(null),
    [error, setError] = useState("");
  const [page, setPage] = useState<Page>("overview"),
    [region, setRegion] = useState("France"),
    [days, setDays] = useState(28),
    [channel, setChannel] = useState("Tous les circuits");
  const [query, setQuery] = useState(""),
    [menu, setMenu] = useState(false),
    [toast, setToast] = useState(""),
    [detail, setDetail] = useState<Customer | null>(null),
    [showSearch, setShowSearch] = useState(false);
  const [campaign, setCampaign] = useSaved<string[]>("ccep-v1-campaign", []),
    [productEdits, setProductEdits] = useSaved<
      Record<string, Partial<Product>>
    >("ccep-v1-products", {}),
    [ticketEdits, setTicketEdits] = useSaved<Record<string, Partial<Ticket>>>(
      "ccep-v1-tickets",
      {},
    ),
    [audit, setAudit] = useSaved<{ at: string; action: string }[]>(
      "ccep-v1-audit",
      [],
    );
  const [tour, setTour] = useState(-1);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + "data/platform.json", {
      signal: controller.signal,
    })
      .then((r) => {
        if (!r.ok) throw Error("Données indisponibles");
        return r.json();
      })
      .then(setData)
      .catch((e) => {
        if (!controller.signal.aborted) setError(String(e));
      });
    return () => controller.abort();
  }, []);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowSearch(true);
      }
      if (e.key === "Escape") {
        setDetail(null);
        setShowSearch(false);
        setMenu(false);
        setTour(-1);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);
  useEffect(() => {
    if (showSearch) searchInput.current?.focus();
  }, [showSearch]);
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );
  const notify = (s: string) => {
    setToast(s);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4200);
  };
  const log = (action: string) =>
    setAudit((a) =>
      [{ at: new Date().toISOString(), action }, ...a].slice(0, 100),
    );
  const go = (p: Page) => {
    setPage(p);
    setMenu(false);
    setQuery("");
    window.scrollTo({ top: 0, behavior: "auto" });
  };
  const tours: [Page, string, string][] = [
    [
      "overview",
      "Commerce B2B",
      "Filtrer l’activité commerciale et examiner l’adoption digitale.",
    ],
    [
      "supply",
      "Le réseau industriel",
      "Quatre sites de production, un siège et Infineo ; des maquettes conceptuelles sur une géographie réelle.",
    ],
    [
      "supply",
      "Suivre une mission",
      "Le camion sélectionné et son panneau partagent la même horloge et les mêmes données de chargement.",
    ],
    [
      "supply",
      "Hausse de la demande",
      "La demande augmente de 50 %. Les besoins, le stock et les affectations sont recalculés dans le scénario.",
    ],
    [
      "supply",
      "Indisponibilité de Grigny",
      "La capacité simulée de Grigny passe à zéro. Les flux sont réaffectés dans les contraintes restantes.",
    ],
    [
      "quality",
      "Product Studio 3D",
      "Examiner le modèle conceptuel, sa vue éclatée et son conditionnement jusqu’à la palette.",
    ],
    [
      "quality",
      "Corriger un référentiel",
      "Le conditionnement de Fanta présente une incohérence de démonstration. Proposer puis valider la correction locale.",
    ],
    [
      "supply",
      "Comparer les décisions",
      "Comparer coûts, service et demandes non satisfaites. Les résultats ne constituent pas des gains CCEP réels.",
    ],
  ];
  const advanceTour = (n: number) => {
    if (n >= tours.length) {
      setTour(-1);
      notify("Parcours terminé. À toi d’explorer.");
    } else {
      setTour(n);
      go(tours[n][0]);
    }
  };
  if (error)
    return (
      <div className="loading">
        <AlertCircle />
        <h1>Le jeu de démonstration est indisponible.</h1>
        <p>{error}</p>
        <Button onClick={() => location.reload()}>Réessayer</Button>
      </div>
    );
  if (!data)
    return (
      <div className="loading">
        <div className="brand-icon">C</div>
        <h1>Préparation de votre espace</h1>
        <p>Chargement des données de démonstration…</p>
      </div>
    );
  const products = data.products.map((p) => ({ ...p, ...productEdits[p.id] }));
  const tickets = data.tickets.map((t) => ({ ...t, ...ticketEdits[t.id] }));
  const rows = windowRows(data.daily, data.meta.asof, days, region, channel),
    prev = windowRows(data.daily, data.meta.asof, days, region, channel, days),
    stats = summarize(rows),
    before = summarize(prev);
  const customers = data.customers.filter(
    (c) => region === "France" || c.region === region,
  );
  const priorities = [...customers]
    .filter((c) => c.orders > 0 && c.adoption < 70)
    .sort((a, b) => b.priority - a.priority);
  const addCampaign = (c: Customer) => {
    if (campaign.includes(c.id)) {
      notify("Ce compte est déjà dans le plan.");
      return;
    }
    setCampaign((a) => [...a, c.id]);
    log("Compte ajouté au plan : " + c.id);
    notify(
      "Compte ajouté au plan d’accompagnement local. Aucun message envoyé.",
    );
  };
  const exportSummary = () => {
    download("ccep-performance-demo.csv", csv(rows));
    notify("Export de la sélection téléchargé.");
  };
  const averageQuality =
    products.reduce((a, p) => a + quality(p), 0) / products.length;
  return (
    <div className={"app-shell " + (page === "supply" ? "immersive" : "")}>
      <a className="skip-link" href="#main">
        Aller au contenu
      </a>
      {menu && (
        <button
          className="sidebar-shade"
          aria-label="Fermer le menu"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={"sidebar " + (menu ? "open" : "")}>
        <div className="brand">
          <div className="brand-icon">C</div>
          <div>
            <strong>CCEP</strong>
            <span>Digital Intelligence</span>
          </div>
        </div>
        <div className="workspace-label">COMMERCIAL INTELLIGENCE</div>
        <nav aria-label="Navigation principale">
          {nav.map((n) => (
            <button
              key={n.id}
              aria-label={n.label}
              aria-current={page === n.id ? "page" : undefined}
              className={page === n.id ? "active" : ""}
              onClick={() => go(n.id)}
            >
              <n.icon size={20} />
              <span>{n.label}</span>
              {n.id === "operations" && (
                <b>
                  {
                    tickets.filter(
                      (t) => t.status !== "Résolu" && t.age > t.sla,
                    ).length
                  }
                </b>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <button
            className={"about-link " + (page === "about" ? "selected" : "")}
            onClick={() => go("about")}
          >
            <BookOpen size={19} />
            Méthode & sources
          </button>
          <div className="demo-note">
            <div>
              <ShieldCheck size={17} />
              <strong>Portfolio indépendant</strong>
            </div>
            <p>
              Données 100 % synthétiques.
              <br />
              Aucune affiliation à CCEP.
            </p>
            <button onClick={() => advanceTour(0)}>
              <Play size={14} />
              Visite guidée · 3 min
            </button>
          </div>
          <div className="author">
            <div className="avatar">AA</div>
            <div>
              <strong>Ali Abdelhamid</strong>
              <span>Data & Digital Transformation</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button mobile-menu"
              aria-label="Ouvrir le menu"
              onClick={() => setMenu(true)}
            >
              <Menu size={22} />
            </button>
            <span>Espace de démonstration</span>
            <ChevronRight size={14} />
            <strong>
              {nav.find((n) => n.id === page)?.label || "Méthode & sources"}
            </strong>
          </div>
          <div className="topbar-actions">
            <button
              className="search-launch"
              onClick={() => setShowSearch(true)}
            >
              <Search size={17} />
              <span>Rechercher</span>
              <kbd>⌘ K</kbd>
            </button>
            <span className="demo-badge">DÉMO</span>
            <div className="avatar small-avatar">AA</div>
          </div>
        </header>
        <main id="main">
          {page !== "supply" && (
            <div className="page-heading">
              <div>
                <div className="eyebrow">
                  <span />
                  COMMERCIAL & DIGITAL OPERATIONS
                </div>
                <h1>
                  {page === "overview"
                    ? "Performance commerciale"
                    : page === "customers"
                      ? "Adoption digitale B2B"
                      : page === "forecast"
                        ? "Prévisions et scénarios de revenus"
                        : page === "quality"
                          ? "Référentiel produits"
                          : page === "operations"
                            ? "Opérations digitales"
                            : "Méthodologie et sources"}
                </h1>
                <p>
                  {page === "overview"
                    ? "Une vision unifiée pour transformer la performance commerciale."
                    : page === "customers"
                      ? "Identifier les bons comptes et préparer un accompagnement utile."
                      : page === "forecast"
                        ? "Des prévisions mesurées, des hypothèses explicites, des décisions éclairées."
                        : page === "quality"
                          ? "Un catalogue complet pour faciliter chaque commande B2B."
                          : page === "operations"
                            ? "Prioriser les demandes MyCCEP et coordonner les équipes."
                            : "Un démonstrateur conçu pour rendre la transformation digitale tangible."}
                </p>
              </div>
              <Button
                onClick={
                  page === "overview" ? exportSummary : () => advanceTour(0)
                }
              >
                {page === "overview" ? (
                  <Download size={17} />
                ) : (
                  <Play size={17} />
                )}{" "}
                {page === "overview"
                  ? "Exporter les données"
                  : "Parcours de démonstration"}
              </Button>
            </div>
          )}
          {page !== "about" && page !== "supply" && (
            <div className="filterbar">
              <div className="filter-group">
                <Globe2 size={17} />
                <label className="sr-only" htmlFor="region">
                  Zone commerciale
                </label>
                <div className="select-wrap">
                  <select
                    id="region"
                    value={region}
                    onChange={(e) => setRegion(e.target.value)}
                  >
                    <option>France</option>
                    {data.regions.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </div>
                {page === "overview" && (
                  <>
                    <i />
                    <SlidersHorizontal size={16} />
                    <div className="select-wrap">
                      <select
                        aria-label="Circuit commercial"
                        value={channel}
                        onChange={(e) => setChannel(e.target.value)}
                      >
                        <option>Tous les circuits</option>
                        {data.channels.map((c) => (
                          <option key={c}>{c}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} />
                    </div>
                  </>
                )}
              </div>
              <div className="filter-group">
                <CalendarDays size={16} />
                {page === "overview" ? (
                  <div className="select-wrap">
                    <select
                      aria-label="Période d’analyse"
                      value={days}
                      onChange={(e) => setDays(Number(e.target.value))}
                    >
                      <option value="28">28 derniers jours</option>
                      <option value="56">56 derniers jours</option>
                      <option value="84">84 derniers jours</option>
                    </select>
                    <ChevronDown size={14} />
                  </div>
                ) : (
                  <span>
                    {page === "forecast"
                      ? "Horizon : 29 nov. – 26 déc. 2026"
                      : page === "customers"
                        ? "Comptes : 1 – 28 nov. 2026"
                        : "Instantané au 28 nov. 2026"}
                  </span>
                )}
                <span className="snapshot">Données de démo</span>
              </div>
            </div>
          )}
          {page === "overview" && (
            <>
              <div className="overview-network-entry">
                <div className="network-entry-icon">
                  <Factory size={30} />
                </div>
                <div>
                  <span className="technical-eyebrow">
                    DU COMMERCE À L’EXÉCUTION
                  </span>
                  <h2>Supply Chain Digital Twin</h2>
                  <p>
                    Quatre usines françaises, un réseau logistique simulé, des
                    décisions sous contraintes.
                  </p>
                </div>
                <button className="button primary" onClick={() => go("supply")}>
                  Explorer le réseau 3D
                  <ChevronRight size={16} />
                </button>
              </div>
              <div className="stats-grid">
                <Stat
                  label="Chiffre d’affaires net"
                  value={money(stats.revenue)}
                  delta={
                    (stats.revenue >= before.revenue ? "+" : "") +
                    percent(
                      (stats.revenue / Math.max(1, before.revenue) - 1) * 100,
                    )
                  }
                  caption="vs période précédente"
                  icon={TrendingUp}
                />
                <Stat
                  label="Commandes digitales"
                  value={percent(stats.adoption)}
                  delta={
                    (stats.adoption >= before.adoption ? "+" : "") +
                    percent(stats.adoption - before.adoption).replace(
                      " %",
                      " pts",
                    )
                  }
                  caption="vs période précédente"
                  icon={MonitorSmartphone}
                  index={1}
                />
                <Stat
                  label="Commandes traitées"
                  value={number(stats.orders)}
                  delta={number(stats.digital)}
                  caption="via le canal digital"
                  icon={ShoppingCart}
                  index={2}
                />
                <Stat
                  label="Livraisons à l’heure"
                  value={percent(stats.service)}
                  delta={number(stats.ontime)}
                  caption="commandes conformes"
                  icon={Truck}
                />
              </div>
              <div className="overview-charts">
                <Card
                  title="La performance dans le temps"
                  kicker="Chiffre d’affaires net · euros · données synthétiques"
                  action={
                    <Pill>
                      <span className="legend-dot red" />
                      CA net
                    </Pill>
                  }
                >
                  <div className="chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={chartRows(rows)}
                        margin={{ top: 15, right: 15, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient
                            id="revenueGradient"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#e31837"
                              stopOpacity={0.16}
                            />
                            <stop
                              offset="100%"
                              stopColor="#e31837"
                              stopOpacity={0}
                            />
                          </linearGradient>
                        </defs>
                        <CartesianGrid
                          strokeDasharray="3 5"
                          vertical={false}
                          stroke="#eceef1"
                        />
                        <XAxis
                          dataKey="label"
                          tickLine={false}
                          axisLine={false}
                          minTickGap={38}
                          tick={{ fontSize: 12, fill: "#858b97" }}
                          dy={10}
                        />
                        <YAxis
                          tickFormatter={(v) => money(v)}
                          tickLine={false}
                          axisLine={false}
                          width={65}
                          tick={{ fontSize: 12, fill: "#858b97" }}
                        />
                        <Tooltip
                          contentStyle={CHART_TOOLTIP}
                          formatter={(v: number) => [money(v, false), "CA net"]}
                        />
                        <Area
                          isAnimationActive={false}
                          type="monotone"
                          dataKey="revenue"
                          stroke="#e31837"
                          strokeWidth={2.5}
                          fill="url(#revenueGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="chart-footer">
                    <span>
                      <span className="legend-dot red" /> Chiffre d’affaires
                      quotidien
                    </span>
                    <span>
                      {dateLabel(shiftDate(data.meta.asof, 1 - days))} –{" "}
                      {dateLabel(data.meta.asof)} 2026
                    </span>
                  </div>
                </Card>
                <Card
                  title="Une lecture territoriale"
                  kicker="Cliquer sur une zone pour filtrer"
                >
                  <div className="map">
                    <FranceMap
                      data={data}
                      region={region}
                      onRegion={setRegion}
                    />
                  </div>
                  <div className="map-footer">
                    <span>CA sur 28 jours, tous circuits</span>
                    <span className="map-scale" /> <span>6 zones</span>
                  </div>
                </Card>
              </div>
              <div className="bottom-grid">
                <Card
                  title="Vos prochaines actions"
                  kicker="Des priorités explicables, à explorer et à qualifier"
                  action={<Pill tone="red">3 leviers</Pill>}
                >
                  <div className="action-row">
                    <div className="action-icon red-bg">
                      <Users size={20} />
                    </div>
                    <div>
                      <strong>Accompagner les comptes à potentiel</strong>
                      <p>
                        {priorities.length} comptes sous 70 % de commandes
                        digitales · seuil illustratif
                      </p>
                    </div>
                    <button
                      aria-label="Ouvrir les comptes à potentiel"
                      onClick={() => go("customers")}
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                  <div className="action-row">
                    <div className="action-icon amber-bg">
                      <PackageCheck size={20} />
                    </div>
                    <div>
                      <strong>Compléter les fiches produits</strong>
                      <p>
                        {products.filter((p) => quality(p) < 100).length}{" "}
                        références présentent des champs manquants
                      </p>
                    </div>
                    <button
                      aria-label="Ouvrir la qualité des produits"
                      onClick={() => go("quality")}
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                  <div className="action-row">
                    <div className="action-icon blue-bg">
                      <Clock size={20} />
                    </div>
                    <div>
                      <strong>Résorber les demandes en retard</strong>
                      <p>
                        {
                          tickets.filter(
                            (t) => t.age > t.sla && t.status !== "Résolu",
                          ).length
                        }{" "}
                        demandes ouvertes dépassent leur délai de démonstration
                      </p>
                    </div>
                    <button
                      aria-label="Ouvrir les opérations digitales"
                      onClick={() => go("operations")}
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                </Card>
                <Card
                  title="Un socle de confiance"
                  kicker="De la donnée à une action traçable"
                >
                  <div className="trust-score">
                    <div
                      className="ring"
                      style={
                        {
                          "--score": averageQuality + "%",
                        } as React.CSSProperties
                      }
                    >
                      <strong>
                        {Math.round(averageQuality)}
                        <small>/100</small>
                      </strong>
                    </div>
                    <div>
                      <strong>Complétude du catalogue</strong>
                      <p>
                        {products.length} références · 4 contrôles par fiche
                      </p>
                      <button
                        className="text-link"
                        onClick={() => go("quality")}
                      >
                        Consulter les contrôles <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="trust-foot">
                    <ShieldCheck size={16} />
                    <span>Sources, règles et limites documentées</span>
                    <button
                      aria-label="Consulter la méthode"
                      onClick={() => go("about")}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </div>
                </Card>
              </div>
            </>
          )}
          {page === "supply" && (
            <Suspense
              fallback={
                <div className="twin-loading">Chargement du réseau…</div>
              }
            >
              <SupplyChain demoStep={tour} />
            </Suspense>
          )}
          {page === "customers" && (
            <Customers
              customers={customers}
              campaign={campaign}
              addCampaign={addCampaign}
              detail={setDetail}
              query={query}
              setQuery={setQuery}
              notify={notify}
            />
          )}
          {page === "forecast" && <Forecasts data={data} region={region} />}
          {page === "quality" && (
            <Quality
              demoStep={tour}
              products={products}
              onSave={(p) => {
                setProductEdits((a) => ({ ...a, [p.id]: p }));
                log(
                  "Fiche produit corrigée : " +
                    p.id +
                    (p.logisticUnitsPerCase
                      ? " · logistique " +
                        p.logisticUnitsPerCase +
                        " unités/carton"
                      : ""),
                );
                notify(
                  "Fiche de démonstration enregistrée dans ce navigateur.",
                );
              }}
            />
          )}
          {page === "operations" && (
            <Operations
              tickets={tickets.filter(
                (t) => region === "France" || t.region === region,
              )}
              audit={audit}
              onChange={(id, edit) => {
                setTicketEdits((a) => ({ ...a, [id]: { ...a[id], ...edit } }));
                log(`${id} : ${edit.status || "Routage vers " + edit.team}`);
                notify("Demande mise à jour dans ce navigateur.");
              }}
            />
          )}
          {page === "about" && (
            <About
              data={data}
              reset={() => {
                setCampaign([]);
                setProductEdits({});
                setTicketEdits({});
                setAudit([]);
                notify(
                  "Les données locales de démonstration ont été réinitialisées.",
                );
              }}
            />
          )}
          <footer className="footer">
            <span>
              CCEP Digital Intelligence <b>·</b> Portfolio d’Ali Abdelhamid
            </span>
            <span>
              Démonstrateur indépendant <b>·</b> Données synthétiques <b>·</b>{" "}
              v2.0
            </span>
          </footer>
        </main>
      </div>
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={20} />
          {toast}
          <button
            aria-label="Fermer la notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {tour >= 0 && (
        <div className="tour" role="region" aria-label="Visite guidée">
          <div className="tour-top">
            <Pill tone="red">
              {tour + 1} / {tours.length}
            </Pill>
            <button
              aria-label="Fermer la visite guidée"
              onClick={() => setTour(-1)}
            >
              <X size={18} />
            </button>
          </div>
          <h3>{tours[tour][1]}</h3>
          <p>{tours[tour][2]}</p>
          <Button primary onClick={() => advanceTour(tour + 1)}>
            {tour === tours.length - 1 ? "Terminer" : "Continuer"}
            <ChevronRight size={15} />
          </Button>
        </div>
      )}
      {detail && (
        <Modal title={detail.name} close={() => setDetail(null)}>
          <div className="detail-sub">
            <Pill>{detail.id}</Pill>
            <span>
              {detail.region} · {detail.channel}
            </span>
          </div>
          <div className="detail-stats">
            <div>
              <span>CA · 28 jours</span>
              <strong>{money(detail.revenue)}</strong>
            </div>
            <div>
              <span>Adoption digitale</span>
              <strong>{percent(detail.adoption)}</strong>
            </div>
            <div>
              <span>Score de priorité</span>
              <strong>{detail.priority}/100</strong>
            </div>
          </div>
          <h3>Pourquoi ce compte ?</h3>
          <p>
            {detail.reason}. Le score combine 60 % de déficit d’adoption et un
            poids de CA plafonné à 40 points. Il s’agit d’une règle métier
            illustrative, sans prédiction de conversion.
          </p>
          <div className="callout">
            <Target size={20} />
            <div>
              <strong>Action suggérée</strong>
              <p>
                Proposer une prise en main du portail, vérifier l’accès au
                compte, puis accompagner une prochaine commande.
              </p>
            </div>
          </div>
          <p className="muted">
            Compte fictif. L’ajout au plan est local ; aucune campagne n’est
            envoyée.
          </p>
          <Button
            primary
            disabled={campaign.includes(detail.id)}
            onClick={() => addCampaign(detail)}
          >
            <Plus size={16} />
            {campaign.includes(detail.id)
              ? "Déjà dans le plan"
              : "Ajouter au plan d’accompagnement"}
          </Button>
        </Modal>
      )}
      {showSearch && (
        <Modal
          title="Rechercher dans le portefeuille"
          close={() => setShowSearch(false)}
        >
          <div className="search-field">
            <Search size={19} />
            <input
              ref={searchInput}
              aria-label="Rechercher un compte"
              placeholder="Nom, identifiant ou région…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="search-results">
            {data.customers
              .filter((c) =>
                (c.name + " " + c.id + " " + c.region)
                  .toLocaleLowerCase()
                  .includes(query.toLocaleLowerCase()),
              )
              .slice(0, 8)
              .map((c) => (
                <button
                  key={c.id}
                  onClick={() => {
                    setShowSearch(false);
                    setDetail(c);
                  }}
                >
                  <div>
                    <strong>{c.name}</strong>
                    <span>
                      {c.id} · {c.region}
                    </span>
                  </div>
                  <ChevronRight size={17} />
                </button>
              ))}
          </div>
          {data.customers.filter((c) =>
            (c.name + " " + c.id + " " + c.region)
              .toLowerCase()
              .includes(query.toLowerCase()),
          ).length === 0 && <Empty />}
        </Modal>
      )}
    </div>
  );
}

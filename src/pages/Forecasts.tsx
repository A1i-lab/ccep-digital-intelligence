import {
  Activity,
  AlertCircle,
  Download,
  GitBranch,
  Info,
  RotateCcw,
  ShieldCheck,
  Target,
  TrendingUp,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Stat } from "../components/ui";
import {
  csv,
  money,
  percent,
  scenario,
  summarize,
  windowRows,
  type Platform,
} from "../domain";

import { Button, Card, Pill } from "../components/ui";
import { CHART_TOOLTIP, dateLabel, download } from "../lib/utils";

export default function Forecasts({
  data,
  region,
}: {
  data: Platform;
  region: string;
}) {
  const [price, setPrice] = useState(2),
    [elasticity, setElasticity] = useState(-1.2),
    [promo, setPromo] = useState(0);
  const f = data.forecasts[region],
    m = data.metrics[region];
  const base = f.future.reduce((a, x) => a + x.forecast, 0);
  const margin =
    summarize(windowRows(data.daily, data.meta.asof, 28, region)).marginRate /
    100;
  const sim = scenario(base, margin, price, elasticity, promo);
  const chart = [
    ...f.history.map((r) => ({ ...r, label: dateLabel(r.date) })),
    ...f.future.map((r) => ({
      ...r,
      label: dateLabel(r.date),
      interval: [r.lower, r.upper],
    })),
  ];
  return (
    <>
      <div className="stats-grid three">
        <Stat
          label="CA prévu · 28 prochains jours"
          value={money(base)}
          delta="Modèle"
          caption="régression saisonnière Ridge"
          icon={TrendingUp}
        />
        <Stat
          label="Erreur WAPE · test temporel"
          value={percent(m.wape)}
          delta={percent(m.baseline_wape)}
          caption="pour la référence hebdomadaire"
          icon={Target}
        />
        <Stat
          label="Couverture observée · test"
          value={percent(m.coverage)}
          delta="90 %"
          caption="cible indicative de l’intervalle"
          icon={ShieldCheck}
        />
      </div>
      <Card
        title="Rendre l’incertitude visible"
        kicker="Historique observé et prévision hors échantillon · euros"
      >
        <div className="chart tall">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={chart}
              margin={{ top: 20, right: 20, left: 0, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 5" vertical={false} />
              <XAxis
                dataKey="label"
                minTickGap={40}
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12 }}
              />
              <YAxis
                tickFormatter={(v) => money(v)}
                width={75}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                contentStyle={CHART_TOOLTIP}
                formatter={(v: number | number[], name: string) => [
                  Array.isArray(v)
                    ? v.map((x) => money(x)).join(" – ")
                    : money(v),
                  name === "actual"
                    ? "Historique"
                    : name === "forecast"
                      ? "Prévision"
                      : "Intervalle indicatif",
                ]}
              />
              <Area
                isAnimationActive={false}
                type="monotone"
                dataKey="interval"
                stroke="none"
                fill="#e31837"
                fillOpacity={0.12}
              />
              <Area
                isAnimationActive={false}
                type="monotone"
                dataKey="actual"
                stroke="#626a7b"
                strokeWidth={2}
                fill="transparent"
              />
              <Area
                isAnimationActive={false}
                type="monotone"
                dataKey="forecast"
                stroke="#e31837"
                strokeWidth={2.5}
                strokeDasharray="5 3"
                fill="transparent"
              />
              <ReferenceLine
                x="29 nov."
                stroke="#b6bbc4"
                strokeDasharray="4 4"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-footer">
          <span>
            <span className="legend-dot gray" />
            Historique <span className="legend-dot red" />
            Prévision <span className="legend-dot pale" />
            Intervalle indicatif
          </span>
          <Button
            small
            onClick={() => download("ccep-previsions-demo.csv", csv(f.future))}
          >
            <Download size={14} />
            Exporter la prévision
          </Button>
        </div>
      </Card>
      <div className="scenario-grid">
        <Card
          title="Et si vous changiez le prix ?"
          kicker="Laboratoire Revenue Growth Management · hypothèses réglables"
          action={<Pill tone="red">Simulation</Pill>}
        >
          <div className="sliders">
            {[
              {
                label: "Variation du prix catalogue",
                value: price,
                min: -10,
                max: 10,
                step: 0.5,
                unit: " %",
                set: setPrice,
              },
              {
                label: "Élasticité prix de la demande",
                value: elasticity,
                min: -3,
                max: 0,
                step: 0.1,
                unit: "",
                set: setElasticity,
              },
              {
                label: "Remise promotionnelle",
                value: promo,
                min: 0,
                max: 15,
                step: 0.5,
                unit: " %",
                set: setPromo,
              },
            ].map((s) => (
              <label key={s.label}>
                <div>
                  <span>{s.label}</span>
                  <strong>
                    {s.value}
                    {s.unit}
                  </strong>
                </div>
                <input
                  type="range"
                  aria-label={s.label}
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.value}
                  onChange={(e) => s.set(Number(e.target.value))}
                />
                <div className="range-labels">
                  <span>
                    {s.min}
                    {s.unit}
                  </span>
                  <span>
                    {s.max}
                    {s.unit}
                  </span>
                </div>
              </label>
            ))}
          </div>
          <Button
            small
            onClick={() => {
              setPrice(2);
              setElasticity(-1.2);
              setPromo(0);
            }}
          >
            <RotateCcw size={14} />
            Réinitialiser
          </Button>
        </Card>
        <Card
          title="L’impact du scénario"
          kicker="Comparaison avec le CA prévisionnel de référence"
        >
          <div className="scenario-result">
            <span>CHIFFRE D’AFFAIRES SIMULÉ</span>
            <strong>{money(sim.revenue)}</strong>
            <Pill tone={sim.delta >= 0 ? "green" : "red"}>
              {sim.delta >= 0 ? "+" : ""}
              {money(sim.delta)} vs référence
            </Pill>
          </div>
          <div className="scenario-line">
            <span>Variation du volume</span>
            <strong>{percent(sim.volumeChange)}</strong>
          </div>
          <div className="scenario-line">
            <span>Contribution brute simulée</span>
            <strong>{money(sim.contribution)}</strong>
          </div>
          <div className="scenario-line">
            <span>Taux de contribution</span>
            <strong>{percent(sim.marginRate)}</strong>
          </div>
          <div className="callout compact">
            <Info size={18} />
            <p>
              Élasticité choisie, coût unitaire constant, sans contrainte de
              stock ni réaction concurrentielle. Ce résultat n’est pas une
              recommandation de prix.
            </p>
          </div>
        </Card>
      </div>
      <Card
        title="Le modèle, sans boîte noire"
        kicker="Des résultats calculés, jamais des performances commerciales revendiquées"
      >
        <div className="method-grid">
          <div>
            <GitBranch size={23} />
            <h3>Validation temporelle</h3>
            <p>
              Test du 1 au 28 novembre 2026. Ajustement jusqu’au 31 octobre.
              Intervalle issu des erreurs de la fenêtre de calibration
              d’octobre, avant le test.
            </p>
          </div>
          <div>
            <Activity size={23} />
            <h3>Une référence explicite</h3>
            <p>
              Régression Ridge : tendance, saison annuelle et jour de semaine.
              Comparaison à la répétition des 7 derniers jours. WAPE modèle :{" "}
              {percent(m.wape)} ; référence : {percent(m.baseline_wape)}.
            </p>
          </div>
          <div>
            <AlertCircle size={23} />
            <h3>Une portée limitée</h3>
            <p>
              Une seule fenêtre de test sur des données générées. La couverture
              observée n’est pas une garantie future. Aucune validation sur de
              vraies ventes CCEP.
            </p>
          </div>
        </div>
      </Card>
    </>
  );
}

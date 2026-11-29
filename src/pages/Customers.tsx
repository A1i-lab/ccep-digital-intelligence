import {
  Check,
  ClipboardList,
  Download,
  Info,
  Plus,
  Search,
  Target,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Stat } from "../components/ui";
import { csv, money, number, type Customer } from "../domain";

import { Button, Card, Empty, Pill } from "../components/ui";
import { download } from "../lib/utils";

export default function Customers({
  customers,
  campaign,
  addCampaign,
  detail,
  query,
  setQuery,
  notify,
}: {
  customers: Customer[];
  campaign: string[];
  addCampaign: (c: Customer) => void;
  detail: (c: Customer) => void;
  query: string;
  setQuery: (q: string) => void;
  notify: (s: string) => void;
}) {
  const [filter, setFilter] = useState("Tous les comptes"),
    [page, setPage] = useState(0);
  const filtered = [...customers]
    .filter((c) =>
      (c.name + " " + c.id + " " + c.channel)
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .filter(
      (c) =>
        filter === "Tous les comptes" ||
        (filter === "À accompagner"
          ? c.adoption < 70
          : campaign.includes(c.id)),
    )
    .sort((a, b) => b.priority - a.priority);
  const shown = filtered.slice(page * 10, page * 10 + 10);
  useEffect(() => setPage(0), [query, filter, customers.length]);
  const opportunities = customers.filter(
    (c) => c.adoption < 70 && c.orders > 0,
  );
  return (
    <>
      <div className="stats-grid three">
        <Stat
          label="Comptes du portefeuille"
          value={number(customers.length)}
          delta={number(customers.filter((c) => c.adoption >= 70).length)}
          caption="avec ≥ 70 % d’adoption"
          icon={Users}
        />
        <Stat
          label="Comptes à accompagner"
          value={number(opportunities.length)}
          delta="< 70 %"
          caption="de commandes digitales"
          icon={Target}
        />
        <Stat
          label="Plan d’accompagnement"
          value={number(
            customers.filter((c) => campaign.includes(c.id)).length,
          )}
          delta="Local"
          caption="aucun envoi automatique"
          icon={ClipboardList}
        />
      </div>
      <Card
        title="Transformer l’adoption en habitude"
        kicker="Répartition des comptes selon leur part de commandes digitales · 28 jours"
      >
        <div className="adoption-funnel">
          {[
            {
              label: "Découverte",
              min: 0,
              max: 30,
              color: "#e31837",
              desc: "Moins de 30 % en digital",
            },
            {
              label: "Transition",
              min: 30,
              max: 70,
              color: "#ed9d40",
              desc: "De 30 à moins de 70 %",
            },
            {
              label: "Autonomie",
              min: 70,
              max: 101,
              color: "#248c75",
              desc: "Au moins 70 % en digital",
            },
          ].map((s) => (
            <div key={s.label}>
              <div>
                <span className="legend-dot" style={{ background: s.color }} />
                <strong>{s.label}</strong>
                <b>
                  {
                    customers.filter(
                      (c) => c.adoption >= s.min && c.adoption < s.max,
                    ).length
                  }
                </b>
              </div>
              <div className="progress">
                <span
                  style={{
                    width:
                      (customers.filter(
                        (c) => c.adoption >= s.min && c.adoption < s.max,
                      ).length /
                        customers.length) *
                        100 +
                      "%",
                    background: s.color,
                  }}
                />
              </div>
              <p>{s.desc}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card
        title="Un portefeuille, des actions ciblées"
        kicker="Priorisation par règle explicable · ouvrir un compte pour examiner le contexte"
        action={
          <Button
            small
            onClick={() => {
              download(
                "ccep-comptes-demo.csv",
                csv(
                  filtered.map((c) => ({
                    ...c,
                    dans_le_plan: campaign.includes(c.id),
                  })),
                ),
              );
              notify("Liste des comptes filtrés exportée.");
            }}
          >
            <Download size={15} />
            Exporter
          </Button>
        }
      >
        <div className="table-toolbar">
          <div className="search-field">
            <Search size={17} />
            <input
              aria-label="Filtrer les comptes"
              placeholder="Rechercher un compte…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="tabs">
            {["Tous les comptes", "À accompagner", "Dans le plan"].map((f) => (
              <button
                className={filter === f ? "active" : ""}
                key={f}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Compte professionnel</th>
                <th>Circuit</th>
                <th>CA net · 28 j</th>
                <th>Adoption digitale</th>
                <th>Priorité</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((c) => (
                <tr key={c.id}>
                  <td>
                    <button className="table-name" onClick={() => detail(c)}>
                      <strong>{c.name}</strong>
                      <span>
                        {c.id} · {c.region}
                      </span>
                    </button>
                  </td>
                  <td>{c.channel}</td>
                  <td className="numeric">{money(c.revenue, false)}</td>
                  <td>
                    <div className="adoption-cell">
                      <div className="progress">
                        <span
                          style={{
                            width: c.adoption + "%",
                            background:
                              c.adoption >= 70 ? "#248c75" : "#e31837",
                          }}
                        />
                      </div>
                      {c.adoption} %
                    </div>
                  </td>
                  <td>
                    <Pill
                      tone={
                        c.priority >= 70
                          ? "red"
                          : c.priority >= 40
                            ? "amber"
                            : "green"
                      }
                    >
                      {c.priority}/100
                    </Pill>
                  </td>
                  <td>
                    <button
                      className={
                        "table-add " + (campaign.includes(c.id) ? "added" : "")
                      }
                      aria-label={"Ajouter " + c.name + " au plan"}
                      onClick={() => addCampaign(c)}
                    >
                      {campaign.includes(c.id) ? (
                        <Check size={17} />
                      ) : (
                        <Plus size={17} />
                      )}
                      <span>
                        {campaign.includes(c.id) ? "Ajouté" : "Planifier"}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && <Empty />}
        <div className="pagination">
          <span>
            {filtered.length
              ? `${page * 10 + 1}–${Math.min((page + 1) * 10, filtered.length)}`
              : "0"}{" "}
            sur {filtered.length} comptes
          </span>
          <div>
            <Button
              small
              disabled={page === 0}
              onClick={() => setPage((p) => p - 1)}
            >
              Précédent
            </Button>
            <Button
              small
              disabled={(page + 1) * 10 >= filtered.length}
              onClick={() => setPage((p) => p + 1)}
            >
              Suivant
            </Button>
          </div>
        </div>
      </Card>
      <div className="info-line">
        <Info size={17} />
        Les seuils et scores servent à illustrer une démarche métier. Aucun
        effet commercial réel n’est mesuré.
      </div>
    </>
  );
}

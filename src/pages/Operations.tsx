import {
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  FileCheck2,
  GitBranch,
  Info,
  ShoppingCart,
  Workflow,
} from "lucide-react";
import { useState } from "react";
import { Stat } from "../components/ui";
import { csv, type Ticket } from "../domain";

import { Button, Card, Empty, Modal, Pill } from "../components/ui";
import { download } from "../lib/utils";

export default function Operations({
  tickets,
  audit,
  onChange,
}: {
  tickets: Ticket[];
  audit: { at: string; action: string }[];
  onChange: (id: string, edit: Partial<Ticket>) => void;
}) {
  const [filter, setFilter] = useState("Ouvertes"),
    [selected, setSelected] = useState<Ticket | null>(null),
    [tab, setTab] = useState("Demandes");
  const open = tickets.filter((t) => t.status !== "Résolu"),
    late = open.filter((t) => t.age > t.sla);
  const visible = tickets.filter(
    (t) =>
      filter === "Toutes" ||
      (filter === "En retard"
        ? t.age > t.sla && t.status !== "Résolu"
        : t.status !== "Résolu"),
  );
  const current = selected
    ? tickets.find((t) => t.id === selected.id) || null
    : null;
  return (
    <>
      <div className="stats-grid three">
        <Stat
          label="Demandes ouvertes"
          value={String(open.length)}
          delta={String(late.length)}
          caption="en retard sur le SLA illustratif"
          icon={Workflow}
        />
        <Stat
          label="Demandes résolues"
          value={String(tickets.length - open.length)}
          delta="Local"
          caption="état conservé dans le navigateur"
          icon={CheckCircle2}
        />
        <Stat
          label="Catégories de routage"
          value="6"
          delta="Règles"
          caption="déterministes et consultables"
          icon={GitBranch}
        />
      </div>
      <div className="tabs standalone">
        {["Demandes", "Automatisation", "Journal local"].map((t) => (
          <button
            key={t}
            className={tab === t ? "active" : ""}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Demandes" && (
        <Card
          title="La file de travail Omni Contact"
          kicker="Demandes fictives inspirées des enjeux publics de MyCCEP"
          action={
            <div className="select-wrap">
              <select
                aria-label="Filtrer les demandes"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option>Ouvertes</option>
                <option>En retard</option>
                <option>Toutes</option>
              </select>
              <ChevronDown size={14} />
            </div>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Demande / compte</th>
                  <th>Catégorie</th>
                  <th>Délai écoulé</th>
                  <th>Équipe</th>
                  <th>Statut</th>
                  <th>Traiter</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <button
                        className="table-name"
                        onClick={() => setSelected(t)}
                      >
                        <strong>{t.subject}</strong>
                        <span>
                          {t.id} · {t.customer}
                        </span>
                      </button>
                    </td>
                    <td>{t.category}</td>
                    <td>
                      <Pill
                        tone={
                          t.status === "Résolu"
                            ? "neutral"
                            : t.age > t.sla
                              ? "red"
                              : "green"
                        }
                      >
                        {t.age} h / {t.sla} h
                      </Pill>
                    </td>
                    <td>{t.team}</td>
                    <td>
                      <Pill tone={t.status === "Résolu" ? "green" : "neutral"}>
                        {t.status}
                      </Pill>
                    </td>
                    <td>
                      <button
                        className="icon-button"
                        aria-label={"Traiter " + t.id}
                        onClick={() => setSelected(t)}
                      >
                        <ChevronRight size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!visible.length && (
            <Empty text="Aucune demande dans cette sélection." />
          )}
        </Card>
      )}
      {tab === "Automatisation" && (
        <Card
          title="Automatiser ce qui peut être expliqué"
          kicker="Une démonstration de routage par catégorie, sans connexion à un outil tiers"
        >
          <div className="workflow-steps">
            {[
              {
                icon: ShoppingCart,
                title: "Réception",
                text: "Demande synthétique issue du portail B2B.",
              },
              {
                icon: FileCheck2,
                title: "Qualification",
                text: "Catégorie, ancienneté et délai attendu.",
              },
              {
                icon: GitBranch,
                title: "Routage",
                text: "Règle lisible vers l’équipe compétente.",
              },
              {
                icon: CheckCircle2,
                title: "Résolution",
                text: "Validation humaine et événement au journal.",
              },
            ].map((s, i) => (
              <div key={s.title}>
                <s.icon size={28} />
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                {i < 3 && <ChevronRight className="step-next" />}
              </div>
            ))}
          </div>
          <div className="rule-list">
            {[
              ["Connexion", "Service client", "24 h"],
              ["Catalogue", "Data steward", "48 h"],
              ["Inscription", "Omni Contact", "24 h"],
              ["Stock", "Supply chain", "12 h"],
              ["Incident", "Équipe IT", "8 h"],
              ["Livraison", "Service client", "24 h"],
            ].map((r) => (
              <div key={r[0]}>
                <strong>{r[0]}</strong>
                <span>{r[1]}</span>
                <Pill>{r[2]}</Pill>
              </div>
            ))}
          </div>
          <div className="callout">
            <Info size={20} />
            <p>
              Une intégration Power Automate ou Salesforce pourrait appliquer
              ces règles via API. Cette version exécute seulement le workflow
              dans le navigateur, sans système externe.
            </p>
          </div>
        </Card>
      )}
      {tab === "Journal local" && (
        <Card
          title="Un historique consultable"
          kicker="Événements du navigateur · indicatif, non immuable, sans valeur d’audit réglementaire"
          action={
            <Button
              small
              disabled={!audit.length}
              onClick={() => download("ccep-journal-demo.csv", csv(audit))}
            >
              <Download size={14} />
              Exporter
            </Button>
          }
        >
          {audit.length ? (
            <div className="audit-list">
              {audit.map((a, i) => (
                <div key={i}>
                  <CheckCircle2 size={18} />
                  <strong>{a.action}</strong>
                  <time>{new Date(a.at).toLocaleString("fr-FR")}</time>
                </div>
              ))}
            </div>
          ) : (
            <Empty text="Les actions sur les comptes, fiches et demandes apparaîtront ici." />
          )}
        </Card>
      )}
      {current && (
        <Modal title={current.subject} close={() => setSelected(null)}>
          <div className="detail-sub">
            <Pill>{current.id}</Pill>
            <span>{current.customer}</span>
          </div>
          <div className="detail-stats">
            <div>
              <span>Catégorie</span>
              <strong>{current.category}</strong>
            </div>
            <div>
              <span>Délai écoulé / SLA</span>
              <strong>
                {current.age} h / {current.sla} h
              </strong>
            </div>
          </div>
          <h3>Routage proposé</h3>
          <p>
            La catégorie « {current.category} » oriente la demande vers{" "}
            <strong>{current.team}</strong>. Le délai de {current.sla} heures
            est une hypothèse du démonstrateur.
          </p>
          <label className="field-label">
            Statut
            <select
              aria-label="Statut de la demande"
              value={current.status}
              onChange={(e) => onChange(current.id, { status: e.target.value })}
            >
              <option>À qualifier</option>
              <option>En cours</option>
              <option>Résolu</option>
            </select>
          </label>
          <div className="callout">
            <Info size={18} />
            <p>
              La résolution est enregistrée localement. Aucune demande
              Salesforce réelle n’est modifiée.
            </p>
          </div>
          <Button
            primary
            disabled={current.status === "Résolu"}
            onClick={() => {
              onChange(current.id, { status: "Résolu" });
              setSelected(null);
            }}
          >
            <CheckCircle2 size={17} />
            Marquer comme résolue
          </Button>
        </Modal>
      )}
    </>
  );
}

import {
  Database,
  ExternalLink,
  GitBranch,
  Info,
  MonitorSmartphone,
  RotateCcw,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import { useState } from "react";
import { number, type Platform } from "../domain";

import { Button, Card, Modal, Pill } from "../components/ui";

export default function About({
  data,
  reset,
}: {
  data: Platform;
  reset: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const sources = [
    {
      title: "CCEP France · implantations industrielles",
      url: "https://www.cocacolaep.com/fr/qui-sommes-nous/nos-implantations/",
      text: "Quatre usines : Socx, Grigny, Castanet-Tolosan et Les Pennes-Mirabeau. Siège à Issy et boucle PET Infineo représentés avec des bâtiments conceptuels. Positions indicatives de communes.",
    },
    {
      title: "Infineo · recyclage du PET",
      url: "https://www.infineo-economiecirculaire.com/presentation/",
      text: "Le centre concerne le PET et le rPET. Le flux inverse simulé est indépendant des canettes aluminium et des stocks de boissons.",
    },
    {
      title: "CCEP France · caractéristiques des emballages",
      url: "https://www.cocacolaep.com/assets/France/Nos-engagements/Nos-publications/Fiches-produits-relatives-aux-qualites-et-caracteristiques-environnementales-1-1.pdf",
      text: "Fiche du 15 janvier 2025 : canettes 33 cl et bouteilles PET 50 cl. Habillages 3D originaux ; cartons, palettes, dimensions et capacités de démonstration sont hypothétiques.",
    },
    {
      title: "IGN / INSEE · géométrie simplifiée",
      url: "https://github.com/gregoiredavid/france-geojson",
      text: "Contours 2018 simplifiés par Grégoire David sous Licence Ouverte. France continentale projetée en Lambert 93 ; régions extrudées. Corridors conceptuels, aucun itinéraire opérationnel CCEP.",
    },
    {
      title: "Great execution · Rapport annuel 2025",
      url: "https://www.cocacolaep.com/investors/financial-reports-and-results/latest-annual-report/great-execution/",
      text: "MyCCEP : environ 280 000 clients inscrits et 2,38 Md€ de revenus en 2025. Contexte groupe ; aucune extrapolation aux données de la démo.",
    },
    {
      title: "Capital Markets Event 2025 · transformation",
      url: "https://www.cocacolaep.com/assets/Investors/Presentations/2025/Capital_Markets_Event.pdf",
      text: "Trois plateformes : Reporting & Analytics (Databricks / Azure), SAP nouvelle génération et Salesforce Front Office.",
    },
    {
      title: "CCEP Careers · Assistant Chef de Projet Digital",
      url: "https://www.ccep.jobs/pt-br/vaga/issy-les-moulineaux/stage-6-mois-assistant-chef-de-projet-digital-f-h-x-issy-les-moulineaux-janvier-2027/1299/44034092288",
      text: "Annonce officielle indexée, réf. 112357 : MyCCEP, configuration produit Salesforce, support client, tests UAT et régressions. URL LinkedIn initiale indisponible ; disponibilité de l’offre non garantie.",
    },
    {
      title: "CCEP France · recrutement et implantation",
      url: "https://www.ccep.jobs/fr",
      text: "Production, commercialisation et distribution en France. Un contexte industriel et B2B qui relie service client, commerce et logistique.",
    },
    {
      title: "Rapports annuels · bibliothèque officielle",
      url: "https://www.cocacolaep.com/investors/financial-reports-and-results/integrated-reports/",
      text: "Point d’entrée officiel vers les rapports annuels, avec le rapport 2025 disponible lors de la recherche.",
    },
  ];
  return (
    <>
      <div className="about-hero">
        <div>
          <Pill tone="red">PROJET DE PORTFOLIO INDÉPENDANT</Pill>
          <h2>
            Relier le commerce,
            <br />
            la donnée et l’action.
          </h2>
          <p>
            Une plateforme qui traduit les enjeux publics de CCEP en un parcours
            de décision B2B. Conçue par Ali Abdelhamid pour présenter une
            démarche de transformation digitale le 30 novembre 2026.
          </p>
          <div className="about-tags">
            <Pill>Data engineering</Pill>
            <Pill>Business intelligence</Pill>
            <Pill>Digital operations</Pill>
          </div>
        </div>
        <div className="about-symbol">
          <Database size={60} />
          <span>
            People. Process.
            <br />
            Data. Technology.
          </span>
        </div>
      </div>
      <div className="method-grid about-method">
        <Card>
          <Database size={26} />
          <h3>{number(data.meta.orders)} commandes fictives</h3>
          <p>
            {data.meta.customers} comptes, 12 références, 6 zones et 3 circuits.
            Graine {data.meta.seed}. Génération reproductible entre le 30
            novembre 2025 et le 28 novembre 2026.
          </p>
        </Card>
        <Card>
          <ShieldCheck size={26} />
          <h3>Des limites visibles</h3>
          <p>
            Ni donnée interne CCEP, ni chiffre de vente réel. Les scores sont
            des règles illustratives ; la prévision est évaluée uniquement sur
            des données synthétiques.
          </p>
        </Card>
        <Card>
          <Workflow size={26} />
          <h3>Des actions concrètes</h3>
          <p>
            Filtres, exports, plan d’accompagnement, correction des fiches et
            traitement des demandes. Les modifications persistent localement et
            peuvent être réinitialisées.
          </p>
        </Card>
      </div>
      <Card
        title="Les sources qui orientent le produit"
        kicker="Recherche documentaire effectuée le 29 novembre 2026 · sources primaires publiques"
      >
        <div className="sources">
          {sources.map((s) => (
            <a href={s.url} target="_blank" rel="noreferrer" key={s.title}>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
              <ExternalLink size={18} />
            </a>
          ))}
        </div>
      </Card>
      <Card
        title="Une architecture proportionnée au démonstrateur"
        kicker="Reproductible hors ligne, consultable sans compte ni clé API"
      >
        <div className="architecture">
          {[
            [
              "Python + SciPy",
              "Génération, Ridge et optimisation linéaire HiGHS",
            ],
            ["SQLite + CSV", "Transactions, stocks et flux réconciliables"],
            ["JSON versionné", "Instantané, prévisions et métriques"],
            [
              "React + Three.js",
              "Simulation à pas fixe, scènes 3D et workflows locaux",
            ],
          ].map((s, i) => (
            <div key={s[0]}>
              <span>
                {i === 0 ? (
                  <Database size={20} />
                ) : i === 3 ? (
                  <MonitorSmartphone size={20} />
                ) : (
                  <GitBranch size={20} />
                )}
              </span>
              <strong>{s[0]}</strong>
              <p>{s[1]}</p>
            </div>
          ))}
        </div>
        <div className="callout">
          <Info size={20} />
          <p>
            Cette version est une application statique avec pipeline analytique
            hors ligne. Salesforce, MyCCEP, SAP et Power Automate sont des
            points d’intégration envisagés, sans connexion active. Un usage réel
            nécessiterait authentification, API, stockage serveur, contrôle
            d’accès et validation métier.
          </p>
        </div>
      </Card>
      <Card
        title="Un projet cohérent avec un parcours"
        kicker="Du terrain industriel au pilotage des systèmes d’information"
      >
        <p className="bio">
          Master en Ingénierie des Données et Évaluation Économétrique,
          expérience Data Analyst chez Air France Industries KLM Engineering &
          Maintenance (mai–octobre 2026), pratique de Python, SQL, Power BI, OCR
          et automatisation. La compréhension des opérations B2B et la formation
          complémentaire au CNAM en systèmes d’information donnent à ce projet
          son point de départ : produire une solution utilisable, puis expliquer
          ce qu’elle permet réellement de décider.
        </p>
        <div className="about-actions">
          <a
            className="button"
            href="https://github.com/A1i-lab/ccep-digital-intelligence"
            target="_blank"
            rel="noreferrer"
          >
            <GitBranch size={16} />
            Code source & documentation
            <ExternalLink size={14} />
          </a>
          <Button onClick={() => setConfirm(true)}>
            <RotateCcw size={16} />
            Réinitialiser la démonstration
          </Button>
        </div>
      </Card>
      {confirm && (
        <Modal
          title="Réinitialiser la démonstration"
          close={() => setConfirm(false)}
        >
          <p>
            Les comptes du plan, les corrections de fiches, les statuts des
            demandes et le journal de ce navigateur seront remis à zéro.
          </p>
          <Button
            primary
            onClick={() => {
              reset();
              setConfirm(false);
            }}
          >
            Réinitialiser les données locales
          </Button>
        </Modal>
      )}
    </>
  );
}

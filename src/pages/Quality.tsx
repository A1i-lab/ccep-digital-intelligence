import {
AlertCircle,
Check,
CheckCircle2,
ChevronRight,
Filter,
Info,
PackageCheck,
ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { Stat } from "../components/ui";
import { issues,percent,quality,type Product } from "../domain";
import ProductStudio from "../product/ProductStudio";

import { Button,Card,Empty,Modal,Pill } from "../components/ui";

export default function Quality({
  products,
  onSave,
  demoStep=-1,
}: {
  products: Product[];
  demoStep?:number;
  onSave: (p: Product) => void;
}) {
  const [edit, setEdit] = useState<Product | null>(null),
    [onlyIssues, setOnlyIssues] = useState(false);
  const visible = products.filter((p) => !onlyIssues || quality(p) < 100);
  return (
    <>
      <ProductStudio products={products} onSave={onSave} demoStep={demoStep}/>
      <div className="stats-grid three">
        <Stat
          label="Complétude moyenne"
          value={percent(
            products.reduce((a, p) => a + quality(p), 0) / products.length,
          )}
          delta="4 règles"
          caption="titre, visuel, descriptif, unité"
          icon={ShieldCheck}
        />
        <Stat
          label="Fiches à compléter"
          value={String(products.filter((p) => quality(p) < 100).length)}
          delta={String(products.length)}
          caption="références contrôlées"
          icon={PackageCheck}
        />
        <Stat
          label="Vigilance disponibilité"
          value={String(products.filter((p) => p.stock < 80).length)}
          delta="< 80"
          caption="colis en stock · seuil illustratif"
          icon={PackageCheck}
        />
      </div>
      <div className="info-line">
        <Info size={17} />
        Catalogue fictif. Les changements sont conservés dans ce navigateur ;
        aucune synchronisation avec Salesforce.
      </div>
      <Card
        title="La qualité, référence par référence"
        kicker="Contrôles de complétude et disponibilité indicative"
        action={
          <button
            className={"button small " + (onlyIssues ? "primary" : "")}
            onClick={() => setOnlyIssues((v) => !v)}
          >
            <Filter size={15} />
            {onlyIssues ? "Toutes les fiches" : "Fiches à compléter"}
          </button>
        }
      >
        <div className="product-grid">
          {visible.map((p) => (
            <div className="product-card" key={p.id}>
              <div
                className="product-visual"
                style={{ "--product-color": p.color } as React.CSSProperties}
              >
                <div className={"can "+(p.pack.includes("50")?"catalog-bottle":"")}>
                  <div className="can-top" />
                  <div className="can-label">
                    <span>DEMO</span>
                    <strong>{p.name.split(" ")[0]}</strong>
                    <small>{p.pack.includes("33") ? "330 ml" : "500 ml"}</small>
                  </div>
                  <div className="can-bottom" />
                </div>
                <Pill tone={quality(p) === 100 ? "green" : "amber"}>
                  {quality(p) === 100 ? (
                    <CheckCircle2 size={12} />
                  ) : (
                    <AlertCircle size={12} />
                  )}{" "}
                  {quality(p)} %
                </Pill>
              </div>
              <div className="product-info">
                <span className="product-id">
                  {p.id} · {p.category}
                </span>
                <h3>{p.name}</h3>
                <p>
                  {p.pack} ·{" "}
                  {p.price.toLocaleString("fr-FR", {
                    style: "currency",
                    currency: "EUR",
                  })}{" "}
                  / colis
                </p>
                <div className="product-flags">
                  <Pill tone={p.stock < 80 ? "amber" : "neutral"}>
                    {p.stock} colis en stock
                  </Pill>
                </div>
                <div className="issues">
                  {issues(p).length
                    ? issues(p).join(" · ")
                    : "Tous les champs sont renseignés"}
                </div>
                <Button small onClick={() => setEdit({ ...p })}>
                  Examiner la fiche <ChevronRight size={14} />
                </Button>
              </div>
            </div>
          ))}
        </div>
        {visible.length === 0 && (
          <Empty text="Toutes les fiches sont complètes." />
        )}
      </Card>
      {edit && (
        <Modal
          title={"Fiche de démonstration · " + edit.id}
          close={() => setEdit(null)}
        >
          <p className="muted">
            Ces champs illustrent une revue de catalogue. Cocher « présent »
            atteste uniquement l’état de la donnée fictive ; aucun fichier image
            n’est téléversé.
          </p>
          <label className="field-label">
            Titre du produit
            <input
              value={edit.name}
              onChange={(e) =>
                setEdit({
                  ...edit,
                  name: e.target.value,
                  title: !!e.target.value.trim(),
                })
              }
            />
          </label>
          <div className="check-fields">
            {(["title", "image", "description", "unit"] as const).map(
              (field, i) => (
                <label key={field}>
                  <input
                    type="checkbox"
                    checked={edit[field]}
                    onChange={(e) =>
                      setEdit({ ...edit, [field]: e.target.checked })
                    }
                  />
                  <span>
                    {
                      [
                        "Titre renseigné",
                        "Visuel présent dans le référentiel",
                        "Description renseignée",
                        "Unité de vente renseignée",
                      ][i]
                    }
                  </span>
                </label>
              ),
            )}
          </div>
          <div className="callout">
            <ShieldCheck size={20} />
            <p>
              Score après modification : <strong>{quality(edit)} / 100</strong>.
              La conformité réglementaire et l’exactitude des contenus ne sont
              pas vérifiées.
            </p>
          </div>
          <Button
            primary
            disabled={!edit.name.trim()}
            onClick={() => {
              onSave(edit);
              setEdit(null);
            }}
          >
            <Check size={17} />
            Enregistrer la fiche locale
          </Button>
        </Modal>
      )}
    </>
  );
}

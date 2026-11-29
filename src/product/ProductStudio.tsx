import {
  CheckCircle2,
  ChevronRight,
  Info,
  Layers3,
  Pause,
  Play,
} from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import type { Product } from "../domain";
import { number, percent, quality } from "../domain";
import {
  packageMetrics,
  packaging,
  productIssues,
  referenceQuality,
} from "./packaging";
const ProductScene = lazy(() => import("./ProductScene"));
export default function ProductStudio({
  products,
  onSave,
  demoStep = -1,
}: {
  products: Product[];
  demoStep?: number;
  onSave: (p: Product) => void;
}) {
  const [id, setId] = useState("SKU-001"),
    [level, setLevel] = useState("single"),
    [pallets, setPallets] = useState(16),
    [exploded, setExploded] = useState(false),
    [rotating, setRotating] = useState(
      !matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [preset, setPreset] = useState("front"),
    [showCorrection, setShowCorrection] = useState(false);
  const product = products.find((p) => p.id === id) || products[0],
    spec = packaging(product),
    metrics = packageMetrics(spec, level, pallets),
    anomalies = productIssues(product, products);
  useEffect(() => {
    if (demoStep === 6) {
      setId("SKU-003");
      setLevel("single");
      setShowCorrection(true);
    }
    if (demoStep === 5) {
      setId("SKU-001");
      setLevel("single");
    }
  }, [demoStep]);
  const fix = () => {
    onSave({
      ...product,
      logisticUnitsPerCase: spec.unitsCase,
      volumeMl: product.pack.includes("50") ? 500 : 330,
    });
    setShowCorrection(false);
  };
  return (
    <section className="product-studio" data-testid="product-studio">
      <div className="product-studio-header">
        <div>
          <span className="technical-eyebrow">PRODUCT STUDIO 3D</span>
          <h2>Du produit au réseau logistique.</h2>
          <p>
            Modèle de révolution et habillage conceptuel original. Aucune
            reproduction officielle.
          </p>
        </div>
        <label>
          <span>Référence du catalogue</span>
          <select
            aria-label="Produit du Studio 3D"
            value={product.id}
            onChange={(e) => {
              setId(e.target.value);
              setExploded(false);
              setShowCorrection(false);
            }}
          >
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {p.pack}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="studio-layout">
        <div className="studio-left">
          <div className="studio-levels">
            {[
              ["single", "Produit"],
              ["pack", "Pack de 6"],
              ["case", "Carton"],
              ["pallet", "Palette"],
              ["trailer", "Remorque"],
            ].map(([key, label]) => (
              <button
                className={level === key ? "active" : ""}
                key={key}
                onClick={() => {
                  setLevel(key);
                  setExploded(false);
                  setPreset("front");
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="product-viewport">
            <Suspense
              fallback={
                <div className="twin-loading">Préparation du studio…</div>
              }
            >
              <ProductScene
                product={product}
                level={level}
                pallets={pallets}
                exploded={exploded}
                rotating={rotating}
                preset={preset}
                onManual={() => {
                  /* Rendering suspends auto-rotation for 6.5 seconds after manipulation. */
                }}
              />
            </Suspense>
            <div className="studio-caption">
              <span>
                {level === "single"
                  ? spec.container === "can"
                    ? "CANETTE ALUMINIUM · CONCEPT"
                    : "BOUTEILLE PET · CONCEPT"
                  : level === "trailer"
                    ? "PACKAGING & PALLET EXPLORER"
                    : "CONDITIONNEMENT SIMULÉ"}
              </span>
              <strong>{product.name}</strong>
            </div>
            <div className="product-camera">
              <button
                aria-label={
                  rotating
                    ? "Pause de présentation produit"
                    : "Rotation de présentation produit"
                }
                onClick={() => setRotating((v) => !v)}
              >
                {rotating ? <Pause size={17} /> : <Play size={17} />}
              </button>
              <button
                aria-label="Vue produit de face"
                onClick={() => setPreset("front")}
              >
                Face
              </button>
              <button
                aria-label="Vue de la languette"
                onClick={() => setPreset("top")}
              >
                Dessus
              </button>
              <button
                aria-label="Vue du fond"
                onClick={() => setPreset("bottom")}
              >
                Fond
              </button>
              <button
                aria-label="Vue latérale"
                onClick={() => setPreset("side")}
              >
                Profil
              </button>
              {level === "single" && spec.container === "can" && (
                <button
                  className={exploded ? "active" : ""}
                  onClick={() => {
                    setExploded((v) => !v);
                    setPreset("front");
                  }}
                >
                  <Layers3 size={16} />
                  {exploded ? "Assembler" : "Vue éclatée"}
                </button>
              )}
            </div>
            {exploded && (
              <div className="exploded-annotations">
                <span>Languette · ouverture</span>
                <span>Couvercle · fermeture</span>
                <span>Sertissage · liaison périphérique</span>
                <span>Corps · contenant imprimé</span>
                <span>Fond · appui concave</span>
              </div>
            )}
          </div>
          <div className="packaging-metrics">
            <div>
              <span>Unités représentées</span>
              <strong>{number(metrics.units)}</strong>
            </div>
            <div>
              <span>Volume de boisson</span>
              <strong>
                {new Intl.NumberFormat("fr-FR", {
                  maximumFractionDigits: 2,
                }).format(metrics.litres)}{" "}
                L
              </strong>
            </div>
            <div>
              <span>Masse estimée</span>
              <strong>{metrics.mass.toFixed(1)} kg</strong>
            </div>
            <div>
              <span>Cartons / palettes</span>
              <strong>
                {metrics.cases} / {metrics.pallets}
              </strong>
            </div>
          </div>
          {level === "trailer" && (
            <label className="trailer-capacity">
              Palettes demandées{" "}
              <strong>
                {pallets} / {metrics.maxAllowed} admissibles
              </strong>
              <input
                aria-label="Nombre de palettes dans la remorque"
                type="range"
                min="1"
                max="36"
                value={pallets}
                onChange={(e) => setPallets(Number(e.target.value))}
              />
              <span>
                {metrics.overload
                  ? `Chargement limité à ${metrics.maxAllowed} palettes : contrainte physique.`
                  : `Occupation au sol : ${percent(metrics.fill)}. ${number(metrics.mass)} / 24 000 kg.`}
              </span>
            </label>
          )}
          <div className="packaging-assumptions">
            <Info size={15} />
            <p>
              Hypothèses : {spec.unitsCase} unités/carton, 48 cartons/palette,
              palette 1,20 × 0,80 m. Remorque 13,60 × 2,45 × 2,70 m, charge
              utile 24 t, 33 palettes maximum.{" "}
              {spec.container === "can"
                ? "Canette 33 cl documentée pour les références Coca-Cola, Fanta, Sprite et Fuze Tea ; dimensions et palettisation de démonstration."
                : "Format PET 50 cl distinct de la canette ; représentation conceptuelle."}{" "}
              Ni plan industriel ni logiciel certifié de chargement.
            </p>
          </div>
        </div>
        <aside className="product-reference">
          <div className="reference-heading">
            <span>RÉFÉRENTIEL PRODUIT</span>
            <strong>{product.id}</strong>
          </div>
          <h3>{product.name}</h3>
          <div className="reference-line">
            <span>Famille</span>
            <strong>{product.category}</strong>
          </div>
          <div className="reference-line">
            <span>Volume affiché</span>
            <strong>{spec.volumeMl} ml</strong>
          </div>
          <div className="reference-line">
            <span>Contenant</span>
            <strong>{spec.container === "can" ? "Aluminium" : "PET"}</strong>
          </div>
          <div className="reference-line">
            <span>Statut</span>
            <strong>{product.active ? "Actif" : "Inactif"}</strong>
          </div>
          <div className="reference-line">
            <span>Catalogue commercial</span>
            <strong>{spec.unitsCase} unités/carton</strong>
          </div>
          <div className="reference-line">
            <span>Référentiel logistique</span>
            <strong>{spec.logisticUnitsCase} unités/carton</strong>
          </div>
          <div className="reference-line">
            <span>Palette simulée</span>
            <strong>{spec.unitsCase * 48} unités</strong>
          </div>
          <div className="reference-line">
            <span>Disponibilité catalogue</span>
            <strong>{product.stock} colis fictifs</strong>
          </div>
          <div className="reference-line">
            <span>Complétude existante</span>
            <strong>{quality(product)} / 100</strong>
          </div>
          <div className="reference-quality">
            <strong>
              {referenceQuality(product, products)}
              <small>/100</small>
            </strong>
            <span>
              Contrôles du référentiel
              <br />9 règles, pondération uniforme
            </span>
          </div>
          <div className="quality-anomalies">
            <h3>
              {anomalies.length
                ? "Anomalies détectées"
                : "Référentiel cohérent"}
            </h3>
            {anomalies.length ? (
              anomalies.map((a) => (
                <p key={a}>
                  <span /> {a}
                </p>
              ))
            ) : (
              <p>
                <CheckCircle2 size={16} />
                Aucun contrôle déclenché.
              </p>
            )}
          </div>
          {spec.logisticUnitsCase !== spec.unitsCase ||
          spec.volumeMl !== (product.pack.includes("50") ? 500 : 330) ? (
            <>
              <button
                className="button primary"
                onClick={() => setShowCorrection((v) => !v)}
              >
                Proposer une correction
                <ChevronRight size={15} />
              </button>
              {showCorrection && (
                <div className="correction-proposal">
                  <h4>Aligner les référentiels</h4>
                  <p>
                    Valider {spec.unitsCase} unités par carton et{" "}
                    {product.pack.includes("50") ? 500 : 330} ml, selon le
                    catalogue de démonstration. Une incohérence peut fausser les
                    quantités et le chargement.
                  </p>
                  <button className="button primary" onClick={fix}>
                    <CheckCircle2 size={15} />
                    Valider la correction locale
                  </button>
                  <p>
                    Enregistrement dans le navigateur et dans le journal local.
                  </p>
                </div>
              )}
            </>
          ) : null}
          <div className="public-product-note">
            <ShieldNote />
            <p>
              Formats publics :{" "}
              <a
                href="https://www.cocacolaep.com/assets/France/Nos-engagements/Nos-publications/Fiches-produits-relatives-aux-qualites-et-caracteristiques-environnementales-1-1.pdf"
                target="_blank"
                rel="noreferrer"
              >
                fiche CCEP du 15 janvier 2025
              </a>
              . Les conditionnements secondaires, la masse et l’habillage sont
              des hypothèses de portfolio.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
function ShieldNote() {
  return <Info size={16} />;
}

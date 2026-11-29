import * as T from "three";
import type { Product } from "../domain";
import { box, cylinder, material, mats } from "../three/primitives";
import { packageMetrics, packaging } from "./packaging";
export type ProductModel = {
  root: T.Group;
  parts: {
    name: string;
    object: T.Object3D;
    base: T.Vector3;
    offset: number;
  }[];
};
function label(p: Product) {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = p.color;
  ctx.fillRect(0, 0, c.width, c.height);
  const cola = p.category === "Cola";
  ctx.fillStyle = "#ffffff";
  ctx.globalAlpha = 0.1;
  for (let i = 0; i < 8; i++) {
    ctx.beginPath();
    ctx.arc(300 + i * 220, 600 - i * 50, 230, 0, Math.PI * 2);
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  const title = p.name.includes("Fanta")
    ? "ORANGE"
    : p.name.includes("Sprite")
      ? "CITRUS"
      : p.name.includes("Fuze")
        ? "PEACH TEA"
        : p.name.includes("Powerade")
          ? "HYDRATE"
          : "COLA";
  ctx.textAlign = "center";
  for (const x of [500, 1524]) {
    ctx.font = "600 30px Arial";
    ctx.fillText("DIGITAL INTELLIGENCE", x, 165);
    ctx.font = "bold 122px Arial";
    ctx.fillText(title, x, 470);
    ctx.font = "500 37px Arial";
    ctx.fillText(
      p.name.includes("Sans")
        ? "ZERO SUGAR"
        : cola
          ? "ORIGINAL TASTE"
          : "CONCEPT COLLECTION",
      x,
      540,
    );
    ctx.fillRect(x - 125, 595, 250, 3);
    ctx.font = "400 28px Arial";
    ctx.fillText("PORTFOLIO · CONCEPT", x, 700);
    ctx.font = "400 27px Arial";
    ctx.fillText((p.pack.includes("50") ? "500" : "330") + " ml", x, 795);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.offset.x = 0.16;
  return tex;
}
function microtexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d")!;
  for (let y = 0; y < 128; y++) {
    const v = 190 + Math.round(Math.sin(y * 31.72) * 12);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, 128, 1);
  }
  const t = new T.CanvasTexture(c);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.repeat.set(6, 2);
  return t;
}
function groupPart(
  root: T.Group,
  name: string,
  object: T.Object3D,
  offset: number,
) {
  const g = new T.Group();
  g.add(object);
  root.add(g);
  return { name, object: g, base: g.position.clone(), offset };
}
function canBodyGeometry(points: T.Vector2[]) {
  const geo = new T.LatheGeometry(points, 96);
  const pos = geo.getAttribute("position"),
    uv = geo.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setY(i, (pos.getY(i) - 0.015) / 1.19);
  uv.needsUpdate = true;
  return geo;
}
export function canModel(p: Product): ProductModel {
  const root = new T.Group(),
    parts: ProductModel["parts"] = [];
  const metal = new T.MeshStandardMaterial({
    color: 0xc7cbcd,
    metalness: 0.92,
    roughness: 0.29,
    roughnessMap: microtexture(),
  });
  const paint = new T.MeshPhysicalMaterial({
    color: 0xffffff,
    map: label(p),
    metalness: 0.48,
    roughness: 0.3,
    clearcoat: 0.45,
    clearcoatRoughness: 0.32,
  });
  const points = [
    [0.22, 0.015],
    [0.27, 0.025],
    [0.285, 0.04],
    [0.291, 0.07],
    [0.316, 0.12],
    [0.33, 0.21],
    [0.331, 1.02],
    [0.327, 1.09],
    [0.312, 1.15],
    [0.291, 1.18],
    [0.289, 1.205],
  ].map(([x, y]) => new T.Vector2(x, y));
  const body = new T.Mesh(canBodyGeometry(points), paint);
  body.castShadow = true;
  body.receiveShadow = true;
  parts.push(groupPart(root, "Corps imprimé", body, 0));
  const lid = new T.Group();
  cylinder(lid, 0.285, 0.285, 0.012, 0, 1.211, 0, metal, 96);
  const inset = new T.Mesh(new T.TorusGeometry(0.241, 0.008, 8, 96), metal);
  inset.rotation.x = Math.PI / 2;
  inset.position.y = 1.22;
  lid.add(inset);
  const opening = new T.Mesh(
    new T.CapsuleGeometry(0.062, 0.075, 4, 16),
    material(0x3f4241, 0.38, 0.45),
  );
  opening.scale.set(1, 0.04, 1);
  opening.rotation.y = 0.1;
  opening.position.set(0, 1.224, 0.09);
  lid.add(opening);
  parts.push(groupPart(root, "Couvercle", lid, 0.55));
  const topRim = new T.Mesh(new T.TorusGeometry(0.291, 0.014, 12, 96), metal);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 1.211;
  parts.push(groupPart(root, "Sertissage supérieur", topRim, 0.38));
  const tab = new T.Group();
  const shape = new T.Shape();
  shape.absellipse(0, 0, 0.061, 0.125, 0, Math.PI * 2, false, 0);
  const hole = new T.Path();
  hole.absellipse(0, -0.025, 0.029, 0.054, 0, Math.PI * 2, true, 0);
  shape.holes.push(hole);
  const tabMesh = new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.013,
      bevelEnabled: true,
      bevelSize: 0.004,
      bevelThickness: 0.002,
      bevelSegments: 2,
      curveSegments: 32,
    }),
    metal,
  );
  tabMesh.rotation.x = -Math.PI / 2;
  tabMesh.position.set(0, 1.229, -0.022);
  tab.add(tabMesh);
  cylinder(tab, 0.018, 0.018, 0.018, 0, 1.241, -0.083, metal, 16);
  parts.push(groupPart(root, "Languette", tab, 0.88));
  const bottom = new T.Group();
  const baseProfile = [
    [0, 0.045],
    [0.09, 0.041],
    [0.21, 0.019],
    [0.27, 0.016],
    [0.277, 0.025],
  ].map(([x, y]) => new T.Vector2(x, y));
  bottom.add(new T.Mesh(new T.LatheGeometry(baseProfile, 96), metal));
  const ring = new T.Mesh(new T.TorusGeometry(0.272, 0.013, 10, 96), metal);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.023;
  bottom.add(ring);
  parts.push(groupPart(root, "Fond concave", bottom, -0.38));
  // Sparse, deterministic condensation spheres with physically small radius.
  const drops = new T.Group();
  const dg = new T.SphereGeometry(0.008, 6, 5),
    dm = new T.MeshPhysicalMaterial({
      color: 0xf8fdff,
      metalness: 0.04,
      roughness: 0.12,
      transparent: true,
      opacity: 0.48,
      clearcoat: 1,
    });
  const inst = new T.InstancedMesh(dg, dm, 54);
  const matrix = new T.Matrix4();
  for (let i = 0; i < 54; i++) {
    const angle = i * 2.399963,
      y = 0.21 + ((i * 47) % 80) / 100;
    const r = 0.333;
    matrix.makeTranslation(Math.sin(angle) * r, y, Math.cos(angle) * r);
    inst.setMatrixAt(i, matrix);
  }
  drops.add(inst);
  root.add(drops);
  return { root, parts };
}
export function bottleModel(p: Product): ProductModel {
  const root = new T.Group();
  const profile = [
    [0, 0],
    [0.23, 0.02],
    [0.28, 0.08],
    [0.29, 0.15],
    [0.29, 0.85],
    [0.26, 1.05],
    [0.17, 1.2],
    [0.105, 1.28],
    [0.105, 1.43],
  ].map(([x, y]) => new T.Vector2(x, y));
  const body = new T.Mesh(
    new T.LatheGeometry(profile, 64),
    new T.MeshPhysicalMaterial({
      color: 0xd0d6cb,
      transparent: true,
      opacity: 0.6,
      roughness: 0.18,
      metalness: 0.02,
      clearcoat: 1,
    }),
  );
  body.castShadow = true;
  root.add(body);
  cylinder(
    root,
    0.26,
    0.26,
    0.7,
    0,
    0.45,
    0,
    new T.MeshStandardMaterial({
      color: p.color,
      roughness: 0.3,
      map: label(p),
    }),
    64,
  );
  cylinder(root, 0.12, 0.12, 0.1, 0, 1.45, 0, material(0xc82938, 0.5), 32);
  return { root, parts: [] };
}
export function packagingModel(
  p: Product,
  level: string,
  palletCount: number,
): ProductModel {
  if (level === "single")
    return packaging(p).container === "pet" ? bottleModel(p) : canModel(p);
  const root = new T.Group(),
    spec = packaging(p),
    metrics = packageMetrics(spec, level, palletCount);
  const scale = 3;
  if (level === "pack" || level === "case") {
    const columns = level === "pack" ? 3 : spec.container === "pet" ? 4 : 6,
      rows = level === "pack" ? 2 : spec.container === "pet" ? 3 : 4;
    const bodyGeo =
      spec.container === "pet"
        ? new T.LatheGeometry(
            [
              [0.025, 0.01],
              [0.032, 0.025],
              [0.032, 0.15],
              [0.025, 0.18],
              [0.011, 0.2],
              [0.011, 0.225],
            ].map(([x, y]) => new T.Vector2(x, y)),
            24,
          )
        : new T.CylinderGeometry(0.031, 0.032, 0.111, 24);
    const paint = new T.MeshStandardMaterial({
      map: label(p),
      metalness: 0.5,
      roughness: 0.32,
    });
    const count = columns * rows;
    const bodies = new T.InstancedMesh(bodyGeo, paint, count),
      tops = new T.InstancedMesh(
        new T.CylinderGeometry(0.0285, 0.0285, 0.003, 24),
        mats.metal,
        count,
      );
    const mat = new T.Matrix4();
    let i = 0;
    for (let z = 0; z < rows; z++)
      for (let x = 0; x < columns; x++) {
        const cx = (x - (columns - 1) / 2) * 0.066,
          cz = (z - (rows - 1) / 2) * 0.066;
        mat.makeTranslation(cx, spec.container === "pet" ? 0.012 : 0.07, cz);
        bodies.setMatrixAt(i, mat);
        mat.makeTranslation(cx, spec.container === "pet" ? 0.24 : 0.128, cz);
        tops.setMatrixAt(i, mat);
        i++;
      }
    bodies.castShadow = true;
    tops.castShadow = true;
    root.add(bodies, tops);
    box(
      root,
      columns * 0.066 + 0.01,
      0.012,
      rows * 0.066 + 0.01,
      0,
      0.005,
      0,
      mats.wood,
    );
    if (level === "case") {
      box(root, 0.406, 0.055, 0.009, 0, 0.029, -0.136, mats.wood);
      box(root, 0.009, 0.055, 0.27, -0.204, 0.029, 0, mats.wood);
      box(root, 0.009, 0.055, 0.27, 0.204, 0.029, 0, mats.wood);
      box(root, 0.406, 0.025, 0.009, 0, 0.014, 0.136, mats.wood);
    }
    root.scale.setScalar(8);
    return { root, parts: [] };
  }
  const pallets = level === "trailer" ? metrics.pallets : 1;
  const body = new T.InstancedMesh(
    new T.BoxGeometry(0.4, spec.caseDimensions[2], 0.27),
    material(0xd4b993, 0.88),
    pallets * 48,
  );
  const bands = new T.InstancedMesh(
    new T.BoxGeometry(0.4, 0.018, 0.272),
    material(p.color, 0.68),
    pallets * 48,
  );
  const boards = new T.InstancedMesh(
    new T.BoxGeometry(0.8, 0.035, 1.2),
    mats.wood,
    pallets * 3,
  );
  let k = 0,
    b = 0;
  const matrix = new T.Matrix4();
  for (let n = 0; n < pallets; n++) {
    const px = level === "trailer" ? (n % 3) * 0.8 - 0.8 : 0,
      pz = level === "trailer" ? Math.floor(n / 3) * 1.2 - 6.0 : 0;
    // Pallets rotate 90° for a 3 × 11 trailer floor arrangement.
    for (let i = 0; i < 48; i++) {
      const pos = metrics.casePositions[i];
      const cx = pos.z - 0.135,
        cz = pos.x - 0.4;
      matrix.makeRotationY(Math.PI / 2);
      matrix.setPosition(
        px + cx,
        0.15 + spec.caseDimensions[2] / 2 + pos.y,
        pz + cz,
      );
      body.setMatrixAt(k, matrix);
      matrix.makeRotationY(Math.PI / 2);
      matrix.setPosition(px + cx, 0.2 + pos.y, pz + cz);
      bands.setMatrixAt(k, matrix);
      k++;
    }
    for (const y of [0.025, 0.075, 0.125]) {
      matrix.makeTranslation(px, y, pz);
      boards.setMatrixAt(b++, matrix);
    }
  }
  body.castShadow = true;
  body.receiveShadow = true;
  boards.castShadow = true;
  root.add(body, bands, boards);
  if (level === "trailer") {
    box(root, 2.45, 0.12, 13.6, 0, -0.06, 0, mats.metal);
    box(root, 2.5, 0.22, 13.7, 0, -0.22, 0, mats.dark);
    box(root, 0.08, 2.7, 13.6, -1.265, 1.35, 0, material(0xe8e4de, 0.75));
    box(root, 2.45, 2.7, 0.08, 0, 1.35, -6.83, mats.ivory);
    for (let i = 0; i < 12; i++)
      box(root, 0.09, 0.15, 0.04, 1.25, 0.13, -6 + i * 1.1, mats.red);
    root.scale.setScalar(0.48);
  } else root.scale.setScalar(scale);
  return { root, parts: [] };
}

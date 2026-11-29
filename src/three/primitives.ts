import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const palette = {
  ivory: 0xe9e1d6,
  white: 0xf4efe7,
  stone: 0xddd5c8,
  red: 0xc82635,
  dark: 0x39413f,
  window: 0x87918b,
  metal: 0xaab0ad,
  ground: 0xf5f0e9,
};
const boxes = new Map<string, T.BoxGeometry>();
export function material(
  color: T.ColorRepresentation,
  roughness = 0.65,
  metalness = 0,
) {
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}
export const mats = {
  ivory: material(palette.ivory),
  white: material(palette.white),
  stone: material(palette.stone),
  red: material(palette.red, 0.4),
  dark: material(palette.dark),
  glass: material(palette.window, 0.24, 0.25),
  metal: material(palette.metal, 0.3, 0.7),
  rubber: material(0x383b39, 0.92),
  road: material(0xd4ccc0, 0.9),
  wood: material(0xbca789, 0.85),
};
export function box(
  parent: T.Object3D,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: T.Material = mats.ivory,
) {
  const key = [w, h, d].join("|");
  let geometry = boxes.get(key);
  if (!geometry) {
    geometry = new T.BoxGeometry(w, h, d);
    boxes.set(key, geometry);
  }
  const m = new T.Mesh(geometry, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function roundedShape(w: number, d: number, r: number) {
  const s = new T.Shape();
  s.moveTo(-w / 2 + r, -d / 2);
  s.lineTo(w / 2 - r, -d / 2);
  s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r);
  s.lineTo(w / 2, d / 2 - r);
  s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2);
  s.lineTo(-w / 2 + r, d / 2);
  s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r);
  s.lineTo(-w / 2, -d / 2 + r);
  s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2);
  return s;
}
export function slab(
  parent: T.Object3D,
  w: number,
  d: number,
  height: number,
  y: number,
  color = palette.ivory,
  r = 0.5,
) {
  const g = new T.ExtrudeGeometry(roundedShape(w, d, r), {
    depth: height,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.055,
    curveSegments: 12,
  });
  g.rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, material(color, 0.8));
  m.position.y = y;
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function cylinder(
  parent: T.Object3D,
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: T.Material = mats.ivory,
  segments = 24,
) {
  const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, segments), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function tree(parent: T.Object3D, x: number, z: number, scale = 1) {
  const g = new T.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  cylinder(g, 0.035, 0.05, 0.5, 0, 0.25, 0, mats.wood, 8);
  const crown = new T.Mesh(
    new T.SphereGeometry(0.23, 12, 12),
    material(0x858b7a, 0.95),
  );
  crown.scale.set(0.9, 1.25, 0.9);
  crown.position.y = 0.65;
  crown.castShadow = true;
  g.add(crown);
  parent.add(g);
}
export type TruckModel = { root: T.Group; wheels: T.Object3D[] };
export function truck(
  kind: "semi" | "rigid" | "van" = "semi",
  recycling = false,
): TruckModel {
  const g = new T.Group();
  const wheels: T.Object3D[] = [];
  const length = kind === "semi" ? 1.08 : kind === "rigid" ? 0.78 : 0.55;
  const cabin = kind === "van" ? 0.34 : 0.28;
  const paint = recycling ? material(0x647f6e, 0.48) : mats.white;
  box(g, 0.33, 0.1, length, 0, 0.16, 0, mats.dark);
  box(g, 0.34, 0.32, cabin, 0, 0.35, length / 2 - 0.12, paint);
  box(g, 0.315, 0.125, 0.012, 0, 0.43, length / 2 + 0.025, mats.glass);
  box(g, 0.012, 0.11, 0.15, -0.176, 0.43, length / 2 - 0.12, mats.glass);
  box(g, 0.012, 0.11, 0.15, 0.176, 0.43, length / 2 - 0.12, mats.glass);
  box(g, 0.36, 0.035, 0.045, 0, 0.21, length / 2 + 0.04, mats.metal);
  box(g, 0.055, 0.04, 0.02, -0.11, 0.28, length / 2 + 0.049, mats.white);
  box(g, 0.055, 0.04, 0.02, 0.11, 0.28, length / 2 + 0.049, mats.white);
  for (const side of [-1, 1]) {
    box(
      g,
      0.055,
      0.025,
      0.025,
      side * 0.203,
      0.44,
      length / 2 + 0.01,
      mats.dark,
    );
    box(g, 0.015, 0.045, 0.015, side * 0.186, 0.42, length / 2, mats.metal);
  }
  box(g, 0.34, 0.38, length - cabin - 0.055, 0, 0.4, -cabin / 2 - 0.015, paint);
  box(
    g,
    0.345,
    0.038,
    length - cabin - 0.05,
    0,
    0.31,
    -cabin / 2 - 0.015,
    recycling ? mats.stone : mats.red,
  );
  const back = -length / 2 + 0.02;
  box(g, 0.01, 0.32, 0.015, 0, 0.4, back, mats.metal);
  box(g, 0.29, 0.012, 0.015, 0, 0.58, back, mats.metal);
  for (let i = 0; i < 8; i++)
    box(g, 0.002, 0.29, 0.012, -0.155 + i * 0.044, 0.4, back, mats.stone);
  for (const z of [
    length / 2 - 0.14,
    -length / 2 + 0.15,
    ...(kind === "semi" ? [-length / 2 + 0.31] : []),
  ])
    for (const side of [-1, 1]) {
      const wheel = new T.Group();
      wheel.position.set(side * 0.183, 0.14, z);
      const tire = new T.Mesh(
        new T.CylinderGeometry(0.085, 0.085, 0.055, 16),
        mats.rubber,
      );
      tire.rotation.z = Math.PI / 2;
      wheel.add(tire);
      const hub = new T.Mesh(
        new T.CylinderGeometry(0.04, 0.04, 0.058, 12),
        mats.metal,
      );
      hub.rotation.z = Math.PI / 2;
      wheel.add(hub);
      g.add(wheel);
      wheels.push(wheel);
    }
  return { root: g, wheels };
}
export function building(kind: string, variant = 0) {
  const g = new T.Group();
  slab(g, 2.9, 2.65, 0.08, 0, palette.stone, 0.5);
  box(g, 2.5, 0.02, 0.8, 0, 0.12, 0.77, mats.road);
  if (kind === "headquarters") {
    box(g, 1.55, 1.75, 1.05, 0, 0.98, -0.15, mats.white);
    box(g, 1.72, 0.1, 1.22, 0, 1.88, -0.15, mats.stone);
    box(g, 1.4, 0.07, 0.9, 0, 1.96, -0.15, mats.ivory);
    for (let floor = 0; floor < 4; floor++)
      for (let col = 0; col < 5; col++) {
        box(
          g,
          0.17,
          0.22,
          0.02,
          -0.59 + col * 0.3,
          0.43 + floor * 0.35,
          0.386,
          mats.glass,
        );
        box(
          g,
          0.02,
          0.22,
          0.16,
          0.786,
          0.43 + floor * 0.35,
          -0.5 + col * 0.19,
          mats.glass,
        );
      }
    box(g, 0.5, 0.43, 0.12, 0, 0.33, 0.44, mats.glass);
    const awning = box(g, 0.85, 0.06, 0.35, 0, 0.66, 0.6, mats.red);
    awning.rotation.x = 0.1;
    for (const x of [-0.7, 0.7]) tree(g, x, 0.95, 0.8);
  } else if (kind === "recycling") {
    box(g, 1.55, 0.65, 1.1, -0.25, 0.48, -0.3, mats.white);
    box(g, 1.7, 0.07, 1.23, -0.25, 0.83, -0.3, material(0x8b9e8e));
    for (let i = 0; i < 3; i++) {
      cylinder(g, 0.2, 0.2, 0.75, 0.85, 0.48, -0.7 + i * 0.48, mats.metal);
      cylinder(g, 0.2, 0, 0.18, 0.85, 0.9, -0.7 + i * 0.48, mats.stone);
    }
    box(g, 1.35, 0.08, 0.32, 0.15, 0.18, 0.52, mats.dark);
    for (let i = 0; i < 5; i++)
      box(g, 0.16, 0.15, 0.2, -0.42 + i * 0.24, 0.27, 0.52, material(0x9aaa9c));
    for (let i = 0; i < 3; i++)
      box(g, 0.22, 0.24, 0.02, -0.75 + i * 0.43, 0.53, 0.261, mats.glass);
  } else if (kind === "distribution") {
    box(g, 1.38, 0.58, 0.92, 0, 0.4, -0.27, mats.ivory);
    box(g, 1.55, 0.08, 1.05, 0, 0.73, -0.27, mats.white);
    for (let i = 0; i < 2; i++) {
      box(g, 0.37, 0.39, 0.03, -0.34 + i * 0.68, 0.31, 0.201, mats.dark);
      box(g, 0.43, 0.05, 0.25, -0.34 + i * 0.68, 0.16, 0.37, mats.stone);
    }
    box(g, 1.2, 0.04, 0.26, 0, 0.63, 0.31, mats.red);
  } else {
    const width =
      variant === 0 ? 1.95 : variant === 1 ? 1.72 : variant === 2 ? 1.55 : 1.85;
    const height = variant === 0 ? 0.9 : variant === 1 ? 1.05 : 0.78;
    box(g, width, height, 1.35, -0.08, height / 2 + 0.15, -0.36, mats.white);
    box(g, width + 0.13, 0.07, 1.48, -0.08, height + 0.19, -0.36, mats.ivory);
    box(g, width - 0.08, 0.04, 0.06, -0.08, height + 0.26, -1.03, mats.stone);
    const office = box(
      g,
      0.64,
      0.5,
      0.55,
      -width / 2 - 0.1,
      0.4,
      0.45,
      mats.ivory,
    );
    office.rotation.y = 0;
    for (let i = 0; i < 3; i++) {
      const x = -0.43 + i * 0.48;
      box(g, 0.34, 0.46, 0.03, x, 0.4, 0.327, mats.dark);
      box(g, 0.4, 0.06, 0.24, x, 0.2, 0.45, mats.stone);
      for (let line = 0; line < 5; line++)
        box(g, 0.31, 0.012, 0.01, x, 0.24 + line * 0.08, 0.35, mats.metal);
      box(g, 0.035, 0.14, 0.035, x - 0.19, 0.2, 0.51, mats.red);
      box(g, 0.035, 0.14, 0.035, x + 0.19, 0.2, 0.51, mats.red);
    }
    const awning = box(g, 1.65, 0.06, 0.36, 0.03, 0.82, 0.5, mats.red);
    awning.rotation.x = 0.12;
    for (let i = 0; i < 5; i++)
      box(
        g,
        0.22,
        0.13,
        0.02,
        -0.75 + i * 0.31,
        height - 0.1,
        0.328,
        mats.glass,
      );
    for (let i = 0; i < 2 + (variant % 2); i++) {
      box(g, 0.38, 0.13, 0.4, -0.55 + i * 0.65, height + 0.3, -0.5, mats.metal);
      for (let j = 0; j < 5; j++)
        box(
          g,
          0.3,
          0.012,
          0.025,
          -0.55 + i * 0.65,
          height + 0.38,
          -0.66 + j * 0.065,
          mats.dark,
        );
    }
    if (variant === 0 || variant === 3)
      for (let i = 0; i < 2; i++)
        cylinder(
          g,
          0.16,
          0.16,
          0.88,
          width / 2 + 0.14,
          0.59,
          -0.65 + i * 0.43,
          mats.ivory,
        );
    if (variant === 2) {
      const roof = box(
        g,
        0.75,
        0.08,
        0.7,
        -0.2,
        height + 0.3,
        -0.3,
        mats.stone,
      );
      roof.rotation.z = 0.1;
    }
  }
  for (let i = 0; i < 4; i++) {
    box(g, 0.025, 0.012, 0.38, -0.7 + i * 0.42, 0.145, 0.92, mats.white);
  }
  tree(g, -1.13, -0.96, 0.85);
  tree(g, 1.1, 1.0, 0.7);
  box(g, 0.4, 0.3, 0.035, -0.97, 0.32, 0.56, mats.white);
  box(g, 0.3, 0.055, 0.04, -0.97, 0.37, 0.585, mats.red);
  const parked = truck(
    kind === "headquarters" ? "van" : "rigid",
    kind === "recycling",
  ).root;
  parked.scale.setScalar(0.65);
  parked.rotation.y = -Math.PI / 2;
  parked.position.set(0.45, 0.15, 0.91);
  g.add(parked);
  return batchStaticModel(g);
}
function batchStaticModel(root: T.Group) {
  root.updateMatrixWorld(true);
  const groups = new Map<
    string,
    { material: T.Material; geometries: T.BufferGeometry[] }
  >();
  root.traverse((o) => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material)) return;
    const m = o.material as T.MeshStandardMaterial;
    const key = m.color?.getHexString() + "|" + m.roughness + "|" + m.metalness;
    const batch = groups.get(key) || { material: m, geometries: [] };
    const g = o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    batch.geometries.push(g);
    groups.set(key, batch);
  });
  root.clear();
  for (const b of groups.values()) {
    const g = mergeGeometries(b.geometries, false);
    b.geometries.forEach((g) => g.dispose());
    if (!g) continue;
    const mesh = new T.Mesh(g, b.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
export class Studio {
  scene = new T.Scene();
  camera: T.OrthographicCamera;
  renderer: T.WebGLRenderer;
  controls: OrbitControls;
  env: T.WebGLRenderTarget;
  resize: ResizeObserver;
  quality: string;
  target = new T.Vector3();
  eye = new T.Vector3();
  zoomTarget = 1;
  transition = false;
  onManual?: () => void;
  constructor(
    public host: HTMLElement,
    quality = "balanced",
    frustum = 38,
  ) {
    this.quality = quality;
    this.renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        quality === "high" ? 2 : quality === "eco" ? 1 : 1.5,
      ),
    );
    this.renderer.setClearColor(palette.ground);
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.75;
    this.renderer.shadowMap.enabled = quality !== "eco";
    this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    host.append(this.renderer.domElement);
    this.renderer.domElement.setAttribute(
      "aria-label",
      "Scène 3D interactive. Faire glisser pour tourner, utiliser la molette pour zoomer.",
    );
    this.camera = new T.OrthographicCamera(
      -frustum,
      frustum,
      frustum,
      -frustum,
      0.1,
      240,
    );
    this.camera.position.set(34, 39, 44);
    this.eye.copy(this.camera.position);
    this.camera.lookAt(0, 0, 0);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2.12;
    this.controls.minZoom = 0.7;
    this.controls.maxZoom = 7;
    this.controls.addEventListener("start", () => {
      this.transition = false;
      this.onManual?.();
    });
    const pmrem = new T.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.env = pmrem.fromScene(room, 0.05);
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.38;
    room.dispose();
    pmrem.dispose();
    this.scene.add(new T.HemisphereLight(0xffffff, 0xb3a48d, 0.85));
    const key = new T.DirectionalLight(0xfff5e8, 2.6);
    key.position.set(-15, 30, 12);
    key.castShadow = true;
    key.shadow.mapSize.set(
      quality === "high" ? 2048 : 1024,
      quality === "high" ? 2048 : 1024,
    );
    key.shadow.camera.left = -23;
    key.shadow.camera.right = 23;
    key.shadow.camera.top = 25;
    key.shadow.camera.bottom = -25;
    key.shadow.normalBias = 0.04;
    key.shadow.bias = -0.00015;
    key.shadow.radius = 5;
    this.scene.add(key);
    const fill = new T.DirectionalLight(0xe9efff, 0.65);
    fill.position.set(12, 15, -20);
    this.scene.add(fill);
    const floor = new T.Mesh(
      new T.PlaneGeometry(400, 400),
      material(palette.ground, 0.9),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.45;
    floor.receiveShadow = true;
    this.scene.add(floor);
    this.resize = new ResizeObserver(() => {
      const w = host.clientWidth,
        h = host.clientHeight;
      if (!w || !h) return;
      this.renderer.setSize(w, h);
      const half = frustum / 2;
      this.camera.left = (-half * w) / h;
      this.camera.right = (half * w) / h;
      this.camera.top = half;
      this.camera.bottom = -half;
      this.camera.updateProjectionMatrix();
    });
    this.resize.observe(host);
  }
  frame(target: T.Vector3, zoom = 1) {
    this.target.copy(target);
    this.eye.copy(target).add(new T.Vector3(34, 39, 44));
    this.zoomTarget = zoom;
    this.transition = true;
  }
  render(dt: number, reduced = false) {
    if (this.transition) {
      const a = reduced ? 1 : 1 - Math.exp(-dt * 4);
      this.controls.target.lerp(this.target, a);
      this.camera.position.lerp(this.eye, a);
      this.camera.zoom = T.MathUtils.lerp(this.camera.zoom, this.zoomTarget, a);
      this.camera.updateProjectionMatrix();
      if (
        this.camera.position.distanceTo(this.eye) < 0.002 &&
        Math.abs(this.camera.zoom - this.zoomTarget) < 0.002
      )
        this.transition = false;
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
  dispose() {
    this.resize.disconnect();
    this.controls.dispose();
    this.env.dispose();
    const geometries = new Set<T.BufferGeometry>(),
      materials = new Set<T.Material>(),
      textures = new Set<T.Texture>();
    this.scene.traverse((o) => {
      if (o instanceof T.Mesh) {
        geometries.add(o.geometry);
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          materials.add(m);
          for (const value of Object.values(m))
            if (value instanceof T.Texture) textures.add(value);
        }
      }
    });
    for (const g of geometries)
      if (![...boxes.values()].some((b) => b === g)) g.dispose();
    for (const m of materials)
      if (!Object.values(mats).includes(m as T.MeshStandardMaterial))
        m.dispose();
    textures.forEach((t) => t.dispose());
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
}

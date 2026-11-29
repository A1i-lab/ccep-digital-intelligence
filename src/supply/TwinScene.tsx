import { useEffect, useRef, useState } from "react";
import * as T from "three";
import {
  Studio,
  building,
  cylinder,
  material,
  mats,
  palette,
  slab,
  tree,
  truck,
  type TruckModel,
} from "../three/primitives";
import type { SupplyEngine } from "./engine";
import type { Facility, Geography, SupplyData } from "./types";
export type CameraMode =
  "national" | "regional" | "industrial" | "follow" | "cinematic";
type Props = {
  data: SupplyData;
  geo: Geography;
  engine: SupplyEngine;
  playing: boolean;
  compressIdle: boolean;
  speed: number;
  selected: string | null;
  missionId: string | null;
  mode: CameraMode;
  quality: string;
  onSelect: (id: string) => void;
  onMission: (id: string) => void;
  onTick: () => void;
  onManual: () => void;
  onError: () => void;
  onPerformance: (stats: {
    fps: number;
    calls: number;
    triangles: number;
    renderer: string;
  }) => void;
};
const modelPosition = (f: Facility) =>
  new T.Vector3(
    f.position[0] + (f.id === "issy" ? -2.8 : f.id === "grigny" ? 0.8 : 0),
    0.69,
    f.position[1] + (f.id === "issy" ? -1.4 : f.id === "grigny" ? 0.65 : 0),
  );
function shapeGeometry(points: [number, number][], depth: number) {
  const s = new T.Shape();
  points.forEach(([x, z], i) => {
    if (i === 0) s.moveTo(x, -z);
    else s.lineTo(x, -z);
  });
  s.closePath();
  const g = new T.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelSegments: 1,
    steps: 1,
    bevelSize: 0.025,
    bevelThickness: 0.02,
  });
  g.rotateX(-Math.PI / 2);
  return g;
}
export default function TwinScene(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  live.current = props;
  const api = useRef<{ frame: () => void } | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  useEffect(() => {
    if (!host.current) return;
    let studio: Studio | undefined;
    let raf = 0;
    let visible = true;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = 0,
      lastUi = 0,
      lastStats = performance.now(),
      frames = 0;
    const labels = new Map<string, HTMLButtonElement>();
    const vehicles = new Map<string, TruckModel>();
    const curves = new Map<string, T.CatmullRomCurve3>();
    const meshes: T.Object3D[] = [];
    const routes: T.Mesh[] = [];
    const facilityModels = new Map<string, T.Group>();
    let currentMode = "";

    let cinematicAt = 0,
      cinematicIndex = 0;
    let activeHover: string | null = null;
    try {
      studio = new Studio(host.current, props.quality, 38);
      const sc = studio;
      sc.onManual = () => live.current.onManual();
      slab(sc.scene, 32, 34, 0.65, -0.3, palette.ivory, 2.3);
      slab(sc.scene, 32.05, 34.05, 0.035, -0.15, palette.red, 2.3);
      const country = new T.Mesh(
        shapeGeometry(props.geo.outline, 0.2),
        material(0xd7cdbf, 0.9),
      );
      country.position.y = 0.4;
      country.receiveShadow = true;
      country.castShadow = true;
      sc.scene.add(country);
      props.geo.regions.forEach((r, i) => {
        r.rings.forEach((points) => {
          const mesh = new T.Mesh(
            shapeGeometry(points, 0.08),
            material([0xf0e9df, 0xece5da, 0xeee7dd][i % 3], 0.86),
          );
          mesh.position.y = 0.62;
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.region = r.name;
          sc.scene.add(mesh);
        });
      });
      props.data.facilities.forEach((f, i) => {
        const model = building(f.kind, i % 4);
        model.position.copy(modelPosition(f));
        model.scale.setScalar(
          f.kind === "distribution"
            ? 0.7
            : f.kind === "headquarters"
              ? 1.0
              : 1.45,
        );
        model.traverse((o) => {
          o.userData.facility = f.id;
          meshes.push(o);
        });
        sc.scene.add(model);
        facilityModels.set(f.id, model);
        cylinder(
          sc.scene,
          0.075,
          0.075,
          0.025,
          f.position[0],
          0.746,
          f.position[1],
          mats.red,
          16,
        );
        if (f.id === "issy" || f.id === "grigny") {
          const line = new T.Line(
            new T.BufferGeometry().setFromPoints([
              new T.Vector3(f.position[0], 0.76, f.position[1]),
              new T.Vector3(model.position.x, 0.76, model.position.z),
            ]),
            new T.LineBasicMaterial({ color: 0xb3a89b }),
          );
          sc.scene.add(line);
        }
        if (f.public && f.kind !== "headquarters") {
          const pin = new T.Group();
          const ring = new T.Mesh(
            new T.TorusGeometry(0.17, 0.055, 10, 24),
            mats.red,
          );
          ring.position.y = 0.25;
          const bottom = new T.Mesh(
            new T.ConeGeometry(0.09, 0.25, 12),
            mats.red,
          );
          bottom.rotation.z = Math.PI;
          bottom.position.y = 0.03;
          pin.add(ring, bottom);
          pin.position
            .copy(model.position)
            .add(new T.Vector3(0, f.kind === "production" ? 1.6 : 1.2, -0.25));
          sc.scene.add(pin);
        }
        const button = document.createElement("button");
        button.className = "facility-label " + f.kind;
        button.dataset.facility = f.id;
        button.setAttribute("aria-label", "Sélectionner " + f.name);
        button.textContent = f.name.replace(" · démo", "");
        button.addEventListener("click", () => live.current.onSelect(f.id));
        button.style.position = "absolute";
        layer.current!.append(button);
        labels.set(f.id, button);
      });
      // Sparse miniature landscape detail; each tree remains a separate object.
      [
        [-7, 4],
        [-8, 1],
        [1, 8],
        [7, 4],
        [-1, -8],
        [3, 11],
        [-5, -6],
        [8, -3],
        [-3, 7],
      ].forEach(([x, z]) => {
        const pt = new T.Vector3(x, 0.72, z);
        const g = new T.Group();
        g.position.copy(pt);
        tree(g, 0, 0, 0.9);
        sc.scene.add(g);
      });
      for (const route of props.data.routes) {
        let pts = route.points.map(([x, z]) => new T.Vector3(x, 0.8, z));
        const origin = props.data.facilities.find(
            (f) => f.id === route.origin,
          )!,
          dest = props.data.facilities.find((f) => f.id === route.destination)!;
        const a = modelPosition(origin).add(
          new T.Vector3(
            0.2,
            0.06,
            1.4 *
              (origin.kind === "distribution"
                ? 0.7
                : origin.kind === "headquarters"
                  ? 1
                  : 1.45),
          ),
        );
        const b = modelPosition(dest).add(
          new T.Vector3(
            0.2,
            0.06,
            1.4 *
              (dest.kind === "distribution"
                ? 0.7
                : dest.kind === "headquarters"
                  ? 1
                  : 1.45),
          ),
        );
        // Curves stop at forecourts outside the buildings. Road geometries never pass through the models.
        pts = [a, ...pts.slice(1, -1), b];
        const curve = new T.CatmullRomCurve3(pts, false, "centripetal", 0.1);
        curves.set(route.id, curve);
        const line = new T.Mesh(
          new T.TubeGeometry(
            curve,
            100,
            route.kind === "recycling" ? 0.025 : 0.035,
            6,
            false,
          ),
          material(
            route.kind === "recycling"
              ? 0x788b76
              : route.kind === "return"
                ? 0xb7a697
                : palette.red,
            0.75,
          ),
        );
        line.userData.route = route.id;
        line.receiveShadow = true;
        sc.scene.add(line);
        routes.push(line);
      }
      function updateStyles() {
        const planRoutes = new Set(
          live.current.engine.result.optimized.flows.map((f) => f.route),
        );
        const selected = live.current.selected;
        const scenario = props.data.scenarios.find(
          (s) => s.id === live.current.engine.result.scenario,
        )!;
        routes.forEach((mesh) => {
          const route = props.data.routes.find(
            (r) => r.id === mesh.userData.route,
          )!;
          const needed = planRoutes.has(route.id) || route.kind === "recycling";
          mesh.visible = needed;
          const associated =
            !selected ||
            route.origin === selected ||
            route.destination === selected;
          const mat = mesh.material as T.MeshStandardMaterial;
          mat.transparent = true;
          mat.opacity = associated
            ? route.kind === "recycling"
              ? 0.65
              : 0.88
            : 0.12;
          mat.color.setHex(
            route.kind === "recycling"
              ? 0x6c8a74
              : scenario.delay > 0 &&
                  ["paris", "lille"].includes(route.destination)
                ? 0xb77d38
                : palette.red,
          );
        });
        facilityModels.forEach((m, id) => {
          const unavailable =
            scenario.disabled === id && scenario.capacity === 0;
          m.traverse((o) => {
            if (o instanceof T.Mesh) {
              if (unavailable) o.visible = !(o.material === mats.red);
              else o.visible = true;
            }
          });
          m.position.y = 0.69 + (id === activeHover ? 0.04 : 0);
        });
        labels.forEach((el, id) => {
          el.classList.toggle("selected", id === selected);
          el.classList.toggle(
            "unavailable",
            scenario.disabled === id && scenario.capacity === 0,
          );
        });
      }
      let signature = "";
      const ray = new T.Raycaster(),
        pointer = new T.Vector2();
      let downX = 0,
        downY = 0;
      function pick(e: PointerEvent, clicked = false) {
        const rect = sc.renderer.domElement.getBoundingClientRect();
        pointer.set(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          (-(e.clientY - rect.top) / rect.height) * 2 + 1,
        );
        ray.setFromCamera(pointer, sc.camera);
        const hits = ray.intersectObjects(
          [
            ...facilityModels.values(),
            ...Array.from(vehicles.values()).map((v) => v.root),
          ],
          true,
        );
        const hit = hits.find(
          (h) => h.object.userData.facility || h.object.userData.mission,
        );
        const id = hit?.object.userData.facility as string | undefined;
        const mid = hit?.object.userData.mission as string | undefined;
        activeHover = id || null;
        sc.renderer.domElement.style.cursor = hit ? "pointer" : "grab";
        if (clicked) {
          if (mid) live.current.onMission(mid);
          else if (id) live.current.onSelect(id);
        } else
          setHint(
            id
              ? props.data.facilities.find((f) => f.id === id)!.name
              : mid || null,
          );
      }
      const move = (e: PointerEvent) => pick(e);
      const down = (e: PointerEvent) => {
        downX = e.clientX;
        downY = e.clientY;
      };
      const up = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) < 5) pick(e, true);
      };
      sc.renderer.domElement.addEventListener("pointermove", move);
      sc.renderer.domElement.addEventListener("pointerdown", down);
      sc.renderer.domElement.addEventListener("pointerup", up);
      const visibility = () => {
        visible = !document.hidden;
        last = 0;
      };
      document.addEventListener("visibilitychange", visibility);
      const intersection = new IntersectionObserver((es) => {
        visible = es[0].isIntersecting && !document.hidden;
        last = 0;
      });
      intersection.observe(host.current!);
      api.current = {
        frame: () => {
          sc.frame(new T.Vector3(0, 0, 0), 1);
        },
      };
      const proj = new T.Vector3();
      const occupied: { x: number; y: number; w: number }[] = [];
      function animate(now: number) {
        raf = requestAnimationFrame(animate);
        if (!visible) return;
        const dt = last ? Math.min((now - last) / 1000, 1) : 0;
        last = now;
        const p = live.current;
        if (p.playing) {
          p.engine.advance(dt * p.speed * 0.6);
          if (p.compressIdle) p.engine.skipIdle();
        }
        const sig =
          p.engine.result.scenario + "|" + p.selected + "|" + activeHover;
        if (sig !== signature) {
          signature = sig;
          updateStyles();
        }
        for (const m of p.engine.missions) {
          const active = ["outbound", "unloading", "return"].includes(m.phase);
          let v = vehicles.get(m.id);
          if (!v && active) {
            v = truck(
              m.load < 5 ? "van" : m.load < 12 ? "rigid" : "semi",
              m.kind === "recycling",
            );
            v.root.scale.setScalar(0.9);
            v.root.traverse((o) => {
              o.userData.mission = m.id;
            });
            sc.scene.add(v.root);
            vehicles.set(m.id, v);
          }
          if (!v) continue;
          v.root.visible = active;
          if (!active) continue;
          const curve = curves.get(m.route)!;
          const progress =
            m.phase === "return" ? 1 - m.returnProgress : m.progress;
          const point = curve.getPointAt(Math.max(0, Math.min(1, progress)));
          v.root.position.copy(point);
          v.root.position.y = 0.86;
          const tangent = curve.getTangentAt(progress);
          v.root.rotation.y =
            Math.atan2(tangent.x, tangent.z) +
            (m.phase === "return" ? Math.PI : 0);
          v.wheels.forEach((w) => {
            w.rotation.x =
              -(
                curve.getLength() *
                (m.phase === "return" ? 1 + m.returnProgress : m.progress)
              ) / 0.0765;
          });
        }
        const focusedMission = p.engine.missions.find(
          (m) => m.id === p.missionId,
        );
        const focused = props.data.facilities.find((f) => f.id === p.selected);
        const modekey = p.mode + "|" + p.selected + "|" + p.missionId;
        if (modekey !== currentMode) {
          currentMode = modekey;
          if (p.mode === "national") sc.frame(new T.Vector3(), 1);
          else if (focused && p.mode !== "follow")
            sc.frame(modelPosition(focused), p.mode === "industrial" ? 4.2 : 2);
          else if (p.mode === "cinematic") {
            cinematicAt = now;
            cinematicIndex = 0;
            sc.frame(modelPosition(props.data.facilities[0]), 2.5);
          }
        }
        if (p.mode === "follow" && focusedMission) {
          const v = vehicles.get(focusedMission.id);
          if (v?.root.visible) {
            sc.target.copy(v.root.position);
            sc.eye.copy(v.root.position).add(new T.Vector3(13, 14, 17));
            sc.zoomTarget = 1.9;
            sc.transition = true;
          }
        }
        if (p.mode === "cinematic" && !reduced && now - cinematicAt > 6500) {
          cinematicAt = now;
          cinematicIndex = (cinematicIndex + 1) % 6;
          sc.frame(modelPosition(props.data.facilities[cinematicIndex]), 2.3);
        }
        sc.render(dt, reduced);
        occupied.length = 0;
        const width = host.current!.clientWidth,
          height = host.current!.clientHeight;
        for (const f of [...props.data.facilities].sort(
          (a, b) => Number(b.public) - Number(a.public),
        )) {
          const button = labels.get(f.id)!;
          proj
            .copy(modelPosition(f))
            .add(
              new T.Vector3(
                0,
                f.kind === "headquarters"
                  ? 2.5
                  : f.kind === "production"
                    ? 2.6
                    : 1.1,
                0,
              ),
            )
            .project(sc.camera);
          let x = ((proj.x + 1) * width) / 2,
            y = ((-proj.y + 1) * height) / 2;
          const w = button.offsetWidth || 100;
          if (x < 30 || x > width - 20 || y < 15 || y > height - 30) {
            button.hidden = true;
            continue;
          }
          button.hidden = false;
          x = Math.max(w / 2 + 8, Math.min(width - w / 2 - 8, x));
          for (let loop = 0; loop < 5; loop++) {
            if (
              occupied.some(
                (o) =>
                  Math.abs(o.x - x) < (o.w + w) / 2 + 4 &&
                  Math.abs(o.y - y) < 23,
              )
            )
              y -= 25;
            else break;
          }
          occupied.push({ x, y, w });
          button.style.transform = `translate(${x - w / 2}px,${y}px)`;
        }
        if (now - lastUi > 350) {
          lastUi = now;
          p.onTick();
        }
        frames++;
        if (now - lastStats > 2500) {
          const measuredFps = Math.round(frames / ((now - lastStats) / 1000));
          if (measuredFps < 24 && p.quality === "balanced") {
            const ratio = sc.renderer.getPixelRatio();
            if (ratio > 0.7) {
              sc.renderer.setPixelRatio(Math.max(0.65, ratio * 0.75));
              sc.renderer.setSize(width, height);
            }
            if (measuredFps < 15) sc.renderer.shadowMap.enabled = false;
          }
          p.onPerformance({
            fps: measuredFps,
            calls: sc.renderer.info.render.calls,
            triangles: sc.renderer.info.render.triangles,
            renderer: "WebGL / Three.js",
          });
          frames = 0;
          lastStats = now;
        }
      }
      raf = requestAnimationFrame(animate);
      return () => {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", visibility);
        intersection.disconnect();
        sc.renderer.domElement.removeEventListener("pointermove", move);
        sc.renderer.domElement.removeEventListener("pointerdown", down);
        sc.renderer.domElement.removeEventListener("pointerup", up);
        labels.forEach((b) => b.remove());
        sc.dispose();
      };
    } catch (e) {
      cancelAnimationFrame(raf);
      studio?.dispose();
      props.onError();
      console.error(
        "WebGL unavailable:",
        e instanceof Error ? e.message : "unknown",
      );
    }
  }, [props.data, props.geo, props.engine, props.quality]);
  return (
    <div className="twin-canvas-wrap">
      <div ref={host} className="twin-canvas" data-testid="twin-canvas" />
      <div ref={layer} className="twin-labels" />
      {hint && <div className="scene-hover">{hint}</div>}
      <div className="scene-instructions">
        Glisser pour orbiter · Molette pour zoomer · Sélectionner un site ou un
        véhicule
      </div>
    </div>
  );
}

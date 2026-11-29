import { useEffect, useRef, useState } from "react";
import * as T from "three";
import type { Product } from "../domain";
import { Studio, palette, slab } from "../three/primitives";
import { packagingModel } from "./models";
export default function ProductScene({
  product,
  level,
  pallets,
  exploded,
  rotating,
  preset,
  onManual,
}: {
  product: Product;
  level: string;
  pallets: number;
  exploded: boolean;
  rotating: boolean;
  preset: string;
  onManual: () => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    state = useRef({ exploded, rotating, preset, onManual });
  state.current = { exploded, rotating, preset, onManual };
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    let studio: Studio | undefined,
      raf = 0,
      visible = true,
      last = 0,
      explode = 0,
      manualAt = -10000,
      dragging = false;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let lastPreset = "";
    try {
      setFailed(false);
      const frustum =
        level === "trailer"
          ? 8.8
          : level === "pallet"
            ? 5.5
            : level === "case"
              ? 2.6
              : level === "pack"
                ? 2.0
                : 2.3;
      studio = new Studio(host.current, "balanced", frustum);
      const s = studio;
      const model = packagingModel(product, level, pallets);
      s.scene.add(model.root);
      s.camera.position.set(2.4, 1.8, 4.1);
      s.controls.target.set(
        0,
        level === "trailer"
          ? 0.5
          : level === "pallet"
            ? 1.5
            : state.current.exploded
              ? 1.1
              : 0.6,
        0,
      );
      s.camera.lookAt(s.controls.target);
      s.camera.zoom = 1;
      s.camera.updateProjectionMatrix();
      s.controls.minZoom = 0.6;
      s.controls.maxZoom = 5;
      slab(
        s.scene,
        level === "trailer" ? 14 : level === "pallet" ? 5 : 2.9,
        level === "trailer" ? 10 : level === "pallet" ? 4.6 : 2.9,
        0.08,
        -0.12,
        palette.ivory,
        0.3,
      );
      s.controls.addEventListener("start", () => {
        dragging = true;
      });
      s.controls.addEventListener("end", () => {
        dragging = false;
        manualAt = performance.now();
      });
      s.onManual = () => {
        manualAt = performance.now();
        state.current.onManual();
      };
      const shadow = new T.DirectionalLight(0xffffff, 0.8);
      shadow.position.set(-2, 3, 2);
      s.scene.add(shadow);
      const rim = new T.DirectionalLight(0xeef5ff, 1.3);
      rim.position.set(2, 2, -3);
      s.scene.add(rim);
      const visibility = () => {
        visible = !document.hidden;
        last = 0;
      };
      document.addEventListener("visibilitychange", visibility);
      const observer = new IntersectionObserver((es) => {
        visible = es[0].isIntersecting && !document.hidden;
        last = 0;
      });
      observer.observe(host.current);
      const animate = (now: number) => {
        raf = requestAnimationFrame(animate);
        if (!visible) return;
        const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
        last = now;
        const p = state.current;
        if (p.rotating && !dragging && now - manualAt > 6500)
          model.root.rotation.y += dt * (level === "single" ? 0.16 : 0.06);
        const target = p.exploded && level === "single" ? 1 : 0;
        explode = T.MathUtils.lerp(
          explode,
          target,
          reduced ? 1 : 1 - Math.exp(-dt * 5),
        );
        for (const part of model.parts) {
          part.object.position.copy(part.base);
          part.object.position.y += part.offset * explode;
        }
        model.root.position.y = explode * 0.5;
        if (p.preset + "|" + p.exploded !== lastPreset) {
          lastPreset = p.preset + "|" + p.exploded;
          s.target.set(
            0,
            level === "trailer"
              ? 0.5
              : level === "pallet"
                ? 1.5
                : p.exploded
                  ? 1.1
                  : 0.6,
            0,
          );
          if (p.preset === "top") s.eye.set(0.25, 3.8, 0.65);
          else if (p.preset === "bottom") s.eye.set(1.8, -1.6, 3);
          else if (p.preset === "side") s.eye.set(3, 0.8, 0.1);
          else s.eye.set(2.4, 1.8, 4.1);
          s.eye.multiplyScalar(
            level === "trailer" ? 3 : level === "pallet" ? 2 : 1,
          );
          s.zoomTarget = p.exploded
            ? 0.65
            : p.preset === "top" && level === "single"
              ? 1.5
              : 1;
          s.transition = true;
        }
        s.render(dt, reduced);
      };
      raf = requestAnimationFrame(animate);
      return () => {
        cancelAnimationFrame(raf);
        document.removeEventListener("visibilitychange", visibility);
        observer.disconnect();
        s.dispose();
      };
    } catch {
      studio?.dispose();
      setFailed(true);
    }
  }, [product.id, product.color, level, pallets]);
  return (
    <div className="product-scene" ref={host} data-testid="product-scene">
      {failed && (
        <div className="product-no-webgl">
          <div
            className="can"
            style={{ "--product-color": product.color } as React.CSSProperties}
          >
            <div className="can-top" />
            <div className="can-label">
              <strong>CONCEPT</strong>
            </div>
            <div className="can-bottom" />
          </div>
          <p>
            WebGL indisponible. Le référentiel et le calculateur de
            conditionnement restent accessibles.
          </p>
        </div>
      )}
    </div>
  );
}

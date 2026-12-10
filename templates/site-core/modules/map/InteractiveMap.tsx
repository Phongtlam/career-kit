"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { MapPlace } from "../../lib/site-config-types";
import type { MountedMap } from "./maplibre-view";

type MapState = "idle" | "loading" | "loaded" | "unavailable";
const LOAD_MARGIN = "200px";

/**
 * Loads the keyless MapLibre map only when it is about to scroll into view. `children` (the static SVG map) stays as the
 * fallback until the map has loaded and whenever it cannot (no IntersectionObserver, no WebGL, style unreachable).
 */
async function loadMap(container: HTMLElement, places: MapPlace[], style: string): Promise<MountedMap> {
  // Replaced with a literal at build time: when no style is configured the import below is dead code and no chunk is emitted.
  if (process.env.NEXT_PUBLIC_CK_MAPLIBRE === "1") {
    const { mountMap } = await import("./maplibre-view");
    return mountMap(container, places, style);
  }
  throw new Error("interactive map is not enabled in this build");
}

export function InteractiveMap({ places, style, children }: { places: MapPlace[]; style: string; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const live = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<MapState>("idle");

  useEffect(() => {
    const target = frame.current;
    const container = live.current;
    if (!target || !container || typeof IntersectionObserver === "undefined") return;
    let mounted: MountedMap | undefined;
    let cancelled = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setState("loading");
        loadMap(container, places, style).then(
          (map) => {
            if (cancelled) map.remove();
            else {
              mounted = map;
              setState("loaded");
            }
          },
          () => !cancelled && setState("unavailable"),
        );
      },
      { rootMargin: LOAD_MARGIN },
    );
    observer.observe(target);
    return () => {
      cancelled = true;
      observer.disconnect();
      mounted?.remove();
    };
  }, [places, style]);

  return (
    <div ref={frame} className="ck-map-frame" data-map-state={state}>
      <div className="ck-map-static">{children}</div>
      <div ref={live} className="ck-map-live" />
    </div>
  );
}

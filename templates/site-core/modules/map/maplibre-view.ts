// The only file that imports maplibre-gl. It is reached through a dynamic import() that exists only in builds where the map
// module has a style URL (see InteractiveMap.tsx), so sites without it ship no MapLibre code.
import { Map as MapLibreMap, Marker } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type { MapPlace } from "../../lib/site-config-types";
import { mapBounds } from "./project";

const MARKER_COLOR = "#7a1f2b";

export interface MountedMap {
  remove(): void;
}

/** Resolves when the style has loaded; rejects when MapLibre cannot start (no WebGL) or the style fails to load. */
export function mountMap(container: HTMLElement, places: MapPlace[], style: string): Promise<MountedMap> {
  const view = mapBounds(places);
  const map = new MapLibreMap({ container, style, center: view.center, zoom: view.zoom, attributionControl: { compact: true } });
  for (const place of places) {
    const marker = new Marker({ color: MARKER_COLOR }).setLngLat([place.lng, place.lat]).addTo(map);
    marker.getElement().setAttribute("aria-hidden", "true");
    marker.getElement().removeAttribute("aria-label");
  }
  return new Promise((resolve, reject) => {
    map.once("load", () => resolve(map));
    map.once("error", (event) => {
      map.remove();
      reject(new Error(event.error?.message ?? "map failed to load"));
    });
  });
}

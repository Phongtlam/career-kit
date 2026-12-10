import type { MapPlace } from "../../lib/site-config-types";
import { WORLD_VIEWBOX } from "./world-path";

export interface Point {
  x: number;
  y: number;
}

/** Equirectangular projection into the world-path viewBox, clamped to it. */
export function project({ lat, lng }: Pick<MapPlace, "lat" | "lng">): Point {
  const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value));
  return { x: clamp(lng + 180, WORLD_VIEWBOX.width), y: clamp(WORLD_VIEWBOX.topLat - lat, WORLD_VIEWBOX.height) };
}

const WORLD_CENTER: [number, number] = [0, 20];
const WORLD_ZOOM = 1;
const SINGLE_PLACE_ZOOM = 3;
const SPREAD_ZOOM_FLOOR = 1;
const DEGREES_PER_ZOOM_STEP = 360;

export interface MapView {
  /** [lng, lat] as MapLibre expects. */
  center: [number, number];
  zoom: number;
}

/** A starting view for the interactive map: centred on the places, zoomed out as far as their spread needs. */
export function mapBounds(places: Pick<MapPlace, "lat" | "lng">[]): MapView {
  if (places.length === 0) return { center: WORLD_CENTER, zoom: WORLD_ZOOM };
  const lats = places.map((p) => p.lat);
  const lngs = places.map((p) => p.lng);
  const center: [number, number] = [(Math.min(...lngs) + Math.max(...lngs)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2];
  const spread = Math.max(Math.max(...lngs) - Math.min(...lngs), (Math.max(...lats) - Math.min(...lats)) * 2);
  if (spread === 0) return { center, zoom: SINGLE_PLACE_ZOOM };
  return { center, zoom: Math.max(SPREAD_ZOOM_FLOOR, Math.log2(DEGREES_PER_ZOOM_STEP / spread)) };
}

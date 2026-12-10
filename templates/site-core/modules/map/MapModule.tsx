import type { SiteConfig } from "../../lib/site-config-types";
import { mapSettings } from "../options";
import { InteractiveMap } from "./InteractiveMap";
import { WorldMap } from "./WorldMap";
import "./map.css";

const formatCoordinate = (value: number, positive: string, negative: string) => `${Math.abs(value).toFixed(2)}°${value >= 0 ? positive : negative}`;

/**
 * Places I have worked or lived: an accessible list plus a static SVG world map. With `moduleOptions.map.style` set, a
 * MapLibre map replaces the SVG once the section scrolls into view; without it nothing third-party is ever requested.
 */
export function MapModule({ config }: { config: Pick<SiteConfig, "moduleOptions"> }) {
  const { places, style } = mapSettings(config);
  if (places.length === 0) return null;
  const staticMap = <WorldMap places={places} />;
  return (
    <div className="ck-module ck-map">
      <figure className="ck-map-figure">{style ? <InteractiveMap places={places} style={style}>{staticMap}</InteractiveMap> : staticMap}</figure>
      <ul className="ck-map-list" aria-label="Places">
        {places.map((place) => (
          <li key={`${place.name}-${place.lat}-${place.lng}`} className="ck-map-place">
            <span className="ck-map-name">{place.name}</span>
            <span className="ck-map-coords">
              {formatCoordinate(place.lat, "N", "S")} {formatCoordinate(place.lng, "E", "W")}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

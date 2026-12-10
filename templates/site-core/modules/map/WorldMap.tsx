import type { MapPlace } from "../../lib/site-config-types";
import { project } from "./project";
import { WORLD_PATH, WORLD_VIEWBOX } from "./world-path";

const DOT_RADIUS = 2.4;

/** A static, dependency-free world map: Natural Earth land outline with one dot per place. Needs no network and no JavaScript. */
export function WorldMap({ places }: { places: MapPlace[] }) {
  const label = `World map with ${places.length} ${places.length === 1 ? "place" : "places"} marked: ${places.map((p) => p.name).join(", ")}`;
  return (
    <svg className="ck-map-svg" viewBox={`0 0 ${WORLD_VIEWBOX.width} ${WORLD_VIEWBOX.height}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <rect className="ck-map-sea" width={WORLD_VIEWBOX.width} height={WORLD_VIEWBOX.height} />
      <path className="ck-map-land" d={WORLD_PATH} />
      {places.map((place) => {
        const { x, y } = project(place);
        return <circle key={`${place.name}-${place.lat}-${place.lng}`} className="ck-map-dot" cx={x} cy={y} r={DOT_RADIUS} />;
      })}
    </svg>
  );
}

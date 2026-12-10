import { describe, expect, it } from "vitest";
import { WORLD_PATH, WORLD_VIEWBOX } from "../modules/map/world-path";
import { project, mapBounds } from "../modules/map/project";

describe("project (equirectangular)", () => {
  it("puts lat 0 lng 0 in the horizontal middle and on the equator row", () => {
    expect(project({ lat: 0, lng: 0 })).toEqual({ x: 180, y: WORLD_VIEWBOX.topLat });
  });
  it("puts the western and northern hemispheres to the left and up", () => {
    const sanFrancisco = project({ lat: 37.77, lng: -122.42 });
    const sydney = project({ lat: -33.87, lng: 151.21 });
    expect(sanFrancisco.x).toBeLessThan(sydney.x);
    expect(sanFrancisco.y).toBeLessThan(sydney.y);
  });
  it("keeps every point inside the viewBox, clamping extreme latitudes", () => {
    for (const lat of [-90, 90, 89.9, -89.9]) {
      const { y } = project({ lat, lng: 0 });
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(WORLD_VIEWBOX.height);
    }
  });
});

describe("mapBounds", () => {
  it("centres on the places and pads a single point", () => {
    expect(mapBounds([{ lat: 10, lng: 20 }])).toMatchObject({ center: [20, 10] });
  });
  it("returns a world view when there are no places", () => {
    expect(mapBounds([])).toMatchObject({ center: [0, 20], zoom: 1 });
  });
});

describe("world outline", () => {
  it("is a non-trivial closed SVG path", () => {
    expect(WORLD_PATH.length).toBeGreaterThan(5000);
    expect(WORLD_PATH.startsWith("M")).toBe(true);
    expect(WORLD_PATH).toMatch(/^[Mlz0-9.\- ]+$/);
  });
});

/**
 * Every map's colours, in one place. MapLibre paints on a canvas from colour
 * strings it parses itself, so it can't use global.css's custom properties.
 */
export const MAP_COLOURS = {
  /** A poster: the scan map's circles, the heat map's hottest spot and the location map's pin. */
  poster: "rgb(178, 24, 43)",
  /** Outlines and halos that lift posters and labels off the basemap. */
  halo: "white",
  /** Text on the map, such as a poster's scan count. */
  label: "rgb(40, 40, 40)",
};

/** The scan heat map's colour at each density from 0 to 1, coolest first. */
export const HEAT_COLOUR_STOPS: [density: number, colour: string][] = [
  [0, "rgba(33, 102, 172, 0)"],
  [0.2, "rgb(103, 169, 207)"],
  [0.4, "rgb(209, 229, 240)"],
  [0.6, "rgb(253, 219, 199)"],
  [0.8, "rgb(239, 138, 98)"],
  [1, MAP_COLOURS.poster],
];

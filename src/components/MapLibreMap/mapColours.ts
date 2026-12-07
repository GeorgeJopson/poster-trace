/**
 * Every map's colours, in one place. MapLibre paints on a canvas from colour
 * strings it parses itself, so it can't use global.css's custom properties.
 */
export const MAP_COLOURS = {
  poster: "rgb(178, 24, 43)",
  halo: "white",
  label: "rgb(40, 40, 40)",
};

export const HEAT_COLOUR_STOPS: [density: number, colour: string][] = [
  [0, "rgba(33, 102, 172, 0)"],
  [0.2, "rgb(103, 169, 207)"],
  [0.4, "rgb(209, 229, 240)"],
  [0.6, "rgb(253, 219, 199)"],
  [0.8, "rgb(239, 138, 98)"],
  [1, MAP_COLOURS.poster],
];

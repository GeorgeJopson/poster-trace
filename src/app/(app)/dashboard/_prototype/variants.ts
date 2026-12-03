// PROTOTYPE
import type { ButtonStyle } from "./PanelButtons";

export const DASHBOARD_VARIANTS: {
  key: string;
  name: string;
  buttons?: ButtonStyle;
  stretch?: boolean;
}[] = [
  { key: "A", name: "Current grid" },
  { key: "E2", name: "Approved E2", buttons: "current" },
  {
    key: "E2T",
    name: "E2, panel full height",
    buttons: "current",
    stretch: true,
  },
  { key: "S1", name: "Buttons: app Button + arrow link", buttons: "brand" },
  { key: "S2", name: "Buttons: dashed cards", buttons: "dashed" },
  { key: "S3", name: "Buttons: paper posters", buttons: "poster" },
  { key: "S4", name: "Buttons: dark stamp", buttons: "stamp" },
];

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
  {
    key: "S2T",
    name: "Full height + dashed buttons",
    buttons: "dashed",
    stretch: true,
  },
];

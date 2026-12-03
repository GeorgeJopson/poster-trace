// PROTOTYPE
import type { ButtonStyle } from "./PanelButtons";
import type { PanelHeadings } from "./RegisterPanel";
import type { StepsLabel } from "./VariantE";

export const DASHBOARD_VARIANTS: {
  key: string;
  name: string;
  buttons?: ButtonStyle;
  stretch?: boolean;
  label?: StepsLabel;
  headings?: PanelHeadings;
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
  {
    key: "L1",
    name: "S2T + small caps label",
    buttons: "dashed",
    stretch: true,
    label: "kicker",
  },
  {
    key: "L2",
    name: "S2T + label on a rule",
    buttons: "dashed",
    stretch: true,
    label: "rule",
  },
  {
    key: "L3",
    name: "S2T + yellow sticker label",
    buttons: "dashed",
    stretch: true,
    label: "sticker",
  },
  {
    key: "L4",
    name: "S2T + label beside the steps",
    buttons: "dashed",
    stretch: true,
    label: "side",
  },
  {
    key: "H1",
    name: "L3 + yellow sticker headings",
    buttons: "dashed",
    stretch: true,
    label: "sticker",
    headings: "yellow",
  },
  {
    key: "H2",
    name: "L3 + green sticker headings",
    buttons: "dashed",
    stretch: true,
    label: "sticker",
    headings: "green",
  },
  {
    key: "H3",
    name: "L3 + sticker hanging off the panel",
    buttons: "dashed",
    stretch: true,
    label: "sticker",
    headings: "tab",
  },
  {
    key: "H4",
    name: "L3 + main heading sticker only",
    buttons: "dashed",
    stretch: true,
    label: "sticker",
    headings: "mixed",
  },
];

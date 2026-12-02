/**
 * The colour tokens as data, for the /design-system page (swatches and live
 * contrast ratios) and for charts that need hex values. tokens.css is the
 * source of truth; tokens.test.ts fails if this file drifts from it.
 */

export type Swatch = readonly [token: string, hex: string];

export const ramps = {
  primary: [
    ["primary-50", "#ebf6fe"],
    ["primary-100", "#d6edfd"],
    ["primary-150", "#c2e5fc"],
    ["primary-200", "#addcfb"],
    ["primary-300", "#85caf9"],
    ["primary-400", "#5cb9f7"],
    ["primary-500", "#33a7f5"],
    ["primary-600", "#2986c4"],
    ["primary-700", "#1f6493"],
    ["primary-800", "#144362"],
    ["primary-850", "#0f324a"],
  ],
  gray: [
    ["gray-50", "#f5f5f5"],
    ["gray-100", "#ebebeb"],
    ["gray-150", "#e1e1e1"],
    ["gray-200", "#d7d7d7"],
    ["gray-300", "#c2c2c2"],
    ["gray-400", "#aeaeae"],
    ["gray-500", "#9a9a9a"],
    ["gray-600", "#7c7c7c"],
    ["gray-700", "#5f5f5f"],
    ["gray-800", "#414141"],
    ["gray-850", "#323232"],
  ],
  ink: [
    ["ink-50", "#f9fafb"],
    ["ink-100", "#f2f4f7"],
    ["ink-200", "#eaecf0"],
    ["ink-300", "#d0d5dd"],
    ["ink-400", "#98a2b3"],
    ["ink-500", "#667085"],
    ["ink-600", "#475467"],
    ["ink-700", "#344054"],
    ["ink-800", "#182230"],
    ["ink-900", "#101828"],
  ],
} as const satisfies Record<string, readonly Swatch[]>;

export const accents = [
  ["red", "#ff383c"],
  ["green", "#34c759"],
  ["orange", "#ff9538"],
] as const satisfies readonly Swatch[];

/** [name, background token + hex, text token + hex] */
export const statusPairs = [
  { name: "Success", bg: ["success-bg", "#eef5f0"], text: ["success-text", "#589e67"] },
  { name: "Warning", bg: ["warning-bg", "#fff4eb"], text: ["warning-text", "#b25300"] },
  { name: "Error", bg: ["error-bg", "#f7eded"], text: ["error-text", "#af4b4b"] },
  { name: "Info", bg: ["info-bg", "#ebf6fe"], text: ["info-text", "#1f6493"] },
  { name: "Neutral", bg: ["neutral-bg", "#f2f4f7"], text: ["neutral-text", "#344054"] },
] as const satisfies readonly { name: string; bg: Swatch; text: Swatch }[];

export const walletColors = [
  "green",
  "orange",
  "purple",
  "blue",
  "red",
  "yellow",
  "teal",
  "pink",
] as const;
export type WalletColor = (typeof walletColors)[number];

export const walletAccents: Record<WalletColor, { base: string; bg: string; fg: string }> = {
  green: { base: "#34c759", bg: "#e3f7e8", fg: "#289944" },
  orange: { base: "#ff9538", bg: "#fff0e3", fg: "#d96500" },
  purple: { base: "#af52de", bg: "#f4e7fa", fg: "#9e2ed7" },
  blue: { base: "#0088ff", bg: "#dbeeff", fg: "#0072d6" },
  red: { base: "#ff383c", bg: "#ffe3e4", fg: "#e6000a" },
  yellow: { base: "#ffcc00", bg: "#fff8db", fg: "#a88700" },
  teal: { base: "#00c3d0", bg: "#dbf7f8", fg: "#00939d" },
  pink: { base: "#ff2d55", bg: "#ffe2e7", fg: "#e6002c" },
};

/** Key pairings shown on the style guide with their measured ratio. */
export const contrastPairs = [
  {
    label: "Primary button label (white on Primary 500, Figma; below AA)",
    fg: "#ffffff",
    bg: "#33a7f5",
  },
  { label: "Primary button hover (white on 600)", fg: "#ffffff", bg: "#2986c4" },
  { label: "Link (Primary 500 on white, Figma; below AA)", fg: "#33a7f5", bg: "#ffffff" },
  { label: "Outline button label (Primary 700 on white)", fg: "#1f6493", bg: "#ffffff" },
  { label: "Destructive label (white on error-text)", fg: "#ffffff", bg: "#af4b4b" },
  { label: "Body text on page surface", fg: "#171918", bg: "#f7f7f7" },
  { label: "Muted text (ink-600) on white", fg: "#475467", bg: "#ffffff" },
  { label: "Placeholder / helper (ink-500) on white", fg: "#667085", bg: "#ffffff" },
  { label: "Focus ring (Primary 700) on page surface", fg: "#1f6493", bg: "#f7f7f7" },
] as const;

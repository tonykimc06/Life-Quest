export const lightColors = {
  background: "#F7F8FA",
  surface: "#FFFFFF",
  surfaceMuted: "#EEF1F4",
  text: "#18202B",
  textMuted: "#6C7480",
  border: "#DCE1E7",
  accent: "#2F6FED",
  green: "#2F9E6E",
  greenBg: "#E7F6EF",
  orange: "#D98324",
  orangeBg: "#FFF0DE",
  red: "#D55252",
  redBg: "#FDEAEA",
  shadow: "#14213D",
  overlay: "rgba(24,32,43,0.25)",
  accentBg: "#EAF0FF",
  white: "#FFFFFF"
};

export const darkColors: AppColors = {
  background: "#0D1117",
  surface: "#151B23",
  surfaceMuted: "#222A35",
  text: "#F2F5F8",
  textMuted: "#A9B2BE",
  border: "#313B49",
  accent: "#74A3FF",
  green: "#64D69B",
  greenBg: "#173B2B",
  orange: "#FFB45E",
  orangeBg: "#402A12",
  red: "#FF8383",
  redBg: "#432020",
  shadow: "#000000",
  overlay: "rgba(0,0,0,0.55)",
  accentBg: "#1B2B4A",
  white: "#FFFFFF"
};

export type AppColors = typeof lightColors;

export const colors = lightColors;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 18
};

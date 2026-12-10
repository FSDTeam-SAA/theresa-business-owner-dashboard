import { Libre_Caslon_Text } from "next/font/google";

/** Figma "Heading 6": Libre Caslon Text SemiBold Italic (700 is the nearest cut). */
export const caslon = Libre_Caslon_Text({
  subsets: ["latin"],
  weight: "700",
  style: "italic",
  display: "swap",
  preload: false,
});

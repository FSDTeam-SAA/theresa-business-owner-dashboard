import { Libre_Caslon_Text } from "next/font/google";

/**
 * Figma "Heading 6": Libre Caslon Text SemiBold Italic. Google Fonts only
 * ships this family's italic at 400, so the heading's font-weight supplies
 * the semibold look.
 */
export const caslon = Libre_Caslon_Text({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
  preload: false,
});

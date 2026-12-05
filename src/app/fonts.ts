import localFont from "next/font/local";

// Archivos de @fontsource-variable copiados a src/fonts (licencia OFL). Ver DECISIONS.md #3.
export const bricolage = localFont({
  src: "../fonts/bricolage-grotesque-latin-wght-normal.woff2",
  variable: "--font-bricolage",
  weight: "200 800",
  display: "swap",
  preload: true,
});

export const inter = localFont({
  src: "../fonts/inter-latin-wght-normal.woff2",
  variable: "--font-inter",
  weight: "100 900",
  display: "swap",
  preload: true,
});

export const fontVariables = `${bricolage.variable} ${inter.variable}`;

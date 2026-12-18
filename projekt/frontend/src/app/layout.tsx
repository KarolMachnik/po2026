import type { Metadata, Viewport } from "next";
import { Barlow, Bricolage_Grotesque } from "next/font/google";
import "./globals.css";

const barlow = Barlow({
  variable: "--font-barlow",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700"],
});

const display = Bricolage_Grotesque({
  variable: "--font-display-face",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "DisKrak",
  description: "DisKrak",
};

export const viewport: Viewport = {
  themeColor: "#141d31",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pl" className={`dark ${barlow.variable} ${display.variable}`} data-theme="diskrak">
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}

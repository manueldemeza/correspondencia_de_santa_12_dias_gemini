import type { Metadata } from "next";
import { Dancing_Script, Lora, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const lora = Lora({
  subsets: ["latin"],
  variable: "--font-lora",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const dancingScript = Dancing_Script({
  subsets: ["latin"],
  variable: "--font-dancing",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(
    "https://correspondencia-santa-525985812738.us-central1.run.app"
  ),
  title: "La Correspondencia de Santa | Polo Norte",
  description:
    "Envía tu carta navideña directamente al Polo Norte y recibe una postal mágica firmada por Santa Claus.",
  openGraph: {
    title: "La Correspondencia de Santa | Polo Norte",
    description:
      "Escribe tu carta navideña al Polo Norte y abre tu postal personalizada firmada por Santa Claus.",
    type: "website",
    locale: "es_MX",
    siteName: "La Correspondencia de Santa",
  },
  twitter: {
    card: "summary_large_image",
    title: "La Correspondencia de Santa | Polo Norte",
    description:
      "Envía tu carta al Polo Norte y recibe una postal mágica firmada por Santa Claus.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`${lora.variable} ${plusJakartaSans.variable} ${dancingScript.variable}`}
    >
      <body className="min-h-screen font-sans antialiased selection:bg-red-800 selection:text-amber-50">
        {children}
      </body>
    </html>
  );
}

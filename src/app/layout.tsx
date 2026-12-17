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
  title: "La Correspondencia de Santa | Polo Norte",
  description:
    "Envía tu carta navideña directamente al Polo Norte y recibe una postal cálida firmada por Santa Claus.",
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

import type { Metadata, Viewport } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";
import { AppInstalavel } from "@/components/AppInstalavel";
import { ConsentimentoCookies } from "@/components/ConsentimentoCookies";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Umami", template: "%s · Umami" },
  description: "CRM e área do cliente da Umami Estúdio Criativo",
  applicationName: "Umami",
  formatDetection: { telephone: false },
  appleWebApp: { capable: true, title: "Umami", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#1e1d1b",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${nunito.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        {children}
        <AppInstalavel />
        <ConsentimentoCookies />
      </body>
    </html>
  );
}

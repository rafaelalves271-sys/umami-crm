import type { MetadataRoute } from "next";

// Permite "Adicionar à tela inicial" no celular: abre como app, sem a barra do navegador.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Umami Estúdio Criativo",
    short_name: "Umami",
    description: "CRM e área do cliente da Umami Estúdio Criativo",
    start_url: "/",
    scope: "/",
    display: "standalone",
    categories: ["business", "productivity"],
    background_color: "#f3ede2",
    theme_color: "#1e1d1b",
    lang: "pt-BR",
    icons: [
      { src: "/icone-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icone-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icone-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

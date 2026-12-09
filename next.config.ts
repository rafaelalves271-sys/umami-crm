import type { NextConfig } from "next";

// O CRM é 100% autenticado e dinâmico (cada tela depende do usuário logado),
// então mantemos o modelo de renderização por requisição, sem Cache Components.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;

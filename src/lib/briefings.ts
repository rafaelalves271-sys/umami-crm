/**
 * Perguntas dos briefings que o cliente preenche na área do cliente.
 * Para mudar uma pergunta, edite aqui: o formulário do cliente e a ficha do restaurante
 * leem desta lista. As respostas ficam guardadas pelo `id` de cada pergunta, então
 * evite trocar o `id` de uma pergunta que já tem respostas.
 */

export type TipoBriefing = "foto_video" | "redes_sociais";

export type Pergunta = {
  id: string;
  rotulo: string;
  tipo: "texto" | "texto_longo" | "data" | "opcao" | "multipla";
  opcoes?: string[];
  ajuda?: string;
  placeholder?: string;
  obrigatoria?: boolean;
};

export type Secao = { titulo: string; descricao?: string; perguntas: Pergunta[] };

export type DefinicaoBriefing = {
  tipo: TipoBriefing;
  slug: string;
  nome: string;
  resumo: string;
  secoes: Secao[];
};

export type Respostas = Record<string, string | string[]>;

export type Briefing = {
  id: string;
  cliente_id: string | null;
  lead_id: string | null;
  tipo: TipoBriefing;
  respostas: Respostas;
  enviado_por: string | null;
  created_at: string;
};

const FOTO_VIDEO: DefinicaoBriefing = {
  tipo: "foto_video",
  slug: "foto-video",
  nome: "Briefing de foto e vídeo",
  resumo: "Conte o que vamos fotografar e filmar na próxima sessão. Preencha um para cada sessão.",
  secoes: [
    {
      titulo: "A sessão",
      perguntas: [
        {
          id: "objetivo",
          rotulo: "Para que serão as fotos e vídeos?",
          tipo: "multipla",
          opcoes: ["Redes sociais do mês", "Cardápio novo", "Lançamento de prato", "iFood e delivery", "Site", "Campanha ou data especial", "Ambiente e equipe"],
        },
        { id: "data_sugerida", rotulo: "Data que você prefere para a sessão", tipo: "data" },
        {
          id: "horario",
          rotulo: "Melhor horário",
          tipo: "opcao",
          opcoes: ["Manhã, antes de abrir", "Tarde, entre os serviços", "Noite, com a casa funcionando", "Tanto faz"],
        },
        {
          id: "captar",
          rotulo: "O que devemos captar?",
          tipo: "multipla",
          opcoes: ["Pratos", "Bebidas e drinks", "Sobremesas", "Ambiente e decoração", "Fachada", "Chef e equipe em ação", "Clientes no salão", "Bastidores da cozinha"],
        },
        {
          id: "videos",
          rotulo: "Que tipo de vídeo você quer?",
          tipo: "multipla",
          opcoes: ["Reels curtos", "Preparo de prato ou drink", "Bastidores", "Vídeo institucional", "Depoimento do dono ou do chef", "Só fotos, sem vídeo"],
        },
      ],
    },
    {
      titulo: "Pratos e produtos",
      perguntas: [
        {
          id: "pratos",
          rotulo: "Quais pratos e bebidas vamos fotografar?",
          tipo: "texto_longo",
          placeholder: "Um por linha. Marque com * os mais importantes.\n*Risoto de cogumelos\nPetit gâteau\nCaipirinha de maracujá",
          obrigatoria: true,
        },
        {
          id: "preparo",
          rotulo: "Quem vai preparar e montar os pratos no dia?",
          tipo: "texto",
          placeholder: "Ex.: chef Ana, com a cozinha montando na hora",
        },
        {
          id: "destaque",
          rotulo: "Algo que não pode faltar?",
          tipo: "texto_longo",
          placeholder: "Ex.: mostrar o forno a lenha, a louça nova, o queijo derretendo",
        },
      ],
    },
    {
      titulo: "Estilo",
      perguntas: [
        {
          id: "clima",
          rotulo: "Que clima as imagens devem passar?",
          tipo: "multipla",
          opcoes: ["Aconchegante", "Sofisticado", "Descontraído", "Rústico", "Moderno", "Colorido e alegre", "Minimalista"],
        },
        {
          id: "referencias",
          rotulo: "Referências que você gosta",
          tipo: "texto_longo",
          ajuda: "Links de perfis, posts ou fotos que te inspiram.",
          placeholder: "https://instagram.com/...",
        },
        { id: "evitar", rotulo: "O que você não quer ver?", tipo: "texto_longo", placeholder: "Ex.: fotos muito escuras, mostrar a cozinha" },
      ],
    },
    {
      titulo: "No dia",
      perguntas: [
        { id: "endereco", rotulo: "Endereço da sessão", tipo: "texto", placeholder: "Se for diferente do restaurante" },
        { id: "contato_dia", rotulo: "Quem nos recebe no dia (nome e WhatsApp)", tipo: "texto", obrigatoria: true },
        {
          id: "pessoas",
          rotulo: "Podemos mostrar pessoas da equipe?",
          tipo: "opcao",
          opcoes: ["Sim, todos autorizam", "Só algumas pessoas (explique abaixo)", "Não, só pratos e ambiente"],
        },
        { id: "observacoes", rotulo: "Mais alguma coisa?", tipo: "texto_longo", placeholder: "Estacionamento, horário de entrega de insumos, restrições…" },
      ],
    },
  ],
};

const REDES_SOCIAIS: DefinicaoBriefing = {
  tipo: "redes_sociais",
  slug: "redes-sociais",
  nome: "Briefing de redes sociais",
  resumo: "Conte sobre o restaurante para criarmos os posts com a cara de vocês. Você pode atualizar quando quiser.",
  secoes: [
    {
      titulo: "O restaurante",
      perguntas: [
        { id: "historia", rotulo: "Conte a história do restaurante", tipo: "texto_longo", obrigatoria: true, placeholder: "Como começou, quem está por trás, o que inspira a cozinha…" },
        { id: "diferenciais", rotulo: "O que torna vocês diferentes?", tipo: "texto_longo", obrigatoria: true },
        { id: "carro_chefe", rotulo: "Pratos e bebidas carro-chefe", tipo: "texto_longo", placeholder: "Os que mais vendem e os que vocês mais têm orgulho" },
        { id: "funcionamento", rotulo: "Dias e horários de funcionamento", tipo: "texto", placeholder: "Ter a dom, 12h às 15h e 19h às 23h" },
        {
          id: "canais",
          rotulo: "Como o cliente compra de vocês?",
          tipo: "multipla",
          opcoes: ["Salão", "iFood", "Delivery próprio", "Retirada no balcão", "Reservas", "Eventos e encomendas"],
        },
      ],
    },
    {
      titulo: "Público",
      perguntas: [
        { id: "publico", rotulo: "Quem são seus clientes?", tipo: "texto_longo", placeholder: "Idade, bairro, ocasião (almoço executivo, casal, família, happy hour)…" },
        {
          id: "ticket",
          rotulo: "Ticket médio por pessoa",
          tipo: "opcao",
          opcoes: ["Até R$ 40", "R$ 40 a R$ 80", "R$ 80 a R$ 150", "Acima de R$ 150"],
        },
      ],
    },
    {
      titulo: "Objetivos",
      perguntas: [
        {
          id: "objetivos",
          rotulo: "O que você mais quer das redes?",
          tipo: "multipla",
          opcoes: ["Mais movimento no salão", "Mais pedidos no delivery", "Mais reservas", "Fortalecer a marca", "Divulgar novidades do cardápio", "Divulgar eventos", "Ganhar seguidores"],
        },
        { id: "meta", rotulo: "Tem alguma meta para os próximos meses?", tipo: "texto_longo", placeholder: "Ex.: lotar as terças, lançar o menu de inverno em junho" },
      ],
    },
    {
      titulo: "Jeito de falar",
      perguntas: [
        {
          id: "tom",
          rotulo: "Como a marca fala?",
          tipo: "multipla",
          opcoes: ["Descontraída", "Acolhedora", "Familiar", "Sofisticada", "Divertida", "Informativa"],
        },
        { id: "emojis", rotulo: "Gírias e emojis nas legendas", tipo: "opcao", opcoes: ["À vontade", "Com moderação", "Prefiro evitar"] },
        { id: "proibido", rotulo: "Palavras ou assuntos que não devemos usar", tipo: "texto_longo" },
        { id: "inspiracoes", rotulo: "Perfis que você admira (concorrentes ou não)", tipo: "texto_longo", placeholder: "@perfil1, @perfil2" },
      ],
    },
    {
      titulo: "Redes e acessos",
      perguntas: [
        {
          id: "redes",
          rotulo: "Em quais redes vocês estão?",
          tipo: "multipla",
          opcoes: ["Instagram", "Facebook", "TikTok", "Google (perfil da empresa)", "WhatsApp Business", "YouTube"],
        },
        { id: "perfis", rotulo: "Endereço dos perfis", tipo: "texto_longo", placeholder: "@restaurante no Instagram, link do Google…" },
        {
          id: "acesso",
          rotulo: "Como vamos acessar as contas?",
          tipo: "opcao",
          opcoes: ["Vou adicionar a Umami no Meta Business Suite", "Vou passar o acesso pelo WhatsApp", "Preciso de ajuda com isso"],
          ajuda: "Por segurança, não escreva senhas aqui.",
        },
      ],
    },
    {
      titulo: "Rotina",
      perguntas: [
        { id: "datas", rotulo: "Datas importantes", tipo: "texto_longo", placeholder: "Aniversário da casa, eventos fixos, festivais, datas sazonais…" },
        { id: "promocoes", rotulo: "Promoções fixas", tipo: "texto_longo", placeholder: "Ex.: happy hour de seg a qui, rodízio às quartas" },
        { id: "aprovador", rotulo: "Quem aprova os posts?", tipo: "texto", placeholder: "Nome e WhatsApp" },
        {
          id: "atendimento",
          rotulo: "Quem responde comentários e mensagens?",
          tipo: "opcao",
          opcoes: ["Nós mesmos", "A Umami", "Vamos combinar"],
        },
        { id: "observacoes", rotulo: "Mais alguma coisa?", tipo: "texto_longo" },
      ],
    },
  ],
};

export const BRIEFINGS: Record<TipoBriefing, DefinicaoBriefing> = { foto_video: FOTO_VIDEO, redes_sociais: REDES_SOCIAIS };
export const LISTA_BRIEFINGS = [FOTO_VIDEO, REDES_SOCIAIS];

export function briefingPorSlug(slug: string) {
  return LISTA_BRIEFINGS.find((b) => b.slug === slug);
}

/** Lê as respostas do formulário, só das perguntas conhecidas. */
export function lerRespostas(def: DefinicaoBriefing, f: FormData): { respostas: Respostas; faltando: string[] } {
  const respostas: Respostas = {};
  const faltando: string[] = [];
  for (const secao of def.secoes) {
    for (const p of secao.perguntas) {
      if (p.tipo === "multipla") {
        const marcadas = f.getAll(p.id).map(String).filter((v) => p.opcoes?.includes(v));
        if (marcadas.length) respostas[p.id] = marcadas;
      } else {
        let valor = String(f.get(p.id) ?? "").trim().slice(0, 5000);
        if (p.tipo === "opcao" && !p.opcoes?.includes(valor)) valor = "";
        if (valor) respostas[p.id] = valor;
      }
      if (p.obrigatoria && !respostas[p.id]) faltando.push(p.rotulo);
    }
  }
  return { respostas, faltando };
}

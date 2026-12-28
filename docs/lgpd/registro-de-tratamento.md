# Registro das atividades de tratamento (LGPD, art. 37)

Modelo simplificado, permitido para agentes de pequeno porte (Resolução CD/ANPD nº 2/2022). Revise a cada mudança no sistema ou nos fornecedores.

**Controlador:** João Rafael Alves de Assis (Umami Estúdio Criativo), CNPJ 46.950.633/0001-61 · **Canal de privacidade:** umamiestudiocriativo@gmail.com (encarregado: João Rafael) · **Última revisão:** 14/12/2026

| # | Atividade | Titulares | Dados | Finalidade | Base legal | Onde fica | Compartilhado com | Prazo |
|---|---|---|---|---|---|---|---|---|
| 1 | Funil de vendas (leads) | Donos e gerentes de restaurantes interessados | Nome, WhatsApp, e-mail, cidade, restaurante, anotações | Responder e negociar | Procedimentos preliminares (art. 7º, V) e legítimo interesse (IX) | Supabase (tabelas `leads`, `atividades`) | Supabase, Vercel | 2 anos sem movimentação |
| 2 | Briefing público de sessão avulsa | Idem | Idem + respostas do briefing, código do IP | Preparar a sessão; barrar robôs | Procedimentos preliminares (V); legítimo interesse (IX) para o IP | `briefings` | Supabase, Vercel, Resend (aviso à equipe) | Com o lead; IP 7 dias |
| 3 | Marketing (novidades e ofertas) | Leads que marcaram a caixa | Nome, WhatsApp, e-mail | Enviar novidades | Consentimento (I) | `leads.consentimento_marketing` | Ferramenta de envio usada | Até revogar |
| 4 | Propostas comerciais | Contatos dos restaurantes | Nome do contato, restaurante, valores | Apresentar proposta | Procedimentos preliminares (V) | `propostas` | Supabase, Vercel, Resend | Com o lead/cliente; link 60 dias após a validade |
| 5 | Cadastro de clientes e contatos | Contatos dos restaurantes clientes | Nome, cargo, WhatsApp, e-mail | Prestar o serviço | Execução de contrato (V) | `clientes`, `contatos`, `tarefas_dia`, `sessoes` | Supabase, Vercel | Contrato + 5 anos |
| 6 | Área do cliente (login) | Usuários dos restaurantes | Nome, e-mail, senha (hash), aprovações | Aprovar artes, ver entregas e relatórios | Execução de contrato (V) | Supabase Auth, `profiles`, `versoes_arte` | Supabase, Vercel, Resend | Contrato + 5 anos |
| 7 | Produção de conteúdo | Equipe e clientes do restaurante que aparecem em fotos e vídeos | Imagem e voz | Entregar o serviço contratado | Execução de contrato (V) + autorização de uso de imagem | Storage (`artes`, `entregas`), Google Drive | Supabase, Google | Contrato + 5 anos |
| 8 | Cobrança e financeiro | Contatos dos clientes | Nome, e-mail, valores, vencimentos | Cobrar e cumprir obrigação fiscal | Execução de contrato (V) e obrigação legal (II) | `contratos`, `pagamentos_clientes` | Supabase, Resend, contabilidade | 6 anos |
| 9 | Usuários da equipe | Equipe da Umami | Nome, e-mail, ações no sistema | Operar o CRM e segurança | Execução de contrato (V) e legítimo interesse (IX) | Supabase Auth, `profiles`, `auditoria` | Supabase | Enquanto ativo; log 2 anos |
| 10 | Log de auditoria e de acesso | Todos os usuários | E-mail, data e ação | Segurança e prestação de contas | Obrigação legal (II, Marco Civil) e legítimo interesse (IX) | `auditoria` | Supabase | 2 anos |
| 11 | Estatística e anúncios no site (se ligado) | Visitantes das páginas públicas | Cookies, identificadores do navegador | Medir visitas e anúncios | Consentimento (I) | Google Analytics, Meta | Google, Meta | Conforme cada ferramenta |

**Transferência internacional:** Vercel (EUA), Resend (EUA), Google e Meta (EUA). Supabase conforme a região do projeto ([CONFIRMAR: São Paulo, `sa-east-1`]). Base: art. 33 da LGPD, com as cláusulas contratuais dos fornecedores.

**Medidas de segurança:** HTTPS, RLS por usuário, chave de serviço só no servidor, buckets privados, links com token secreto e expiração, log de auditoria, backups do Supabase.

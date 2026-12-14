# LGPD no Umami CRM

O que o sistema já faz para cumprir a Lei Geral de Proteção de Dados (Lei 13.709/2018) e o que fica com a Umami.

## Como ligar

1. **Supabase > SQL Editor:** rode [`supabase/migrations/20261214000000_lgpd.sql`](../../supabase/migrations/20261214000000_lgpd.sql). Pode rodar de novo sem problema.
2. **Dados da empresa:** preencha os campos `[PREENCHER]` em [`src/lib/privacidade.ts`](../../src/lib/privacidade.ts) (razão social, CNPJ, endereço, e-mail de privacidade e encarregado). Eles aparecem na Política de Privacidade em `/privacidade`.
3. **Vercel:** a rotina mensal de retenção já está em `vercel.json`. Ela usa a variável `CRON_SECRET` (a mesma dos lembretes de pagamento); se ainda não existir, crie em *Settings > Environment Variables* com um texto aleatório longo.
4. **Cookies de rastreamento (opcional):** se for usar Google Analytics ou Meta Pixel nas páginas públicas, cadastre `NEXT_PUBLIC_GA_ID` e/ou `NEXT_PUBLIC_META_PIXEL_ID` na Vercel. O aviso de cookies aparece sozinho e os scripts só carregam depois do aceite. Sem essas variáveis o sistema só usa cookies essenciais e não mostra aviso.
5. **Supabase > Authentication:**
   - *Sign In / Providers*: mantenha **Allow new users to sign up** desligado.
   - *Policies / Passwords*: mínimo de 8 caracteres e exigir letras e números. No plano Pro, ligue **Leaked password protection**.
   - *Multi-Factor*: recomendado para os administradores.
6. **Supabase > Database > Backups:** confirme que os backups diários estão ativos (plano Pro guarda 7 dias).

## O que o sistema faz

| Exigência | Onde |
| --- | --- |
| Transparência (art. 9º) | Página pública `/privacidade`, com link no briefing, nas propostas, nas entregas, nos relatórios e na área do cliente |
| Aviso de finalidade e consentimento (arts. 7º e 8º) | Briefing público mostra para que os dados servem; caixa de novidades e ofertas é opcional e vem desmarcada. A data e a versão da política ficam gravadas no lead |
| Revogação do consentimento (art. 8º, § 5º) | No funil, ao abrir o lead: "Parar de enviar novidades" |
| Cookies | Aviso com Aceitar, Recusar e Personalizar; Analytics e Pixel bloqueados até o aceite; botão "Preferências de cookies" na política |
| Acesso e portabilidade (art. 18, II e V) | Ficha do cliente > aba **Privacidade** > Baixar dados (JSON). Configurações > **Privacidade (LGPD)** busca por e-mail ou telefone e exporta. Cliente com login baixa os próprios dados em **Meus dados** |
| Correção (art. 18, III) | Contatos agora podem ser editados; dados do cliente na aba Dados; leads no funil; logins em Configurações |
| Pedidos do titular | Área do cliente > **Meus dados** > Fazer um pedido. Vira uma solicitação, avisa os administradores por e-mail e aparece em Configurações > Privacidade com a contagem de dias |
| Eliminação e anonimização (art. 18, IV e VI; art. 16) | Excluir cliente (já existia) ou **Anonimizar** na aba Privacidade, que mantém contrato e pagamentos sem nome para o fiscal |
| Retenção (art. 15) | Rotina mensal `/api/cron/retencao`: ver prazos abaixo |
| Segurança (art. 46) | RLS em todas as tabelas, visitante sem login sem acesso à API, log de auditoria, links públicos que expiram, cabeçalhos de segurança HTTP |
| Registro de quem mexeu nos dados | Tabela `auditoria`: quem criou, alterou (só os nomes dos campos), excluiu, exportou, anonimizou e quem entrou no sistema. Visível em Configurações > Privacidade |

### Prazos de guarda

Definidos em `src/lib/privacidade.ts` (`PRAZOS`) e aplicados pela função `aplicar_retencao` do banco. Confirme com o seu contador.

| Dado | Prazo | O que acontece |
| --- | --- | --- |
| Cliente inativo | 5 anos após ficar inativo | Anonimizado: contatos, logins, histórico, conteúdo e arquivos apagados; contrato e pagamentos ficam sem nome |
| Lead que não virou cliente | 2 anos sem movimentação | Apagado com briefings, histórico e propostas |
| Pagamentos de cliente excluído | 6 anos | Nome trocado por "Cliente excluído" |
| Log de auditoria | 2 anos | Apagado |
| Código do IP no briefing público | 7 dias | Apagado |
| Link público de entrega e relatório | 90 dias | Para de abrir. Reenviar o aviso ou "Gerar novo link" renova |
| Link de proposta | 60 dias após a validade | Para de abrir |

### Revisão das regras de acesso (RLS)

- Todas as 21 tabelas do schema `public` têm RLS ligado; os buckets `artes`, `relatorios` e `entregas` são privados e o cliente só lê a pasta do próprio restaurante.
- **Corrigido:** a regra "equipe: tudo" em `clientes` deixava qualquer pessoa da equipe excluir clientes direto pela API, apesar de a tela pedir administrador. Agora excluir é só do administrador.
- **Corrigido:** o usuário podia trocar o próprio e-mail em `profiles` pela API e passar a receber os avisos de outro endereço. Agora só o nome pode ser trocado pelo próprio usuário.
- **Reforçado:** o papel `anon` (visitante sem login) perde qualquer acesso a tabelas e às funções `decidir_arte` e `converter_lead`, mesmo em projetos Supabase antigos que davam acesso por padrão.
- Páginas públicas (briefing, proposta, entrega, relatório) usam a chave de serviço só no servidor, sempre filtrando pelo token secreto.
- Para conferir no Supabase: `select tablename from pg_tables where schemaname = 'public' and not rowsecurity;` deve voltar vazio.

## O que fica com a Umami (operacional e jurídico)

- [ ] Preencher os dados da empresa em `src/lib/privacidade.ts` e revisar o texto da política com um advogado.
- [ ] Criar um e-mail só para privacidade (ex.: `privacidade@umamiestudiocriativo.com.br`) e definir quem responde. Agentes de pequeno porte podem não nomear encarregado (Resolução CD/ANPD nº 2/2022), mas precisam ter esse canal.
- [ ] Manter o [registro das atividades de tratamento](registro-de-tratamento.md) atualizado.
- [ ] Ter o [plano de resposta a incidentes](plano-de-incidentes.md) à mão.
- [ ] Aceitar os termos de tratamento de dados (DPA) dos fornecedores: Supabase, Vercel, Resend e Google Workspace, e guardar uma cópia.
- [ ] Nos contratos com restaurantes, incluir uma cláusula de proteção de dados e de uso de imagem (fotos com pessoas da equipe do restaurante precisam de autorização de uso de imagem).
- [ ] Ao fechar um contrato com o restaurante, avisar os contatos sobre a política (o link já vai no rodapé dos e-mails e páginas).
- [ ] Senhas fortes e autenticação em dois fatores nas contas de Supabase, Vercel, GitHub, Google e Resend.
- [ ] Revisar quem tem login de equipe a cada 6 meses e remover quem saiu.

## Fora deste repositório

- **Site institucional:** não está neste repositório. Ele precisa ter a mesma Política (pode linkar para `/privacidade` deste sistema), um aviso de cookies com bloqueio prévio se usar Analytics ou Pixel, e aviso de finalidade nos formulários de contato. O componente [`ConsentimentoCookies`](../../src/components/ConsentimentoCookies.tsx) pode ser reaproveitado se o site for em Next.js.
- **Vitrine de cursos:** está em outro branch ainda não publicado. Ao publicar, `/cursos` já está na lista de páginas com aviso de cookies, mas o checkout e os dados de alunos precisam entrar na política (Mercado Pago como fornecedor, dados de compra, prazo fiscal).

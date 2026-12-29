# Umami CRM

CRM e área do cliente da **Umami Estúdio Criativo**: funil de vendas, clientes, follow-ups e atendimento para a equipe, e um portal para cada restaurante acompanhar e aprovar o conteúdo do mês.

Feito com [Next.js](https://nextjs.org) 16, [Supabase](https://supabase.com) (banco, login e arquivos) e publicado na [Vercel](https://vercel.com).

## O que já existe

| Área | Telas |
| --- | --- |
| Equipe | Hoje (follow-ups do dia e atrasados), Tarefas (lista livre do dia, com cliente opcional), Agenda (sessões de captação do mês), Funil kanban, Clientes, Ficha do cliente (linha do tempo, dados, contatos, contrato), Configurações (usuários) |
| Acesso | Login com e-mail e senha, recuperação de senha, perfis admin, equipe e cliente |
| Equipe (conteúdo) | Calendário de produção, posts com envio de artes e histórico de versões, relatórios mensais em PDF, solicitações |
| Administrador | Painel, Financeiro com abas Empresa e Pessoal (despesas de pessoa física, visíveis só para o próprio administrador) (gastos mensais por categoria, comparativo entre meses, gastos fixos, planilha do mês para baixar) |
| Cliente | Início com artes para aprovar, calendário do mês, aprovação ou pedido de ajuste, relatórios para baixar, pedidos para a agência, briefings de foto e vídeo e de redes sociais (respostas na aba Briefings da ficha), convite para o plano mensal nas entregas de clientes avulsos |
| Cursos | Vitrine pública em `/cursos` com e-books em PDF (checkout próprio pelo Mercado Pago, Pix e cartão), e-book grátis que captura contatos, pacotes com desconto e cursos que levam para a Hotmart. Área do aluno por link pessoal, PDF com nome e e-mail do comprador e link de download que expira em 2 minutos. No CRM, a aba **Cursos** (administrador) cuida do catálogo, das vendas, dos alunos e dos textos da página |
| Público | Link de briefing de foto e vídeo para sessões avulsas (`/briefing`), que cria o lead no funil com o briefing vinculado |

As regras de acesso ficam no próprio banco (RLS): cada cliente só lê os dados do próprio restaurante, e só o administrador vê os valores de contrato e o Financeiro.

## Como colocar no ar

### 1. Supabase

1. Crie um projeto em [supabase.com](https://supabase.com) (região São Paulo, `sa-east-1`).
2. Em **SQL Editor**, cole e rode, na ordem, os arquivos de [`supabase/migrations/`](supabase/migrations/): um por vez, em ordem de data (`20261209000000_…`, `20261209000001_…`, `20261209000002_…`, `20261209000003_…`, `20261209000004_…`, `20261209000005_…`, `20261209000006_…`, `20261209000007_…`, `20261209000008_…`, `20261209000009_…`, `20261210000000_…`, `20261210000001_…`, `20261210000002_…`, `20261211000000_…`, `20261211000001_…`, `20261211000002_…`, `20261214000000_…`, `20261227000000_…`, `20261228000000_…`).
3. Em **Authentication > Sign In / Providers**, desligue **Allow new users to sign up**. Só o administrador cria contas.
4. Em **Authentication > URL Configuration**, coloque o endereço do sistema em **Site URL** (por exemplo `https://app.seudominio.com.br`) e adicione `https://app.seudominio.com.br/**` em **Redirect URLs**. O e-mail padrão de recuperação de senha já funciona com isso; o link volta para `/auth/confirmar`, que abre a tela de nova senha.
5. Opcional: para e-mails com a marca da Umami e sem o limite de envio do Supabase, configure um SMTP próprio (por exemplo Resend) em **Authentication > Emails > SMTP Settings**.
6. Crie o primeiro administrador: em **Authentication > Users > Add user**, informe e-mail e senha; depois rode no SQL Editor:
   ```sql
   update public.profiles set perfil = 'admin', nome = 'Seu nome' where email = 'seu@email.com';
   ```
   Os demais usuários (equipe e clientes) são criados pela tela **Configurações** do próprio CRM.

### 2. Vercel

1. Importe este repositório na Vercel.
2. Em **Settings > Environment Variables**, cadastre as variáveis de [`.env.example`](.env.example) com os valores de **Supabase > Project Settings > API**.
3. Publique. Para usar o domínio próprio, adicione-o em **Settings > Domains**.

### LGPD

O sistema tem Política de Privacidade em `/privacidade`, aviso de cookies, exportação e anonimização de dados, log de auditoria e rotina mensal de retenção. Veja o que configurar e o que fica com a Umami em [`docs/lgpd/`](docs/lgpd/README.md).

### Avisos por e-mail (opcional)

Com uma conta no [Resend](https://resend.com) e o domínio verificado lá, cadastre `RESEND_API_KEY` e `EMAIL_REMETENTE` na Vercel. O cliente passa a receber e-mail quando houver arte para aprovar ou relatório novo. Sem a chave, o sistema funciona igual, só sem os e-mails.

### Cursos e e-books

1. Rode `supabase/migrations/20261212000000_cursos.sql` no SQL Editor.
2. No [Mercado Pago Developers](https://www.mercadopago.com.br/developers/panel/app), crie uma aplicação (Checkout Pro) e copie o **Access Token de produção** para `MP_ACCESS_TOKEN` na Vercel.
3. Na mesma aplicação, em **Webhooks**, cadastre `https://SEU-DOMINIO/api/cursos/mercadopago` com o evento **Pagamentos** e copie a **assinatura secreta** para `MP_WEBHOOK_SECRET`.
4. Configure o Resend (acima): é por e-mail que o aluno recebe o link da área do aluno.
5. Opcional: para a vitrine num endereço próprio, aponte `cursos.seudominio.com.br` para a Vercel (Settings > Domains) e cadastre `CURSOS_HOST` com esse endereço.

### Backup automático

O GitHub faz um backup completo todo dia às 3h (horário de Brasília), pelo arquivo [`.github/workflows/backup.yml`](.github/workflows/backup.yml): banco de dados (com as contas de login), todos os arquivos do Storage (artes, entregas, relatórios) e o código do site. Cada backup vira um `.7z` protegido por senha e fica guardado por 30 dias em **Actions > Backup > (execução) > Artifacts**.

Para ligar, cadastre em **Settings > Secrets and variables > Actions > New repository secret**:

| Nome | Valor |
| --- | --- |
| `SUPABASE_DB_URL` | No Supabase, botão **Connect** no topo > **Session pooler** > copie a URI e troque `[YOUR-PASSWORD]` pela senha do banco |
| `SUPABASE_URL` | A Project URL (`https://xxxx.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | A mesma chave secret cadastrada na Vercel |
| `BACKUP_PASSWORD` | Uma senha longa, só para abrir os backups. Guarde-a fora do GitHub |

Como o repositório é público, o arquivo sai sempre criptografado e o log não mostra dados de clientes. Para abrir, use o [7-Zip](https://www.7-zip.org) com a `BACKUP_PASSWORD`. Para restaurar o banco num projeto novo, rode no SQL Editor (ou com `psql`) os arquivos `banco/1_roles.sql`, `2_schema.sql` e `3_dados.sql`, nessa ordem.

### Rodar no computador

```bash
cp .env.example .env.local   # preencha as chaves
npm install
npm run dev                  # http://localhost:3000
```

## Estrutura

```
src/app/login, recuperar-senha, nova-senha, auth/   acesso
src/app/(interno)/                                  telas da equipe
src/app/portal/                                     área do cliente
src/lib/                                            Supabase, permissões, rótulos e tipos
src/proxy.ts                                        renova a sessão e protege as rotas
supabase/migrations/                                esquema do banco e regras de acesso
public/marca/                                       logos da Umami
```

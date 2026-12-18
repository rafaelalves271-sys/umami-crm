// Baixa todos os arquivos do Supabase Storage (artes, entregas, relatórios...)
// para uma pasta local. Usado pela rotina de backup em .github/workflows/backup.yml.
//
// Uso: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/backup-storage.mjs <pasta-destino>
import { createClient } from "@supabase/supabase-js";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const url = process.env.SUPABASE_URL;
const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
const destino = process.argv[2] ?? "storage";

if (!url || !chave) {
  console.error("Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(url, chave, { auth: { persistSession: false } });

async function listarTudo(bucket, prefixo = "") {
  const arquivos = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(prefixo, { limit: 1000, offset, sortBy: { column: "name", order: "asc" } });
    if (error) throw new Error(`Erro ao listar ${bucket}/${prefixo}: ${error.message}`);
    for (const item of data) {
      const caminho = prefixo ? `${prefixo}/${item.name}` : item.name;
      // Pastas vêm sem id; arquivos têm id.
      if (item.id === null) arquivos.push(...(await listarTudo(bucket, caminho)));
      else if (item.name !== ".emptyFolderPlaceholder") arquivos.push(caminho);
    }
    if (data.length < 1000) break;
  }
  return arquivos;
}

const { data: buckets, error } = await supabase.storage.listBuckets();
if (error) {
  console.error(`Erro ao listar buckets: ${error.message}`);
  process.exit(1);
}

let total = 0;
let falhas = 0;
for (const bucket of buckets) {
  const arquivos = await listarTudo(bucket.name);
  for (const arquivo of arquivos) {
    const { data, error: erroDownload } = await supabase.storage.from(bucket.name).download(arquivo);
    if (erroDownload) {
      falhas++;
      console.error(`Falhou: ${bucket.name}/${arquivo}: ${erroDownload.message}`);
      continue;
    }
    const local = path.join(destino, bucket.name, arquivo);
    await mkdir(path.dirname(local), { recursive: true });
    await writeFile(local, Buffer.from(await data.arrayBuffer()));
    total++;
  }
  // Só contagens no log: o repositório é público e os nomes dos arquivos podem ter dados de clientes.
  console.log(`Bucket ${bucket.name}: ${arquivos.length} arquivo(s)`);
}

console.log(`Storage: ${total} arquivo(s) baixado(s), ${falhas} falha(s).`);
if (falhas > 0) process.exit(1);

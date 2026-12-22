#!/usr/bin/env node
/**
 * Confere se o site compilado (dist/) carrega alguma chave secreta.
 * Roda no deploy depois do build: se achar algo, o deploy para.
 *
 *   node scripts/verificar-chaves.mjs [pasta]   (padrão: dist)
 *
 * A chave "anon" do Supabase é pública por natureza e pode estar no site;
 * a "service_role" nunca.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const pasta = process.argv[2] || 'dist';

const REGRAS = [
  { nome: 'Chave de API do Google (Gemini)', re: /AIza[0-9A-Za-z_-]{35}/g },
  { nome: 'Chave secreta da OpenAI/Anthropic', re: /\bsk-(?:ant-|proj-)?[A-Za-z0-9_-]{20,}/g },
  { nome: 'Chave secreta do Stripe', re: /\b(?:sk|rk)_live_[0-9A-Za-z]{16,}/g },
  { nome: 'Chave secreta do Supabase', re: /\bsb_secret_[0-9A-Za-z_-]{16,}/g },
  { nome: 'Chave privada', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
  { nome: 'Token do GitHub', re: /\bgh[pousr]_[A-Za-z0-9]{30,}/g },
];

// JWT do Supabase com papel service_role (o anon também é JWT, mas é público).
const JWT = /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g;
const papelDoJwt = (token) => {
  try {
    const corpo = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(Buffer.from(corpo, 'base64').toString('utf8')).role;
  } catch { return undefined; }
};

const arquivos = [];
const andar = (dir) => {
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) andar(caminho);
    else if (/\.(js|mjs|cjs|html|css|json|map|txt|svg)$/i.test(nome)) arquivos.push(caminho);
  }
};

try { andar(pasta); } catch {
  console.error(`Pasta ${pasta} não encontrada. Rode o build antes.`);
  process.exit(2);
}

// Mostra só o começo da chave, para o log do deploy não virar outro vazamento.
const mascarar = (s) => `${s.slice(0, 6)}…(${s.length} caracteres)`;
const achados = [];
for (const arq of arquivos) {
  const texto = readFileSync(arq, 'utf8');
  for (const { nome, re } of REGRAS) {
    for (const m of texto.matchAll(re)) achados.push({ arq, nome, trecho: mascarar(m[0]) });
  }
  for (const m of texto.matchAll(JWT)) {
    if (papelDoJwt(m[0]) === 'service_role') achados.push({ arq, nome: 'Chave service_role do Supabase', trecho: mascarar(m[0]) });
  }
}

if (achados.length) {
  console.error(`\n✗ ${achados.length} chave(s) secreta(s) no código que iria para o site. Deploy interrompido.\n`);
  for (const a of achados) console.error(`  - ${a.nome}: ${relative(process.cwd(), a.arq)} (${a.trecho})`);
  console.error('\nTire a chave do código ou da variável VITE_*, troque a chave no serviço de origem e rode o build de novo.');
  process.exit(1);
}
console.log(`✓ Nenhuma chave secreta em ${arquivos.length} arquivo(s) de ${pasta}/.`);

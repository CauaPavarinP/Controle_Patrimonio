/**
 * REPOSITÓRIO (camada de acesso aos dados)
 * -----------------------------------------
 * Este é o ÚNICO arquivo que sabe ONDE os dados estão guardados.
 * Hoje eles ficam num arquivo JSON (data/dados.json). As rotas da API (server.js)
 * e as telas nunca leem o arquivo direto: sempre chamam as funções daqui.
 *
 * Por isso, quando o sistema for para um banco PostgreSQL, basta reescrever
 * as funções deste arquivo (listar, buscarPorId, criar, atualizar, excluir)
 * usando SQL, mantendo os mesmos nomes e parâmetros. O resto do sistema não muda.
 *
 * As funções são "async" (retornam Promise) de propósito: o acesso a banco de dados
 * é assíncrono, então as rotas já ficam escritas do jeito certo para a troca.
 */
const fs = require('fs');
const path = require('path');

const ARQUIVO_DADOS = path.join(__dirname, '..', 'data', 'dados.json');
const ARQUIVO_EXEMPLO = path.join(__dirname, '..', 'data', 'dados-exemplo.json');

// Coleções existentes. Numa versão com banco, cada uma vira uma tabela.
const COLECOES = [
  'imoveis',      // Ficha de Bens Imóveis
  'moveis',       // Ficha de Bens Móveis
  'locacoes',     // Contratos de Locação
  'compras',      // Contratos de Compra e Venda
  'manutencoes',  // Manutenção
  'lancamentos',  // Financeiro (entradas e saídas)
  'documentos'    // Documentos (lista simulada)
];

// ---------- funções internas (leitura e gravação do arquivo) ----------

function lerArquivo() {
  // Na primeira execução o arquivo de trabalho ainda não existe: copia os dados de exemplo.
  if (!fs.existsSync(ARQUIVO_DADOS)) {
    fs.copyFileSync(ARQUIVO_EXEMPLO, ARQUIVO_DADOS);
  }
  const dados = JSON.parse(fs.readFileSync(ARQUIVO_DADOS, 'utf8'));
  // Garante que todas as coleções existem, mesmo que o arquivo esteja incompleto.
  for (const c of COLECOES) dados[c] = dados[c] || [];
  // Arquivo criado antes da troca do nome da situação: converte na leitura.
  for (const im of dados.imoveis) if (im.situacao === 'Alugado para terceiros') im.situacao = 'Locado a inquilino';
  // Manutenções criadas antes das duas formas de registro: viram "Acompanhar serviço" (tinham prestador e situação).
  for (const m of dados.manutencoes) if (!m.modo) m.modo = 'Acompanhar serviço';
  return dados;
}

function gravarArquivo(dados) {
  // Grava primeiro num arquivo temporário e depois renomeia.
  // Assim, se o computador desligar no meio, o arquivo original não fica corrompido.
  const temporario = ARQUIVO_DADOS + '.tmp';
  fs.writeFileSync(temporario, JSON.stringify(dados, null, 2), 'utf8');
  fs.renameSync(temporario, ARQUIVO_DADOS);
}

function proximoId(lista) {
  // Equivale ao "SERIAL"/auto-incremento de um banco de dados.
  return lista.reduce((maior, item) => Math.max(maior, item.id), 0) + 1;
}

// ---------- funções públicas (as que o resto do sistema usa) ----------

async function listar(colecao) {
  return lerArquivo()[colecao];
}

async function buscarPorId(colecao, id) {
  return lerArquivo()[colecao].find((item) => item.id === Number(id)) || null;
}

async function criar(colecao, registro) {
  const dados = lerArquivo();
  const novo = { ...registro, id: proximoId(dados[colecao]) };
  dados[colecao].push(novo);
  gravarArquivo(dados);
  return novo;
}

async function atualizar(colecao, id, registro) {
  const dados = lerArquivo();
  const indice = dados[colecao].findIndex((item) => item.id === Number(id));
  if (indice === -1) return null;
  // O id nunca muda, mesmo que venha outro valor no corpo da requisição.
  const atualizado = { ...registro, id: Number(id) };
  dados[colecao][indice] = atualizado;
  gravarArquivo(dados);
  return atualizado;
}

async function excluir(colecao, id) {
  const dados = lerArquivo();
  const antes = dados[colecao].length;
  dados[colecao] = dados[colecao].filter((item) => item.id !== Number(id));
  gravarArquivo(dados);
  return dados[colecao].length < antes; // true se excluiu algo
}

async function restaurarExemplos() {
  // Volta tudo para os dados de exemplo originais (útil antes de cada apresentação).
  fs.copyFileSync(ARQUIVO_EXEMPLO, ARQUIVO_DADOS);
}

module.exports = {
  COLECOES,
  listar,
  buscarPorId,
  criar,
  atualizar,
  excluir,
  restaurarExemplos
};

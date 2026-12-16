/**
 * SERVIDOR DO PROTÓTIPO
 * ---------------------
 * Faz duas coisas:
 *   1. Entrega as telas (arquivos da pasta /public) para o navegador.
 *   2. Oferece uma API REST simples em /api, que as telas usam para ler e gravar dados.
 *
 * Rotas da API (iguais para todas as coleções):
 *   GET    /api/tabelas                  -> listas fixas (códigos, categorias, situações)
 *   GET    /api/:colecao                 -> lista todos os registros
 *   GET    /api/:colecao/:id             -> um registro
 *   POST   /api/:colecao                 -> cria
 *   PUT    /api/:colecao/:id             -> altera
 *   DELETE /api/:colecao/:id             -> exclui
 *   POST   /api/restaurar-exemplos       -> volta aos dados de exemplo
 */
const express = require('express');
const path = require('path');
const repositorio = require('./src/repositorio');
const tabelas = require('./src/tabelas');

const app = express();
const PORTA = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Listas fixas usadas nos formulários.
app.get('/api/tabelas', (req, res) => res.json(tabelas));

// Precisa vir ANTES das rotas "/api/:colecao", senão o Express acharia que
// "restaurar-exemplos" é o nome de uma coleção.
app.post('/api/restaurar-exemplos', async (req, res, next) => {
  try {
    await repositorio.restaurarExemplos();
    res.json({ ok: true });
  } catch (erro) { next(erro); }
});

// Só aceita coleções conhecidas (evita que alguém crie coleções aleatórias pela URL).
function validarColecao(req, res, next) {
  if (!repositorio.COLECOES.includes(req.params.colecao)) {
    return res.status(404).json({ erro: 'Coleção não encontrada' });
  }
  next();
}

app.get('/api/:colecao', validarColecao, async (req, res, next) => {
  try { res.json(await repositorio.listar(req.params.colecao)); } catch (erro) { next(erro); }
});

app.get('/api/:colecao/:id', validarColecao, async (req, res, next) => {
  try {
    const registro = await repositorio.buscarPorId(req.params.colecao, req.params.id);
    if (!registro) return res.status(404).json({ erro: 'Registro não encontrado' });
    res.json(registro);
  } catch (erro) { next(erro); }
});

app.post('/api/:colecao', validarColecao, async (req, res, next) => {
  try {
    const { id, ...dados } = req.body; // ignora id vindo do navegador: quem gera é o repositório
    res.status(201).json(await repositorio.criar(req.params.colecao, dados));
  } catch (erro) { next(erro); }
});

app.put('/api/:colecao/:id', validarColecao, async (req, res, next) => {
  try {
    const atualizado = await repositorio.atualizar(req.params.colecao, req.params.id, req.body);
    if (!atualizado) return res.status(404).json({ erro: 'Registro não encontrado' });
    res.json(atualizado);
  } catch (erro) { next(erro); }
});

app.delete('/api/:colecao/:id', validarColecao, async (req, res, next) => {
  try {
    const excluiu = await repositorio.excluir(req.params.colecao, req.params.id);
    if (!excluiu) return res.status(404).json({ erro: 'Registro não encontrado' });
    res.json({ ok: true });
  } catch (erro) { next(erro); }
});

// Tratamento de erro genérico: registra no terminal e responde de forma amigável.
app.use((erro, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error(erro);
  res.status(500).json({ erro: 'Erro interno no servidor do protótipo.' });
});

app.listen(PORTA, () => {
  console.log(`Protótipo rodando em http://localhost:${PORTA}`);
});

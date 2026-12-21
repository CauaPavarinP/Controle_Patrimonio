/**
 * APP (ponto de entrada do navegador)
 * -----------------------------------
 * Faz a "navegação" do sistema: lê o endereço depois do # na URL e decide qual tela desenhar.
 *
 *   #/painel                 -> painel inicial
 *   #/imoveis                -> listagem
 *   #/imoveis/novo           -> formulário de criação
 *   #/imoveis/5              -> detalhe do registro 5
 *   #/imoveis/5/editar       -> formulário de edição
 *   #/manutencoes/novo?imovelId=3 -> formulário já preenchido com o imóvel 3
 *
 * Esse modelo (SPA com rotas no #) evita recarregar a página e não precisa de configuração no servidor.
 */
import { api, aoMudarDados } from './api.js';
import { renderLista, renderFormulario, renderDetalhe } from './crud.js';
import { confirmar, aviso, selo } from './util.js';

import imoveis from './modulos/imoveis.js';
import moveis from './modulos/moveis.js';
import locacoes from './modulos/locacoes.js';
import compras from './modulos/compras.js';
import lancamentos, { renderResumoImoveis } from './modulos/financeiro.js';
import manutencoes from './modulos/manutencoes.js';
import documentos from './modulos/documentos.js';
import { renderPainel } from './modulos/painel.js';
import { renderPendencias } from './modulos/pendencias.js';

// Cadastros que usam o motor genérico (crud.js). A chave é o nome da coleção na API.
const MODULOS = { imoveis, moveis, locacoes, compras, lancamentos, manutencoes, documentos };

// Telas especiais (que não são cadastro).
const PAGINAS = {
  painel: renderPainel,
  'resumo-imoveis': renderResumoImoveis,
  pendencias: renderPendencias
};

const conteudo = document.getElementById('conteudo');
let tabelas = null;

/**
 * CACHE: o contexto (todos os dados) fica guardado na memória do navegador.
 * Trocar de tela usa o cache (rápido). Ele só é descartado quando algo é
 * salvo, excluído ou restaurado (ver aoMudarDados em api.js), e aí a próxima
 * tela busca tudo de novo no servidor.
 * Com banco de dados real, cada tela buscaria só o que precisa.
 */
let contextoEmCache = null;
aoMudarDados(() => { contextoEmCache = null; });

async function carregarContexto() {
  if (contextoEmCache) return contextoEmCache;
  // Só mostra "Carregando…" quando realmente vai buscar no servidor.
  conteudo.innerHTML = '<p class="carregando">⏳ Carregando…</p>';
  contextoEmCache = await montarContexto();
  return contextoEmCache;
}

/** Busca todos os dados no servidor e monta o "contexto" (ctx) que as telas recebem. */
async function montarContexto() {
  if (!tabelas) tabelas = await api.tabelas();
  const dados = {};
  await Promise.all(Object.keys(MODULOS).map(async (colecao) => { dados[colecao] = await api.listar(colecao); }));

  const ctx = {
    tabelas,
    dados,
    // Busca um registro pelo id em qualquer coleção.
    porId: (colecao, id) => (dados[colecao] || []).find((x) => x.id === Number(id)) || null,
    // Nome legível de um registro de qualquer coleção (usa o "rotulo" do módulo).
    rotuloDe: (colecao, registro) => (registro && MODULOS[colecao] ? MODULOS[colecao].rotulo(registro, ctx) : '(registro excluído)')
  };
  return ctx;
}

/** Marca no menu lateral o item da tela atual. */
function marcarMenu(rota) {
  document.querySelectorAll('.menu-lateral nav a').forEach((a) => {
    a.classList.toggle('ativo', a.dataset.rota.split(' ').includes(rota));
  });
}

async function rotear() {
  const [caminho, consulta = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [rota = 'painel', id, acao] = caminho.split('/').filter(Boolean);
  const parametros = new URLSearchParams(consulta);

  marcarMenu(rota);
  // Limpa eventos deixados pela tela anterior (o formulário registra eventos no elemento #conteudo).
  conteudo.oninput = conteudo.onchange = conteudo.onclick = conteudo.onsubmit = null;

  try {
    const ctx = await carregarContexto();
    document.getElementById('selo-usuarios').innerHTML = `${selo(6, ctx.tabelas)} <span>Sem login (protótipo)</span>`;

    if (PAGINAS[rota]) {
      PAGINAS[rota](ctx, conteudo);
    } else if (MODULOS[rota]) {
      const def = MODULOS[rota];
      if (!id) renderLista(def, ctx, conteudo, parametros);
      else if (id === 'novo') renderFormulario(def, ctx, conteudo, null, parametros);
      else if (acao === 'editar') renderFormulario(def, ctx, conteudo, id, parametros);
      else renderDetalhe(def, ctx, conteudo, id);
    } else {
      conteudo.innerHTML = '<p>Página não encontrada. <a href="#/painel">Ir para o painel</a></p>';
    }
  } catch (erro) {
    console.error(erro);
    contextoEmCache = null; // tenta buscar de novo na próxima navegação
    conteudo.innerHTML = `<div class="erros">Não foi possível carregar os dados: ${erro.message}.<br>
      O servidor está rodando? (comando <code>npm start</code>)</div>`;
  }
  // Ao trocar de tela (não ao filtrar), volta para o topo.
  if (!(id && acao === 'editar')) window.scrollTo(0, 0);
}

// Clique numa linha de tabela abre o registro (linhas com data-href).
document.addEventListener('click', (e) => {
  if (e.target.closest('a, button, input, select, label')) return; // não atrapalha links e botões dentro da linha
  const linha = e.target.closest('tr[data-href]');
  if (linha) location.hash = linha.dataset.href;
});

// Botão "Restaurar dados de exemplo" (menu lateral).
document.getElementById('btn-restaurar').addEventListener('click', async () => {
  const ok = await confirmar({
    titulo: 'Restaurar dados de exemplo?',
    mensagem: 'Tudo o que foi criado, alterado ou excluído será perdido e os dados de exemplo originais voltarão.',
    textoBotao: 'Restaurar'
  });
  if (!ok) return;
  await api.restaurarExemplos();
  aviso('Dados de exemplo restaurados.');
  rotear();
});

window.addEventListener('hashchange', rotear);
rotear();

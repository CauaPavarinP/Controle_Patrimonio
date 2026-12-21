/**
 * UTILITÁRIOS
 * -----------
 * Funções pequenas usadas em várias telas: formatação (R$, datas, áreas),
 * segurança (esc), selos "A confirmar", janela de confirmação e tabelas.
 */

// Escapa texto antes de colocar dentro do HTML.
// Evita que um texto digitado (ex.: "<script>") seja executado como código (ataque XSS).
export function esc(valor) {
  return String(valor ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ---------- Formatação no padrão brasileiro ----------

const formatoReais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

/** 1234.56 -> "R$ 1.234,56" */
export function fmtMoeda(valor) {
  if (valor === null || valor === undefined || valor === '') return '—';
  return formatoReais.format(Number(valor));
}

/** "2026-12-16" -> "16/12/2026". As datas são guardadas no formato ISO (aaaa-mm-dd). */
export function fmtData(iso) {
  if (!iso) return '—';
  const partes = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  // Data gravada fora do padrão (ex.: ano com 6 dígitos de antes da validação): mostra como está, para ser corrigida.
  if (!partes) return esc(iso);
  return `${partes[3]}/${partes[2]}/${partes[1]}`;
}

/** 24.2 + "ha" -> "24,2 ha" */
export function fmtArea(valor, unidade) {
  if (valor === null || valor === undefined || valor === '') return '—';
  return `${Number(valor).toLocaleString('pt-BR', { maximumFractionDigits: 4 })} ${unidade || ''}`.trim();
}

const NOMES_MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho',
  'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "2026-12" -> "dezembro/2026" */
export function fmtMes(anoMes) {
  if (!anoMes) return 'todos os meses';
  const [ano, mes] = anoMes.split('-');
  return `${NOMES_MESES[Number(mes) - 1]}/${ano}`;
}

// ---------- Datas ----------

/** Data de hoje no formato "aaaa-mm-dd" (no fuso do computador, não em UTC). */
export function hojeISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const mesAtual = () => hojeISO().slice(0, 7);

/** Quantos dias faltam até a data (negativo se já passou). */
export function diasAte(iso) {
  const umDia = 24 * 60 * 60 * 1000;
  return Math.round((new Date(iso + 'T00:00:00') - new Date(hojeISO() + 'T00:00:00')) / umDia);
}

/** Soma meses mantendo o dia (31/01 + 1 mês = 28/02 ou 29/02). Usado para gerar parcelas. */
export function somarMeses(iso, quantidade) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  const alvo = new Date(ano, mes - 1 + quantidade, 1);
  const ultimoDia = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate();
  alvo.setDate(Math.min(dia, ultimoDia));
  return `${alvo.getFullYear()}-${String(alvo.getMonth() + 1).padStart(2, '0')}-${String(alvo.getDate()).padStart(2, '0')}`;
}

/** Remove acentos e deixa minúsculo, para a busca achar "agua" em "Água". */
export function normalizar(texto) {
  return String(texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

// ---------- Componentes de HTML ----------

export function badge(texto, cor = 'cinza') {
  return `<span class="badge badge-${cor}">${esc(texto)}</span>`;
}

/**
 * Selo "A confirmar": marca pontos que ainda dependem de validação com o Carlos.
 * Passe o mouse para ver a pergunta; clique para abrir a lista completa.
 */
export function selo(numero, tabelas) {
  // Vários selos de uma vez: selo([2, 'F10'], tabelas)
  if (Array.isArray(numero)) return numero.map((n) => selo(n, tabelas)).join(' ');
  // Itens F1, F2... = coisas que ainda não estão no protótipo (a decidir com o Carlos).
  const item = tabelas?.itensFaltando?.[numero];
  const dica = item
    ? `A decidir com o Carlos (${numero}): ${item.titulo}. ${item.texto}`
    : `A confirmar com o Carlos (ponto ${numero}): ${tabelas?.pendencias?.[numero] || ''}`;
  return `<a class="selo" href="#/pendencias" title="${esc(dica)}">⚠ A confirmar</a>`;
}

/** Botão de "voltar para a lista". */
export function linkVoltar(href, texto = '← Voltar') {
  return `<a class="btn" href="${href}">${esc(texto)}</a>`;
}

/**
 * Monta uma tabela HTML.
 * @param colunas  [{ rotulo, valor: (registro) => html, classe }]
 * @param registros lista de objetos
 * @param opcoes   { href: (r) => link da linha, classeLinha: (r) => classe CSS, vazio: texto, rodape: html }
 */
export function tabelaHtml(colunas, registros, opcoes = {}) {
  if (!registros.length) {
    return `<div class="vazio">${esc(opcoes.vazio || 'Nenhum registro encontrado.')}</div>`;
  }
  const cabecalho = colunas.map((c) => `<th class="${c.classe || ''}">${esc(c.rotulo)}</th>`).join('');
  const linhas = registros.map((r) => {
    const href = opcoes.href ? ` data-href="${opcoes.href(r)}"` : '';
    const classe = opcoes.classeLinha ? opcoes.classeLinha(r) || '' : '';
    const celulas = colunas.map((c) => `<td class="${c.classe || ''}">${c.valor(r)}</td>`).join('');
    return `<tr class="${classe}"${href}>${celulas}</tr>`;
  }).join('');
  return `<div class="tabela-container"><table>
    <thead><tr>${cabecalho}</tr></thead>
    <tbody>${linhas}</tbody>
    ${opcoes.rodape ? `<tfoot>${opcoes.rodape}</tfoot>` : ''}
  </table></div>`;
}

/** Barra de progresso de 0 a 100%. */
export function barraProgresso(percentual) {
  const p = Math.max(0, Math.min(100, percentual || 0));
  return `<div class="progresso" title="${p.toFixed(0)}%"><div style="width:${p}%"></div></div>`;
}

// ---------- Janelas ----------

/**
 * Janela de confirmação (substitui o confirm() do navegador, com visual melhor).
 * Retorna uma Promise que resolve true (confirmou) ou false (cancelou).
 */
export function confirmar({ titulo, mensagem, detalhes = [], textoBotao = 'Excluir' }) {
  return new Promise((resolve) => {
    const fundo = document.createElement('div');
    fundo.className = 'modal-fundo';
    fundo.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true">
        <h3>${esc(titulo)}</h3>
        <p>${esc(mensagem)}</p>
        ${detalhes.length ? `<ul>${detalhes.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
        <div class="modal-acoes">
          <button type="button" class="btn" data-resposta="nao">Cancelar</button>
          <button type="button" class="btn btn-perigo cheio" data-resposta="sim">${esc(textoBotao)}</button>
        </div>
      </div>`;
    const fechar = (resposta) => { fundo.remove(); resolve(resposta); };
    fundo.addEventListener('click', (e) => {
      if (e.target === fundo) fechar(false);
      const botao = e.target.closest('[data-resposta]');
      if (botao) fechar(botao.dataset.resposta === 'sim');
    });
    document.body.appendChild(fundo);
    fundo.querySelector('[data-resposta="nao"]').focus();
  });
}

/** Mensagem rápida no canto da tela (some sozinha). */
export function aviso(mensagem, tipo = 'ok') {
  const el = document.createElement('div');
  el.className = `aviso ${tipo === 'erro' ? 'erro' : ''}`;
  el.textContent = mensagem;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}

// ---------- Regras compartilhadas entre módulos ----------

/** Nome legível de um imóvel: "Apartamento · Rua das Acácias, 120 – Apto 52 – Maringá/PR". */
export function rotuloImovel(imovel, tabelas) {
  if (!imovel) return '(imóvel não encontrado)';
  const tipo = tabelas.grupoImoveis.find((g) => g.codigo === imovel.codigo)?.nome || 'Imóvel';
  const complemento = imovel.complemento ? ` – ${imovel.complemento}` : '';
  return `${tipo} · ${imovel.logradouro}, ${imovel.numero || 's/n'}${complemento} – ${imovel.cidade}/${imovel.uf}`;
}

/**
 * Totais de um contrato de compra e venda.
 * Regra do protótipo: a entrada conta como paga quando a data dela já chegou (ou não foi informada).
 */
export function totaisCompra(contrato) {
  const parcelas = contrato.parcelas || [];
  const entradaPaga = !contrato.entradaData || contrato.entradaData <= hojeISO();
  const entrada = entradaPaga ? Number(contrato.entradaValor || 0) : 0;
  const parcelasPagas = parcelas.filter((p) => p.pago);
  const pago = entrada + parcelasPagas.reduce((soma, p) => soma + Number(p.valor || 0), 0);
  const total = Number(contrato.valorTotal || 0);
  const vencidas = parcelas.filter((p) => !p.pago && p.vencimento < hojeISO());
  return {
    total,
    pago,
    falta: Math.max(total - pago, 0),
    percentual: total ? (pago / total) * 100 : 0,
    qtdParcelas: parcelas.length,
    qtdPagas: parcelasPagas.length,
    qtdVencidas: vencidas.length
  };
}

// ---------- Financeiro: como cada lançamento entra nos resumos ----------

/** Grupo da categoria: 'receita', 'despesa', 'aporte', 'venda' ou 'investimento' (ver src/tabelas.js). */
export function grupoDoLancamento(l, tabelas) {
  return tabelas.grupoCategoria[l.categoria] || (l.tipo === 'Entrada' ? 'receita' : 'despesa');
}

/**
 * Separa os lançamentos para os resumos:
 *   receitas (aluguel recebido, outras entradas) − despesas = RESULTADO OPERACIONAL
 *   aportes do sócio e vendas de imóvel: entram no caixa, mas não são receita do dia a dia
 *   investimentos (parcelas de compra de imóvel): saem do caixa, mas não são custo
 *   SALDO DE CAIXA = todas as entradas − todas as saídas
 */
export function classificarLancamentos(lista, tabelas) {
  const t = { receitas: 0, despesas: 0, aportes: 0, vendas: 0, investimentos: 0, entradas: 0, saidas: 0 };
  const chave = { receita: 'receitas', despesa: 'despesas', aporte: 'aportes', venda: 'vendas', investimento: 'investimentos' };
  for (const l of lista) {
    const valor = Number(l.valor || 0);
    t[chave[grupoDoLancamento(l, tabelas)]] += valor;
    if (l.tipo === 'Entrada') t.entradas += valor; else t.saidas += valor;
  }
  t.resultadoOperacional = t.receitas - t.despesas;
  t.saldoCaixa = t.entradas - t.saidas;
  return t;
}

// ---------- Aluguel do mês em atraso ----------

/**
 * Regra: contrato de locação ATIVO, o dia de vencimento deste mês já passou (hoje é depois dele)
 * e não existe lançamento de aluguel (recebido para "Proprietário", pago para "Terceiros")
 * ligado ao contrato com data neste mês -> aluguel atrasado.
 * Só confere o MÊS ATUAL (o financeiro do protótipo é manual e começa em nov/2026).
 * Retorna null (em dia / não se aplica) ou { vencimento: 'aaaa-mm-dd', aReceber: true|false }.
 */
export function aluguelAtrasado(locacao, lancamentos, hoje = hojeISO()) {
  if (locacao.situacao !== 'Ativo' || !locacao.diaVencimento) return null;
  const mes = hoje.slice(0, 7);
  const [ano, m] = mes.split('-').map(Number);
  const ultimoDia = new Date(ano, m, 0).getDate();
  const vencimento = `${mes}-${String(Math.min(Number(locacao.diaVencimento), ultimoDia)).padStart(2, '0')}`;
  if (hoje <= vencimento) return null; // ainda não venceu
  // Contrato precisa estar em vigor no dia do vencimento.
  if ((locacao.dataInicio && locacao.dataInicio > vencimento) || (locacao.dataFim && locacao.dataFim < vencimento)) return null;
  const aReceber = locacao.tipo !== 'Terceiros';
  const categoria = aReceber ? 'Aluguel recebido' : 'Aluguel pago';
  const temLancamento = lancamentos.some((l) => l.contrato === `locacoes:${locacao.id}` && l.categoria === categoria && l.data.startsWith(mes));
  return temLancamento ? null : { vencimento, aReceber };
}

/** Uma locação está "vencendo" se está ativa e termina nos próximos 60 dias. */
export const DIAS_ALERTA_LOCACAO = 60;
export function locacaoVencendo(locacao) {
  if (locacao.situacao !== 'Ativo' || !locacao.dataFim) return false;
  const dias = diasAte(locacao.dataFim);
  return dias >= 0 && dias <= DIAS_ALERTA_LOCACAO;
}

// ---------- Máscara de valores em reais (campos de digitação) ----------
// Funciona como nos apps de banco: o usuário digita só números e os dois últimos
// viram os centavos. Ex.: digita 1 2 3 4 5 6  ->  "1.234,56".

const formatoMascara = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 1234.56 -> "1.234,56" (sem o "R$", que já aparece fixo ao lado do campo). Vazio -> "". */
export function fmtValorMascara(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  return formatoMascara.format(Number(valor));
}

/** "1.234,56" -> 1234.56. Texto vazio -> "" (campo não preenchido). */
export function lerValorMascara(texto) {
  const digitos = String(texto ?? '').replace(/\D/g, '');
  return digitos ? Number(digitos) / 100 : '';
}

/**
 * Reformata o campo enquanto o usuário digita (chamar no evento "input").
 * Retorna o valor numérico já convertido (ex.: 1234.56) ou "" se estiver vazio.
 */
export function aplicarMascaraMoeda(input) {
  // Mantém só os números, tira zeros à esquerda e limita a 13 dígitos (até 99 bilhões).
  const digitos = input.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 13);
  input.value = digitos ? formatoMascara.format(Number(digitos) / 100) : '';
  return lerValorMascara(input.value);
}

// ---------- Máscara de CEP (00000-000) ----------

/** Deixa só números e coloca o hífen: 87000101 -> "87000-101". */
export function aplicarMascaraCep(input) {
  const d = input.value.replace(/\D/g, '').slice(0, 8);
  input.value = d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

// ---------- Máscara de datas dd/mm/aaaa (campos de digitação) ----------
// O calendário nativo do navegador (input type="date") mostra a data no formato do idioma
// do computador (num Chrome em inglês aparece mm/dd/aaaa). Para garantir sempre dd/mm/aaaa,
// os campos de data são de texto com máscara. Internamente a data continua no formato
// ISO "aaaa-mm-dd", que é o padrão de bancos de dados e permite comparar e ordenar datas.

export const ANO_MINIMO = 1900;
export const ANO_MAXIMO = 2100;

/** É uma data ISO completa "aaaa-mm-dd"? */
export const ehDataIso = (valor) => /^\d{4}-\d{2}-\d{2}$/.test(String(valor ?? ''));

/** "2026-12-17" -> "17/12/2026" para colocar dentro do campo. Texto fora do padrão volta como está. */
export function isoParaCampo(valor) {
  if (valor === null || valor === undefined || valor === '') return '';
  if (!ehDataIso(valor)) return String(valor);
  const [ano, mes, dia] = valor.split('-');
  return `${dia}/${mes}/${ano}`;
}

/**
 * "17/12/2026" -> "2026-12-17".
 * Retorna "" se o campo estiver vazio e null se a data estiver incompleta ou não existir
 * (ex.: 31/02/2026, mês 13, ano fora de 1900 a 2100).
 */
export function campoParaIso(texto) {
  const t = String(texto ?? '').trim();
  if (!t) return '';
  const partes = t.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!partes) return null;
  const [, dia, mes, ano] = partes.map(Number);
  if (ano < ANO_MINIMO || ano > ANO_MAXIMO || mes < 1 || mes > 12) return null;
  // new Date "corrige" datas impossíveis (31/02 vira 03/03); se mudou, a data não existe.
  const d = new Date(ano, mes - 1, dia);
  if (d.getFullYear() !== ano || d.getMonth() !== mes - 1 || d.getDate() !== dia) return null;
  return `${partes[3]}-${partes[2]}-${partes[1]}`;
}

/** Coloca as barras enquanto o usuário digita: 1 7 1 2 2 0 2 6 -> "17/12/2026". */
export function aplicarMascaraData(input) {
  const d = input.value.replace(/\D/g, '').slice(0, 8);
  let texto = d.slice(0, 2);
  if (d.length > 2) texto += '/' + d.slice(2, 4);
  if (d.length > 4) texto += '/' + d.slice(4, 8);
  input.value = texto;
}

/**
 * Valor que o formulário guarda enquanto o usuário digita:
 * a data ISO quando está completa e válida; senão, o próprio texto digitado
 * (para não se perder ao redesenhar a tela e para a validação avisar ao salvar).
 */
export function lerCampoData(texto) {
  const iso = campoParaIso(texto);
  return iso === null ? String(texto) : iso;
}

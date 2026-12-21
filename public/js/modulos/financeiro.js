/**
 * MÓDULO: FINANCEIRO (ENTRADAS E SAÍDAS)
 * Lançamentos manuais do que foi pago e recebido (os pagamentos em si são feitos fora do sistema).
 * Telas: lista com filtros + resumo do mês, e resumo por imóvel.
 * ⚠️ Energia e água: quem paga nos imóveis alugados ainda será confirmado (ponto 5).
 */
import { fmtMoeda, fmtData, fmtMes, badge, esc, rotuloImovel, mesAtual, tabelaHtml, selo, classificarLancamentos } from '../util.js';
import { cabecalho } from '../crud.js';
import { imovelDaLocacao } from './locacoes.js';

/**
 * Meses que aparecem na lista de seleção: todos os meses que têm lançamento,
 * mais o mês atual (mesmo sem lançamento), do mais recente para o mais antigo.
 * Ex.: [{ valor: '2026-12', rotulo: 'Dezembro/2026' }, ...]
 */
function mesesDisponiveis(ctx) {
  const meses = new Set(ctx.dados.lancamentos.map((l) => l.data.slice(0, 7)));
  meses.add(mesAtual());
  return [...meses].sort().reverse().map((m) => {
    const texto = fmtMes(m);
    return { valor: m, rotulo: texto[0].toUpperCase() + texto.slice(1) };
  });
}

const soma = (lista) => lista.reduce((s, l) => s + Number(l.valor || 0), 0);
const entradas = (lista) => lista.filter((l) => l.tipo === 'Entrada');
const saidas = (lista) => lista.filter((l) => l.tipo === 'Saída');

/** Abas do financeiro (lançamentos x resumo por imóvel). */
function abas(ativa) {
  return `<div class="abas">
    <a href="#/lancamentos" class="${ativa === 'lista' ? 'ativo' : ''}">Lançamentos e resumo do mês</a>
    <a href="#/resumo-imoveis" class="${ativa === 'resumo' ? 'ativo' : ''}">Resumo por imóvel</a>
  </div>`;
}

/**
 * Quadros do resumo, separando o que é do dia a dia do que só passa pelo caixa:
 *   Receitas operacionais − Despesas = Resultado operacional
 *   Aportes do sócio e venda de imóvel: entram no caixa, mas não são receita
 *   Investimento (parcelas de compra de imóvel): sai do caixa, mas não é despesa
 *   Saldo de caixa = todas as entradas − todas as saídas
 */
export function indicadoresTotais(lista, titulo, tabelas) {
  const t = classificarLancamentos(lista, tabelas);
  const cor = (v) => (v >= 0 ? 'valor-entrada' : 'valor-saida');
  return `${titulo ? `<p class="texto-suave" style="margin:0 0 8px">${esc(titulo)}</p>` : ''}
  <div class="indicadores">
    <div class="indicador"><div class="rotulo">Receitas operacionais</div><div class="valor valor-entrada">${fmtMoeda(t.receitas)}</div><div class="extra">aluguel recebido e outras entradas</div></div>
    <div class="indicador"><div class="rotulo">Despesas</div><div class="valor valor-saida">${fmtMoeda(t.despesas)}</div><div class="extra">sem as parcelas de compra</div></div>
    <div class="indicador"><div class="rotulo">Resultado operacional</div><div class="valor ${cor(t.resultadoOperacional)}">${fmtMoeda(t.resultadoOperacional)}</div><div class="extra">receitas − despesas</div></div>
  </div>
  <div class="indicadores">
    <div class="indicador"><div class="rotulo">Aportes do sócio e venda de imóvel</div><div class="valor">${fmtMoeda(t.aportes + t.vendas)}</div><div class="extra">aporte ${fmtMoeda(t.aportes)} · venda ${fmtMoeda(t.vendas)} (fora do resultado)</div></div>
    <div class="indicador"><div class="rotulo">Investimento em imóveis</div><div class="valor">${fmtMoeda(t.investimentos)}</div><div class="extra">parcelas de compra (fora do resultado)</div></div>
    <div class="indicador"><div class="rotulo">Saldo de caixa</div><div class="valor ${cor(t.saldoCaixa)}">${fmtMoeda(t.saldoCaixa)}</div><div class="extra">todas as entradas − todas as saídas</div></div>
  </div>`;
}

/** Texto do contrato ligado ao lançamento (o campo guarda "colecao:id", ex.: "locacoes:3"). */
function rotuloContrato(valor, ctx) {
  if (!valor) return '';
  const [colecao, id] = valor.split(':');
  const registro = ctx.porId(colecao, id);
  return registro ? ctx.rotuloDe(colecao, registro) : '(contrato excluído)';
}

export default {
  colecao: 'lancamentos',
  titulo: 'Financeiro – entradas e saídas',
  singular: 'lançamento',
  subtitulo: 'Lançamento manual do que foi pago e recebido. No futuro, os comprovantes serão lidos por IA.',
  aceitaLeituraDocumento: true,
  selos: [5, 7], // 5: energia/água · 7: o que é "validar por conta"
  abas,

  rotulo: (r) => `${r.descricao} (${fmtData(r.data)})`,
  busca: (r, ctx) => [r.descricao, r.categoria, r.tipo, r.observacoes, r.imovelId ? rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas) : ''].join(' '),
  ordenar: (a, b) => b.data.localeCompare(a.data) || b.id - a.id,
  classeLinha: () => '',
  novo: () => ({ tipo: 'Saída' }),

  campos: (ctx) => [
    { secao: 'Lançamento', nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrigatorio: true, opcoes: ['Entrada', 'Saída'],
      formatar: (v) => badge(v, v === 'Entrada' ? 'verde' : 'vermelho') },
    { secao: 'Lançamento', nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true, naoFuturo: true,
      ajuda: 'Data em que foi pago ou recebido (não pode ser depois de hoje).' },
    { secao: 'Lançamento', nome: 'valor', rotulo: 'Valor', tipo: 'moeda', obrigatorio: true },
    { secao: 'Lançamento', nome: 'categoria', rotulo: 'Categoria', tipo: 'select', obrigatorio: true, selo: 'F8',
      opcoes: (r) => (r.tipo ? ctx.tabelas.categoriasFinanceiro[r.tipo] : []),
      ajuda: (r) => (r.tipo ? '' : 'Escolha primeiro o tipo (entrada ou saída).') },
    { secao: 'Lançamento', nome: 'descricao', rotulo: 'Descrição', tipo: 'texto', obrigatorio: true, largo: true },
    // Selo do ponto 5 só aparece quando a categoria é energia ou água.
    { secao: 'Lançamento', nome: '_avisoEnergiaAgua', tipo: 'info',
      mostrarSe: (r) => ['Energia', 'Água'].includes(r.categoria),
      texto: () => `${selo(5, ctx.tabelas)} Nos imóveis alugados, ainda não está definido se energia e água são pagas pela empresa ou pelo inquilino.` },
    { secao: 'Lançamento', nome: '_avisoVenda', tipo: 'info',
      mostrarSe: (r) => r.categoria === 'Venda de imóvel',
      texto: () => `${selo(2, ctx.tabelas)} Ainda não está confirmado se a empresa também vende imóveis.` },

    { secao: 'Vínculos (opcionais)', nome: 'imovelId', rotulo: 'Imóvel', tipo: 'ref', ref: 'imoveis', largo: true,
      ajuda: 'Serve para saber quanto cada imóvel rende e custa. Deixe em branco para despesas gerais (ex.: contabilidade).' },
    { secao: 'Vínculos (opcionais)', nome: 'contrato', rotulo: 'Contrato', tipo: 'select', largo: true,
      opcoes: () => [
        ...ctx.dados.locacoes.map((l) => ({ valor: `locacoes:${l.id}`, rotulo: `Locação: ${ctx.rotuloDe('locacoes', l)}` })),
        ...ctx.dados.compras.map((c) => ({ valor: `compras:${c.id}`, rotulo: `Compra e venda: ${ctx.rotuloDe('compras', c)}` }))
      ],
      formatar: (v) => {
        if (!v) return '<span class="texto-suave">—</span>';
        const [colecao, id] = v.split(':');
        return `<a href="#/${colecao}/${id}">${esc(rotuloContrato(v, ctx))}</a>`;
      } },
    // Liga o lançamento a uma parcela do contrato de compra e venda (para a conferência do contrato).
    { secao: 'Vínculos (opcionais)', nome: 'parcelaNumero', rotulo: 'Nº da parcela do contrato', tipo: 'numero', min: 1, passo: 1,
      mostrarSe: (r) => String(r.contrato || '').startsWith('compras:') && ['Parcela de compra de imóvel', 'Venda de imóvel'].includes(r.categoria),
      ajuda: 'Deixe em branco se for a entrada.' },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  colunas: () => [
    { rotulo: 'Data', valor: (r) => fmtData(r.data) },
    { rotulo: 'Tipo', valor: (r) => badge(r.tipo, r.tipo === 'Entrada' ? 'verde' : 'vermelho') },
    { rotulo: 'Descrição', valor: (r, ctx) => `${esc(r.descricao)}${r.contrato ? `<br><span class="texto-suave">${esc(rotuloContrato(r.contrato, ctx))}</span>` : ''}` },
    { rotulo: 'Categoria', valor: (r) => esc(r.categoria) },
    { rotulo: 'Imóvel', valor: (r, ctx) => (r.imovelId ? esc(rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas).split(' – ')[0]) : '<span class="texto-suave">Geral</span>') },
    { rotulo: 'Valor', classe: 'num', valor: (r) => `<span class="${r.tipo === 'Entrada' ? 'valor-entrada' : 'valor-saida'}">${r.tipo === 'Entrada' ? '+' : '−'} ${fmtMoeda(r.valor)}</span>` }
  ],

  filtros: (ctx) => [
    { nome: 'mes', rotulo: 'Mês', opcoes: mesesDisponiveis, rotuloTodos: 'Todos os meses', padrao: mesAtual,
      aplicar: (r, v) => r.data.startsWith(v) },
    { nome: 'tipo', rotulo: 'Tipo', opcoes: ['Entrada', 'Saída'], aplicar: (r, v) => r.tipo === v },
    { nome: 'categoria', rotulo: 'Categoria',
      opcoes: [...ctx.tabelas.categoriasFinanceiro.Entrada, ...ctx.tabelas.categoriasFinanceiro['Saída']],
      aplicar: (r, v) => r.categoria === v },
    { nome: 'imovel', rotulo: 'Imóvel',
      opcoes: [{ valor: 'geral', rotulo: 'Sem imóvel (despesas gerais)' },
        ...ctx.dados.imoveis.map((i) => ({ valor: i.id, rotulo: rotuloImovel(i, ctx.tabelas) }))],
      aplicar: (r, v) => (v === 'geral' ? !r.imovelId : r.imovelId === Number(v)) }
  ],

  // Resumo do mês (respeita os filtros escolhidos).
  topoLista: (registros, ctx, estado) =>
    indicadoresTotais(registros, `Resumo de ${fmtMes(estado.mes)}${estado.tipo || estado.categoria || estado.imovel || estado.busca ? ' (com os filtros aplicados)' : ''}`, ctx.tabelas),

  // O nº da parcela precisa existir no contrato escolhido.
  validar: (r, ctx) => {
    if (!r.parcelaNumero || !String(r.contrato || '').startsWith('compras:')) return [];
    const contrato = ctx.porId('compras', r.contrato.split(':')[1]);
    const qtd = (contrato?.parcelas || []).length;
    return Number(r.parcelaNumero) > qtd ? [`O contrato escolhido tem ${qtd} parcela(s); não existe a parcela ${r.parcelaNumero}.`] : [];
  },

  vinculos: (r, ctx) => {
    const docs = ctx.dados.documentos.filter((d) => d.vinculoTipo === 'lancamentos' && d.vinculoId === r.id).length;
    return docs ? [`${docs} documento(s)`] : [];
  },

  detalheExtra: (r, ctx) => {
    const documentos = ctx.dados.documentos.filter((d) => d.vinculoTipo === 'lancamentos' && d.vinculoId === r.id);
    return `<div class="cartao"><h2><span class="titulo-secao">Documentos / comprovantes <span class="badge">${documentos.length}</span></span>
      <a class="btn btn-pequeno" href="#/documentos/novo?vinculoTipo=lancamentos&vinculoId=${r.id}&tipo=Comprovante%20de%20pagamento">+ Novo</a></h2>
      ${tabelaHtml([
        { rotulo: 'Documento', valor: (d) => esc(d.nome) },
        { rotulo: 'Tipo', valor: (d) => esc(d.tipo) },
        { rotulo: 'Data', valor: (d) => fmtData(d.data) }
      ], documentos, { href: (d) => `#/documentos/${d.id}`, vazio: 'Nenhum comprovante ligado.' })}</div>`;
  }
};

// ============================================================
// Tela "Resumo por imóvel": receita, despesas e resultado de cada imóvel.
// ============================================================

let mesResumo = mesAtual();

export function renderResumoImoveis(ctx, el) {
  const desenhar = () => {
    const lancamentos = ctx.dados.lancamentos.filter((l) => !mesResumo || l.data.startsWith(mesResumo));

    // Uma linha por imóvel + uma linha para despesas/receitas gerais (sem imóvel).
    // Parcela de compra = INVESTIMENTO no imóvel: aparece em coluna própria e não entra no resultado.
    // Aporte do sócio e venda de imóvel também ficam fora do resultado.
    const linha = (id, nome, lista) => {
      const t = classificarLancamentos(lista, ctx.tabelas);
      return { id, nome, qtd: lista.length, receita: t.receitas, despesa: t.despesas, resultado: t.resultadoOperacional,
        investimento: t.investimentos, foraResultado: t.aportes + t.vendas };
    };
    const linhas = ctx.dados.imoveis.map((im) => linha(im.id, rotuloImovel(im, ctx.tabelas), lancamentos.filter((l) => l.imovelId === im.id)));
    linhas.push(linha(null, 'Sem imóvel (gerais: contabilidade, aporte do sócio, aluguel pago de terceiros etc.)', lancamentos.filter((l) => !l.imovelId)));
    const total = linha(null, 'Total', lancamentos);

    el.innerHTML = `
      ${cabecalho({ titulo: 'Financeiro – resumo por imóvel', subtitulo: 'Quanto cada imóvel rendeu e custou no período.', selos: [5, 7], ctx,
        acoes: '<a class="btn btn-primario" href="#/lancamentos/novo">+ Novo lançamento</a>' })}
      ${abas('resumo')}
      <div class="filtros">
        <label>Mês<select id="mes-resumo">
          <option value="">Todos os meses</option>
          ${mesesDisponiveis(ctx).map((m) => `<option value="${esc(m.valor)}" ${m.valor === mesResumo ? 'selected' : ''}>${esc(m.rotulo)}</option>`).join('')}
        </select></label>
      </div>
      ${indicadoresTotais(lancamentos, `Período: ${fmtMes(mesResumo)}`, ctx.tabelas)}
      ${tabelaHtml([
        { rotulo: 'Imóvel', valor: (l) => (l.id ? `<a href="#/imoveis/${l.id}">${esc(l.nome)}</a>` : `<em>${esc(l.nome)}</em>`) },
        { rotulo: 'Lançamentos', valor: (l) => l.qtd, classe: 'num' },
        { rotulo: 'Receita', valor: (l) => `<span class="valor-entrada">${fmtMoeda(l.receita)}</span>`, classe: 'num' },
        { rotulo: 'Despesas', valor: (l) => `<span class="valor-saida">${fmtMoeda(l.despesa)}</span>`, classe: 'num' },
        { rotulo: 'Resultado', valor: (l) => `<strong class="${l.resultado >= 0 ? 'valor-entrada' : 'valor-saida'}">${fmtMoeda(l.resultado)}</strong>`, classe: 'num' },
        { rotulo: 'Investimento (parcelas de compra)', valor: (l) => (l.investimento ? fmtMoeda(l.investimento) : '<span class="texto-suave">—</span>'), classe: 'num' },
        { rotulo: 'Aporte / venda de imóvel', valor: (l) => (l.foraResultado ? fmtMoeda(l.foraResultado) : '<span class="texto-suave">—</span>'), classe: 'num' }
      ], linhas, {
        rodape: `<tr><td>Total</td><td class="num">${total.qtd}</td><td class="num">${fmtMoeda(total.receita)}</td><td class="num">${fmtMoeda(total.despesa)}</td>
          <td class="num">${fmtMoeda(total.resultado)}</td><td class="num">${fmtMoeda(total.investimento)}</td><td class="num">${fmtMoeda(total.foraResultado)}</td></tr>`
      })}
      <p class="texto-suave">Resultado = receita − despesas. Parcelas de compra são investimento no imóvel e aparecem à parte, sem descontar do resultado.
        Aporte do sócio e venda de imóvel também ficam fora do resultado. Os aluguéis pagos de imóveis de terceiros que não estão no cadastro entram na linha "Sem imóvel".</p>`;

    el.querySelector('#mes-resumo').addEventListener('change', (e) => { mesResumo = e.target.value; desenhar(); });
  };
  desenhar();
}

// Usado no painel inicial.
export { soma, entradas, saidas, imovelDaLocacao };

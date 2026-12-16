/**
 * PAINEL INICIAL (DASHBOARD)
 * Visão geral: quantidades, imóveis por situação, contratos vencendo,
 * compras com saldo a pagar e o resultado financeiro do mês.
 */
import { fmtMoeda, fmtData, fmtMes, badge, esc, rotuloImovel, mesAtual, diasAte, totaisCompra,
  barraProgresso, tabelaHtml, locacaoVencendo, DIAS_ALERTA_LOCACAO } from '../util.js';
import { cabecalho } from '../crud.js';
import { soma, entradas, saidas, imovelDaLocacao } from './financeiro.js';
import { corSituacaoImovel } from './imoveis.js';

export function renderPainel(ctx, el) {
  const { imoveis, moveis, locacoes, compras, lancamentos, manutencoes } = ctx.dados;
  const mes = mesAtual();

  // --- Números do mês ---
  const doMes = lancamentos.filter((l) => l.data.startsWith(mes));
  const totalEntradas = soma(entradas(doMes));
  const totalSaidas = soma(saidas(doMes));

  // --- Imóveis por situação ---
  const porSituacao = ctx.tabelas.situacoesImovel.map((s) => ({ situacao: s, qtd: imoveis.filter((i) => i.situacao === s).length }));
  const maior = Math.max(1, ...porSituacao.map((s) => s.qtd));

  // --- Alertas ---
  const vencendo = locacoes.filter(locacaoVencendo).sort((a, b) => a.dataFim.localeCompare(b.dataFim));
  const comSaldo = compras.filter((c) => totaisCompra(c).falta > 0);
  const totalAPagar = comSaldo.filter((c) => c.tipo === 'Compra').reduce((s, c) => s + totaisCompra(c).falta, 0);
  const manutPendentes = manutencoes.filter((m) => m.situacao === 'Pendente').length;

  el.innerHTML = `
    ${cabecalho({ titulo: 'Painel', subtitulo: `Visão geral do patrimônio · mês de referência: ${fmtMes(mes)}`, ctx })}

    <div class="indicadores">
      <a class="indicador" href="#/imoveis"><div class="rotulo">Bens imóveis</div><div class="valor">${imoveis.length}</div>
        <div class="extra">${imoveis.filter((i) => i.situacao !== 'Vendido').length} no patrimônio</div></a>
      <a class="indicador" href="#/moveis"><div class="rotulo">Bens móveis</div><div class="valor">${moveis.length}</div>
        <div class="extra">${moveis.filter((m) => m.situacao === 'Ativo').length} ativos</div></a>
      <a class="indicador" href="#/lancamentos"><div class="rotulo">Entradas do mês</div><div class="valor valor-entrada">${fmtMoeda(totalEntradas)}</div></a>
      <a class="indicador" href="#/lancamentos"><div class="rotulo">Saídas do mês</div><div class="valor valor-saida">${fmtMoeda(totalSaidas)}</div></a>
      <a class="indicador" href="#/lancamentos"><div class="rotulo">Saldo do mês</div>
        <div class="valor ${totalEntradas - totalSaidas >= 0 ? 'valor-entrada' : 'valor-saida'}">${fmtMoeda(totalEntradas - totalSaidas)}</div></a>
    </div>

    <div class="painel-colunas">
      <div class="cartao">
        <h2>Imóveis por situação</h2>
        <div class="barras">
          ${porSituacao.map((s) => `<div class="barra-linha">
            <span>${badge(s.situacao, corSituacaoImovel[s.situacao])}</span>
            <div class="barra-fundo"><div style="width:${(s.qtd / maior) * 100}%"></div></div>
            <strong class="num">${s.qtd}</strong></div>`).join('')}
        </div>
      </div>

      <div class="cartao">
        <h2>Atenção</h2>
        <ul style="margin:0;padding-left:18px;line-height:1.9">
          <li><a href="#/locacoes">${vencendo.length} contrato(s) de locação</a> vencendo em até ${DIAS_ALERTA_LOCACAO} dias</li>
          <li><a href="#/compras">${comSaldo.length} contrato(s) de compra e venda</a> com saldo em aberto
            (${fmtMoeda(totalAPagar)} a pagar em compras)</li>
          <li><a href="#/manutencoes">${manutPendentes} manutenção(ões)</a> pendente(s)</li>
          <li><a href="#/pendencias">${Object.keys(ctx.tabelas.pendencias).length} pontos</a> a confirmar com o Carlos</li>
        </ul>
      </div>
    </div>

    <div class="cartao">
      <h2>Contratos de locação vencendo (próximos ${DIAS_ALERTA_LOCACAO} dias)</h2>
      ${tabelaHtml([
        { rotulo: 'Tipo', valor: (l) => esc(l.tipo) },
        { rotulo: 'Imóvel', valor: (l) => esc(imovelDaLocacao(l, ctx)) },
        { rotulo: 'Outra parte', valor: (l) => esc(l.parteNome) },
        { rotulo: 'Aluguel', valor: (l) => fmtMoeda(l.valorAluguel), classe: 'num' },
        { rotulo: 'Termina em', valor: (l) => `${fmtData(l.dataFim)} ${badge(`${diasAte(l.dataFim)} dia(s)`, 'amarelo')}` }
      ], vencendo, { href: (l) => `#/locacoes/${l.id}`, vazio: 'Nenhum contrato vencendo nos próximos 60 dias.' })}
    </div>

    <div class="cartao">
      <h2>Compras e vendas com saldo a quitar</h2>
      ${tabelaHtml([
        { rotulo: 'Tipo', valor: (c) => badge(c.tipo, c.tipo === 'Compra' ? 'azul' : 'roxo') },
        { rotulo: 'Imóvel', valor: (c) => esc(rotuloImovel(ctx.porId('imoveis', c.imovelId), ctx.tabelas)) },
        { rotulo: 'Pago', valor: (c) => barraProgresso(totaisCompra(c).percentual) },
        { rotulo: 'Falta', valor: (c) => `<strong>${fmtMoeda(totaisCompra(c).falta)}</strong>`, classe: 'num' },
        { rotulo: 'Parcelas', valor: (c) => { const t = totaisCompra(c); return `${t.qtdPagas}/${t.qtdParcelas}${t.qtdVencidas ? ` ${badge(`${t.qtdVencidas} vencida(s)`, 'vermelho')}` : ''}`; } },
        { rotulo: 'Escritura', valor: (c) => badge(c.situacaoEscritura, 'amarelo') }
      ], comSaldo, { href: (c) => `#/compras/${c.id}`, vazio: 'Nenhum contrato com saldo em aberto.' })}
    </div>`;
}

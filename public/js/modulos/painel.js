/**
 * PAINEL INICIAL (DASHBOARD)
 * Visão geral: quantidades, resultado financeiro do mês, imóveis por situação ao lado do
 * quadro "Atenção" (o que precisa de ação, por prioridade), contratos vencendo e compras com saldo.
 */
import { fmtMoeda, fmtData, fmtMes, badge, esc, rotuloImovel, mesAtual, diasAte, totaisCompra,
  barraProgresso, tabelaHtml, locacaoVencendo, DIAS_ALERTA_LOCACAO, aluguelAtrasado } from '../util.js';
import { cabecalho } from '../crud.js';
import { imovelDaLocacao, indicadoresTotais } from './financeiro.js';
import { corSituacaoImovel } from './imoveis.js';

export function renderPainel(ctx, el) {
  const { imoveis, moveis, locacoes, compras, lancamentos, manutencoes } = ctx.dados;
  const mes = mesAtual();

  // --- Números do mês ---
  const doMes = lancamentos.filter((l) => l.data.startsWith(mes));

  // --- Imóveis por situação ---
  const porSituacao = ctx.tabelas.situacoesImovel.map((s) => ({ situacao: s, qtd: imoveis.filter((i) => i.situacao === s).length }));
  const maior = Math.max(1, ...porSituacao.map((s) => s.qtd));

  // --- Resumo do patrimônio (embaixo das barras): só o que ainda é da empresa (sem os vendidos) ---
  const noPatrimonio = imoveis.filter((i) => i.situacao !== 'Vendido');
  const urbanos = noPatrimonio.filter((i) => i.localizacao === 'Urbano').length;
  const rurais = noPatrimonio.filter((i) => i.localizacao === 'Rural').length;
  const valorImoveis = noPatrimonio.reduce((s, i) => s + Number(i.valorAquisicao || 0), 0);
  const locacoesAtivas = locacoes.filter((l) => l.situacao === 'Ativo');
  const aluguelReceber = locacoesAtivas.filter((l) => l.tipo !== 'Terceiros').reduce((s, l) => s + Number(l.valorAluguel || 0), 0);
  const aluguelPagar = locacoesAtivas.filter((l) => l.tipo === 'Terceiros').reduce((s, l) => s + Number(l.valorAluguel || 0), 0);
  const moveisAtivos = moveis.filter((m) => m.situacao === 'Ativo');
  const valorMoveis = moveisAtivos.reduce((s, m) => s + Number(m.valorAquisicao || 0), 0);

  // --- Alertas ---
  const vencendo = locacoes.filter(locacaoVencendo).sort((a, b) => a.dataFim.localeCompare(b.dataFim));
  const comSaldo = compras.filter((c) => totaisCompra(c).falta > 0);
  const totalAPagar = comSaldo.filter((c) => c.tipo === 'Compra').reduce((s, c) => s + totaisCompra(c).falta, 0);
  const manutAbertas = manutencoes.filter((m) => m.situacao !== 'Concluída');
  const manutPendentes = manutAbertas.filter((m) => m.situacao === 'Pendente').length;
  const manutAndamento = manutAbertas.length - manutPendentes;
  // Aluguel do mês: vencido e sem lançamento (regra em util.js -> aluguelAtrasado).
  const atrasados = locacoes.map((l) => ({ l, atraso: aluguelAtrasado(l, lancamentos) })).filter((x) => x.atraso);
  const aReceber = atrasados.filter((x) => x.atraso.aReceber);
  const aPagar = atrasados.filter((x) => !x.atraso.aReceber);
  const totalAtraso = (lista) => fmtMoeda(lista.reduce((s, x) => s + Number(x.l.valorAluguel || 0), 0));
  const qtdPerguntas = Object.keys(ctx.tabelas.pendencias).length;
  const qtdItens = Object.keys(ctx.tabelas.itensFaltando).length;
  const nomesImoveis = (lista) => lista.map((x) => esc(imovelDaLocacao(x.l, ctx).split(' · ')[0])).join(', ');
  const parcelasVencidas = comSaldo.reduce((s, c) => s + totaisCompra(c).qtdVencidas, 0);
  const proximoVencimento = vencendo[0];

  // --- Quadro "Atenção": uma linha por assunto, no mesmo formato das outras tabelas do painel ---
  // prioridade: 1 = urgente (vermelho), 2 = atenção (amarelo), 3 = acompanhar (azul), 4 = informativo (cinza).
  // Linhas sem ocorrência aparecem como "Em dia" no fim da lista.
  const PRIORIDADE = {
    1: badge('Urgente', 'vermelho'), 2: badge('Atenção', 'amarelo'), 3: badge('Acompanhar', 'azul'), 4: badge('Informativo', 'cinza')
  };
  const itensAtencao = [
    { prioridade: 1, qtd: aReceber.length, assunto: 'Aluguel a receber em atraso', href: '#/locacoes?aluguel=atrasado',
      detalhe: aReceber.length ? nomesImoveis(aReceber) : 'Nenhum aluguel a receber em atraso',
      valor: aReceber.length ? `${totalAtraso(aReceber)}<br><span class="texto-suave">a receber</span>` : '' },
    { prioridade: 1, qtd: aPagar.length, assunto: 'Aluguel a pagar em atraso', href: '#/locacoes?aluguel=atrasado',
      detalhe: aPagar.length ? nomesImoveis(aPagar) : 'Nenhum aluguel a pagar em atraso',
      valor: aPagar.length ? `${totalAtraso(aPagar)}<br><span class="texto-suave">a pagar</span>` : '' },
    { prioridade: 2, qtd: vencendo.length, assunto: `Contrato de locação vencendo (${DIAS_ALERTA_LOCACAO} dias)`, href: '#/locacoes?prazo=vencendo',
      detalhe: proximoVencimento
        ? `Próximo: ${esc(imovelDaLocacao(proximoVencimento, ctx).split(' · ')[0])} em ${fmtData(proximoVencimento.dataFim)} (${diasAte(proximoVencimento.dataFim)} dias)`
        : 'Nenhum contrato vencendo', valor: '' },
    { prioridade: 2, qtd: comSaldo.length, assunto: 'Compra e venda com saldo em aberto', href: '#/compras?saldo=aberto',
      detalhe: comSaldo.length
        ? `${comSaldo.map((c) => `${esc(c.tipo)}: ${esc(rotuloImovel(ctx.porId('imoveis', c.imovelId), ctx.tabelas).split(' · ')[0])}`).join(', ')}${parcelasVencidas ? ` · <span class="valor-saida">${parcelasVencidas} parcela(s) vencida(s)</span>` : ''}`
        : 'Nenhum saldo em aberto',
      valor: comSaldo.length ? `${fmtMoeda(totalAPagar)}<br><span class="texto-suave">a pagar em compras</span>` : '' },
    { prioridade: 3, qtd: manutAbertas.length, assunto: 'Manutenção em aberto', href: '#/manutencoes?situacao=aberto',
      detalhe: manutAbertas.length ? `${manutPendentes} pendente(s) · ${manutAndamento} em andamento` : 'Nenhuma manutenção em aberto',
      valor: manutAbertas.length ? `${fmtMoeda(manutAbertas.reduce((s, m) => s + Number(m.valor || 0), 0))}<br><span class="texto-suave">orçado</span>` : '' },
    { prioridade: 4, qtd: qtdPerguntas + qtdItens, assunto: 'A decidir com o Carlos', href: '#/pendencias',
      detalhe: `${qtdPerguntas} pergunta(s) em aberto + ${qtdItens} item(ns) que podem estar faltando`, valor: '' }
  ];
  // Primeiro o que tem ocorrência (por prioridade); depois o que está em dia.
  itensAtencao.sort((a, b) => (b.qtd > 0) - (a.qtd > 0) || a.prioridade - b.prioridade);

  el.innerHTML = `
    ${cabecalho({ titulo: 'Painel', subtitulo: `Visão geral do patrimônio · mês de referência: ${fmtMes(mes)}`, ctx })}

    <div class="indicadores">
      <a class="indicador" href="#/imoveis"><div class="rotulo">Bens imóveis</div><div class="valor">${imoveis.length}</div>
        <div class="extra">${imoveis.filter((i) => i.situacao !== 'Vendido').length} no patrimônio</div></a>
      <a class="indicador" href="#/moveis"><div class="rotulo">Bens móveis</div><div class="valor">${moveis.length}</div>
        <div class="extra">${moveis.filter((m) => m.situacao === 'Ativo').length} ativos</div></a>
    </div>

    <h2 style="margin:18px 0 8px;font-size:16px">Financeiro de ${fmtMes(mes)} <a class="btn btn-pequeno" href="#/lancamentos">Ver lançamentos</a></h2>
    ${indicadoresTotais(doMes, '', ctx.tabelas)}

    <div class="painel-colunas">
      <div class="cartao cartao-imoveis-situacao">
        <h2>Imóveis por situação</h2>
        <div class="barras">
          ${porSituacao.map((s) => `<div class="barra-linha">
            <span>${badge(s.situacao, corSituacaoImovel[s.situacao])}</span>
            <div class="barra-fundo"><div style="width:${(s.qtd / maior) * 100}%"></div></div>
            <strong class="num">${s.qtd}</strong></div>`).join('')}
        </div>

        <h3 class="titulo-resumo">Resumo do patrimônio <span class="texto-suave">(sem os vendidos)</span></h3>
        <dl class="resumo-patrimonio">
          <div><dt>Imóveis no patrimônio</dt>
            <dd><a href="#/imoveis">${noPatrimonio.length}</a> <span class="texto-suave">· ${urbanos} urbano(s) · ${rurais} rural(is)</span></dd></div>
          <div><dt>Valor de aquisição dos imóveis</dt><dd>${fmtMoeda(valorImoveis)}</dd></div>
          <div><dt>Aluguéis por mês (contratos ativos)</dt>
            <dd><span class="valor-entrada">${fmtMoeda(aluguelReceber)} a receber</span>
              ${aluguelPagar ? `<br><span class="valor-saida">${fmtMoeda(aluguelPagar)} a pagar</span>` : ''}</dd></div>
          <div><dt>Bens móveis (veículos)</dt>
            <dd><a href="#/moveis">${moveisAtivos.length} ativo(s)</a> <span class="texto-suave">· ${moveis.length - moveisAtivos.length} vendido(s)</span>
              <br><span class="texto-suave">${fmtMoeda(valorMoveis)} de valor de aquisição</span></dd></div>
        </dl>
      </div>

      <!-- Quadro "Atenção": metade da largura, ao lado de "Imóveis por situação" (que tem o resumo do patrimônio embaixo).
           O detalhe fica embaixo do assunto (letra menor) para caber sem apertar. -->
      <div class="cartao cartao-atencao">
        <h2>Atenção</h2>
        ${tabelaHtml([
          { rotulo: 'Prioridade', valor: (a) => (a.qtd ? PRIORIDADE[a.prioridade] : badge('Em dia', 'verde')) },
          { rotulo: 'Assunto', valor: (a) => `<strong>${esc(a.assunto)}</strong><div class="detalhe-atencao">${a.detalhe}</div>` },
          { rotulo: 'Qtd.', valor: (a) => `<span class="qtd-atencao">${a.qtd}</span>`, classe: 'num' },
          { rotulo: 'Valor', valor: (a) => a.valor || '<span class="texto-suave">—</span>', classe: 'num' },
          { rotulo: '', valor: (a) => `<a href="${a.href}">Ver →</a>`, classe: 'num' }
        ], itensAtencao, { href: (a) => a.href, classeLinha: (a) => (a.qtd ? `atencao-${a.prioridade}` : 'atencao-em-dia') })}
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

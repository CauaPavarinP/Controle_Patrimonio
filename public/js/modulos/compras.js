/**
 * MÓDULO: CONTRATOS DE COMPRA E VENDA
 * Contrato particular feito antes da escritura (enquanto se resolve inventário ou regularização).
 * Mostra claramente quanto já foi pago e quanto falta.
 * ⚠️ O tipo "Venda" depende da confirmação de que a empresa também vende (ponto 2).
 */
import { fmtMoeda, fmtData, fmtMes, badge, esc, rotuloImovel, totaisCompra, barraProgresso, hojeISO, confirmar, aviso } from '../util.js';
import { secaoRelacionada } from '../crud.js';
import { api } from '../api.js';

const ehVenda = (r) => r.tipo === 'Venda';
const CATEGORIAS_CONTRATO = ['Parcela de compra de imóvel', 'Venda de imóvel'];

/** Lançamento do Financeiro ligado a uma parcela (pelo contrato + nº da parcela). */
const lancamentoDaParcela = (ctx, compraId, numero) => ctx.dados.lancamentos.find(
  (l) => l.contrato === `compras:${compraId}` && Number(l.parcelaNumero) === Number(numero));

/** Endereço do formulário de lançamento já preenchido com os dados da parcela. */
function linkLancamentoParcela(r, p) {
  const venda = ehVenda(r);
  const dados = new URLSearchParams({
    contrato: `compras:${r.id}`, imovelId: r.imovelId, parcelaNumero: p.numero,
    tipo: venda ? 'Entrada' : 'Saída',
    categoria: venda ? 'Venda de imóvel' : 'Parcela de compra de imóvel',
    valor: p.valor, data: p.dataPagamento || hojeISO(),
    descricao: `Parcela ${p.numero}/${r.parcelas.length} – ${venda ? 'venda' : 'compra'} (contrato nº ${r.id})`
  });
  return `#/lancamentos/novo?${dados.toString()}`;
}

/**
 * Conferência parcelas pagas x lançamentos do Financeiro.
 * Só considera o período que tem lançamentos (o financeiro do protótipo começa no mês do
 * primeiro lançamento); parcelas pagas antes disso não são conferidas.
 */
function conferenciaFinanceiro(r, ctx) {
  const todos = ctx.dados.lancamentos;
  if (!todos.length) return null;
  const inicio = todos.map((l) => l.data).sort()[0].slice(0, 7);
  const dataRef = (p) => p.dataPagamento || p.vencimento || '';
  const pagas = (r.parcelas || []).filter((p) => p.pago && dataRef(p).slice(0, 7) >= inicio);
  const entradaNoPeriodo = r.entradaValor && r.entradaData && r.entradaData.slice(0, 7) >= inicio && r.entradaData <= hojeISO();
  const lancamentos = todos.filter((l) => l.contrato === `compras:${r.id}` && CATEGORIAS_CONTRATO.includes(l.categoria));
  const semLancamento = pagas.filter((p) => !lancamentoDaParcela(ctx, r.id, p.numero));
  const lancSemParcelaPaga = lancamentos.filter((l) => l.parcelaNumero
    && !(r.parcelas || []).some((p) => p.numero === Number(l.parcelaNumero) && p.pago));
  const qtdPagos = pagas.length + (entradaNoPeriodo ? 1 : 0);
  return { inicio, qtdPagos, qtdLancamentos: lancamentos.length, semLancamento, lancSemParcelaPaga,
    confere: qtdPagos === lancamentos.length && !semLancamento.length && !lancSemParcelaPaga.length };
}

/** Pergunta se quer criar o lançamento da parcela. Retorna o endereço do formulário ou null. */
async function oferecerLancamento(r, parcelas) {
  if (!parcelas.length) return null;
  const p = parcelas[0];
  const ok = await confirmar({
    titulo: 'Criar o lançamento no Financeiro também?',
    mensagem: parcelas.length === 1
      ? `A parcela ${p.numero} (${fmtMoeda(p.valor)}) foi marcada como ${ehVenda(r) ? 'recebida' : 'paga'}. O lançamento abre já preenchido (data, valor, imóvel, contrato e categoria) para você conferir e salvar.`
      : `${parcelas.length} parcelas foram marcadas como pagas. Criar agora o lançamento da parcela ${p.numero}? As outras aparecem no aviso de conferência do contrato.`,
    textoBotao: 'Criar lançamento'
  });
  return ok ? linkLancamentoParcela(r, p) : null;
}

export default {
  colecao: 'compras',
  titulo: 'Contratos de compra e venda',
  singular: 'contrato de compra e venda',
  subtitulo: 'Contratos particulares feitos antes da escritura (inventário, regularização do terreno etc.).',
  selos: [2],
  aceitaLeituraDocumento: true,

  rotulo: (r, ctx) => `${r.tipo} – ${rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas).split(' – ')[0]} – ${r.parteNome}`,
  busca: (r, ctx) => [r.tipo, r.parteNome, r.parteDocumento, rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas), r.situacaoEscritura].join(' '),
  ordenar: (a, b) => totaisCompra(b).falta - totaisCompra(a).falta,
  novo: () => ({ tipo: 'Compra', situacaoEscritura: 'Pendente – outros', parcelas: [] }),

  campos: (ctx) => [
    { secao: 'Contrato', nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrigatorio: true, opcoes: ['Compra', 'Venda'], selo: 2 },
    { secao: 'Contrato', nome: 'dataContrato', rotulo: 'Data do contrato', tipo: 'data', naoFuturo: true },
    { secao: 'Contrato', nome: 'situacaoEscritura', rotulo: 'Situação da escritura', tipo: 'select', obrigatorio: true,
      opcoes: ctx.tabelas.situacoesEscritura },
    { secao: 'Contrato', nome: 'imovelId', rotulo: 'Imóvel', tipo: 'ref', ref: 'imoveis', obrigatorio: true, largo: true,
      ajuda: 'Escolha do cadastro de imóveis. Se for uma compra nova, cadastre o imóvel antes (situação "Em aquisição").' },

    { secao: 'Outra parte', nome: 'parteNome', tipo: 'texto', obrigatorio: true,
      rotulo: (r) => (ehVenda(r) ? 'Comprador – nome' : 'Vendedor – nome') },
    { secao: 'Outra parte', nome: 'parteDocumento', rotulo: 'CPF/CNPJ', tipo: 'texto' },

    { secao: 'Valores', nome: 'valorTotal', rotulo: 'Valor total', tipo: 'moeda', obrigatorio: true, atualizaConferencia: true },
    { secao: 'Valores', nome: 'entradaValor', rotulo: 'Entrada – valor', tipo: 'moeda', positivo: true, atualizaConferencia: true },
    { secao: 'Valores', nome: 'entradaData', rotulo: 'Entrada – data', tipo: 'data' },

    { secao: 'Saldo a quitar (parcelas)', nome: 'parcelas', rotulo: 'Parcelas', tipo: 'parcelas',
      ajuda: 'Marque "Paga?" conforme as parcelas forem quitadas.' },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  validar: (r) => {
    const erros = [];
    if (r.entradaValor && r.valorTotal && Number(r.entradaValor) > Number(r.valorTotal)) erros.push('A entrada não pode ser maior que o valor total.');
    if (r.entradaValor && !r.entradaData) erros.push('Informe a data da entrada.');
    if (r.entradaData && r.dataContrato && r.entradaData < r.dataContrato) erros.push('A data da entrada não pode ser anterior à data do contrato.');
    return erros;
  },

  // Depois de salvar: se alguma parcela passou a "paga", oferece criar o lançamento.
  aposSalvar: async (salvo, original, ctx) => {
    const antes = new Set((original?.parcelas || []).filter((p) => p.pago).map((p) => p.vencimento));
    const novas = (salvo.parcelas || []).filter((p) => p.pago && !antes.has(p.vencimento) && !lancamentoDaParcela(ctx, salvo.id, p.numero));
    return oferecerLancamento(salvo, novas);
  },

  // Botão "Marcar como paga" de cada parcela no detalhe.
  aoMontarDetalhe: (el, r) => {
    el.querySelectorAll('[data-pagar-parcela]').forEach((botao) => botao.addEventListener('click', async () => {
      const numero = Number(botao.dataset.pagarParcela);
      const parcelas = r.parcelas.map((p) => (p.numero === numero ? { ...p, pago: true, dataPagamento: hojeISO() } : p));
      try {
        await api.atualizar('compras', r.id, { ...r, parcelas });
      } catch (erro) { aviso(`Não foi possível salvar: ${erro.message}`, 'erro'); return; }
      aviso(`Parcela ${numero} marcada como ${ehVenda(r) ? 'recebida' : 'paga'}.`);
      const destino = await oferecerLancamento({ ...r, parcelas }, parcelas.filter((p) => p.numero === numero));
      if (destino) location.hash = destino;
      else window.dispatchEvent(new HashChangeEvent('hashchange')); // redesenha o detalhe
    }));
  },

  colunas: () => [
    { rotulo: 'Tipo', valor: (r) => badge(r.tipo, r.tipo === 'Compra' ? 'azul' : 'roxo') },
    { rotulo: 'Imóvel', valor: (r, ctx) => esc(rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas)) },
    { rotulo: 'Outra parte', valor: (r) => esc(r.parteNome) },
    { rotulo: 'Valor total', valor: (r) => fmtMoeda(r.valorTotal), classe: 'num' },
    { rotulo: 'Pago / recebido', valor: (r) => { const t = totaisCompra(r); return `${fmtMoeda(t.pago)}${barraProgresso(t.percentual)}`; }, classe: 'num' },
    { rotulo: 'Falta', valor: (r) => { const t = totaisCompra(r); return t.falta > 0 ? `<strong>${fmtMoeda(t.falta)}</strong>${t.qtdVencidas ? `<br>${badge(`${t.qtdVencidas} vencida(s)`, 'vermelho')}` : ''}` : badge('Quitado', 'verde'); }, classe: 'num' },
    { rotulo: 'Escritura', valor: (r) => badge(r.situacaoEscritura, r.situacaoEscritura === 'Escriturado' ? 'verde' : 'amarelo') }
  ],

  filtros: (ctx) => [
    { nome: 'tipo', rotulo: 'Tipo', opcoes: ['Compra', 'Venda'], aplicar: (r, v) => r.tipo === v },
    { nome: 'situacaoEscritura', rotulo: 'Escritura', opcoes: ctx.tabelas.situacoesEscritura, aplicar: (r, v) => r.situacaoEscritura === v },
    { nome: 'saldo', rotulo: 'Saldo', opcoes: [{ valor: 'aberto', rotulo: 'Com saldo a pagar' }, { valor: 'quitado', rotulo: 'Quitado' }],
      aplicar: (r, v) => (v === 'aberto' ? totaisCompra(r).falta > 0 : totaisCompra(r).falta === 0) }
  ],

  vinculos: (r, ctx) => {
    const lanc = ctx.dados.lancamentos.filter((l) => l.contrato === `compras:${r.id}`).length;
    const docs = ctx.dados.documentos.filter((d) => d.vinculoTipo === 'compras' && d.vinculoId === r.id).length;
    return [lanc && `${lanc} lançamento(s) financeiro(s)`, docs && `${docs} documento(s)`].filter(Boolean);
  },

  // Quadro "quanto já foi pago e quanto falta" no topo do detalhe.
  alertaDetalhe: (r) => {
    const t = totaisCompra(r);
    const verbo = ehVenda(r) ? 'recebido' : 'pago';
    return `<div class="cartao">
      <h2>Situação do pagamento</h2>
      <div class="resumo-pagamento">
        <div class="indicador"><div class="rotulo">Valor total</div><div class="valor">${fmtMoeda(t.total)}</div></div>
        <div class="indicador"><div class="rotulo">Já ${verbo}</div><div class="valor valor-entrada">${fmtMoeda(t.pago)}</div><div class="extra">${t.percentual.toFixed(0)}% do total</div></div>
        <div class="indicador"><div class="rotulo">Falta ${ehVenda(r) ? 'receber' : 'pagar'}</div><div class="valor ${t.falta ? 'valor-saida' : 'valor-entrada'}">${fmtMoeda(t.falta)}</div></div>
        <div class="indicador"><div class="rotulo">Parcelas</div><div class="valor">${t.qtdPagas} / ${t.qtdParcelas}</div><div class="extra">${t.qtdVencidas ? `<span class="valor-saida">${t.qtdVencidas} vencida(s) sem pagamento</span>` : 'pagas'}</div></div>
      </div>
      ${barraProgresso(t.percentual)}
    </div>`;
  },

  detalheExtra: (r, ctx) => {
    const hoje = hojeISO();
    const linhasParcelas = [
      // A entrada aparece como primeira linha, para a visão ficar completa.
      ...(r.entradaValor ? [{ id: 'entrada', numero: null, rotulo: 'Entrada', vencimento: r.entradaData, valor: r.entradaValor, pago: !r.entradaData || r.entradaData <= hoje }] : []),
      ...(r.parcelas || []).map((p) => ({ ...p, rotulo: `Parcela ${p.numero}/${r.parcelas.length}` }))
    ];
    const situacaoParcela = (p) => {
      if (p.pago) return badge(ehVenda(r) ? 'Recebida' : 'Paga', 'verde');
      if (p.vencimento && p.vencimento < hoje) return badge('Vencida', 'vermelho');
      return badge('A vencer', 'cinza');
    };
    const lancamentos = ctx.dados.lancamentos.filter((l) => l.contrato === `compras:${r.id}`).sort((a, b) => b.data.localeCompare(a.data));
    const conf = conferenciaFinanceiro(r, ctx);
    const colunaLancamento = (p) => {
      if (!p.numero) return '<span class="texto-suave">—</span>';
      const l = lancamentoDaParcela(ctx, r.id, p.numero);
      if (l) return `<a href="#/lancamentos/${l.id}">${fmtData(l.data)} · ${fmtMoeda(l.valor)}</a>`;
      // Pagamento anterior ao início do Financeiro: não é conferido (não pede lançamento).
      if (p.pago && conf && (p.dataPagamento || p.vencimento || '').slice(0, 7) < conf.inicio) return '<span class="texto-suave">antes do Financeiro</span>';
      if (p.pago) return `<a class="btn btn-pequeno" href="${linkLancamentoParcela(r, p)}">+ Criar lançamento</a>`;
      return `<button type="button" class="btn btn-pequeno" data-pagar-parcela="${p.numero}">✓ Marcar como ${ehVenda(r) ? 'recebida' : 'paga'}</button>`;
    };
    const quadroConferencia = !conf ? '' : conf.confere
      ? `<p class="texto-suave" style="margin:10px 0 0">✓ Conferência com o Financeiro (desde ${fmtMes(conf.inicio)}): ${conf.qtdPagos} pagamento(s) e ${conf.qtdLancamentos} lançamento(s). Confere.
          Pagamentos anteriores a ${fmtMes(conf.inicio)} não são conferidos, porque o Financeiro começa nesse mês.</p>`
      : `<div class="alerta" style="margin:10px 0 0"><strong>⚠ Divergência com o Financeiro</strong> (desde ${fmtMes(conf.inicio)}, início dos lançamentos):
          ${conf.qtdPagos} pagamento(s) marcado(s) no contrato e ${conf.qtdLancamentos} lançamento(s) ligado(s).
          ${conf.semLancamento.length ? `<br>Parcela(s) paga(s) sem lançamento: ${conf.semLancamento.map((p) => `nº ${p.numero}`).join(', ')} (use "+ Criar lançamento" na tabela).` : ''}
          ${conf.lancSemParcelaPaga.length ? `<br>Lançamento(s) de parcela que não está marcada como paga: ${conf.lancSemParcelaPaga.map((l) => `<a href="#/lancamentos/${l.id}">parcela ${l.parcelaNumero}</a>`).join(', ')}.` : ''}
          <br><span class="texto-suave">Pagamentos anteriores a ${fmtMes(conf.inicio)} não são conferidos.</span></div>`;
    const documentos = ctx.dados.documentos.filter((d) => d.vinculoTipo === 'compras' && d.vinculoId === r.id);

    return `
      <div class="cartao">
        <h2>Entrada e parcelas <a class="btn btn-pequeno" href="#/compras/${r.id}/editar">✎ Editar parcelas</a></h2>
        <div class="tabela-container"><table>
          <thead><tr><th></th><th>Vencimento</th><th class="num">Valor</th><th>Situação</th><th>Lançamento no Financeiro</th></tr></thead>
          <tbody>${linhasParcelas.map((p) => `<tr><td>${esc(p.rotulo)}</td><td>${fmtData(p.vencimento)}</td><td class="num">${fmtMoeda(p.valor)}</td>
            <td>${situacaoParcela(p)}${p.dataPagamento ? ` <span class="texto-suave">em ${fmtData(p.dataPagamento)}</span>` : ''}</td><td>${colunaLancamento(p)}</td></tr>`).join('')
            || '<tr><td colspan="5" class="vazio">Sem entrada nem parcelas cadastradas.</td></tr>'}</tbody>
        </table></div>
        ${quadroConferencia}
      </div>
      ${secaoRelacionada({
        titulo: 'Lançamentos financeiros ligados a este contrato', colecao: 'lancamentos', registros: lancamentos,
        linkNovo: `#/lancamentos/novo?contrato=compras:${r.id}&imovelId=${r.imovelId}&tipo=${ehVenda(r) ? 'Entrada' : 'Sa%C3%ADda'}&categoria=${ehVenda(r) ? 'Venda%20de%20im%C3%B3vel' : 'Parcela%20de%20compra%20de%20im%C3%B3vel'}`,
        colunas: [
          { rotulo: 'Data', valor: (l) => fmtData(l.data) },
          { rotulo: 'Descrição', valor: (l) => esc(l.descricao) },
          { rotulo: 'Valor', valor: (l) => fmtMoeda(l.valor), classe: 'num' }
        ]
      })}
      ${secaoRelacionada({
        titulo: 'Documentos', colecao: 'documentos', registros: documentos,
        linkNovo: `#/documentos/novo?vinculoTipo=compras&vinculoId=${r.id}&tipo=Contrato%20de%20compra%20e%20venda`,
        colunas: [
          { rotulo: 'Documento', valor: (d) => esc(d.nome) },
          { rotulo: 'Tipo', valor: (d) => esc(d.tipo) },
          { rotulo: 'Data', valor: (d) => fmtData(d.data) }
        ]
      })}`;
  }
};

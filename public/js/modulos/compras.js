/**
 * MÓDULO: CONTRATOS DE COMPRA E VENDA
 * Contrato particular feito antes da escritura (enquanto se resolve inventário ou regularização).
 * Mostra claramente quanto já foi pago e quanto falta.
 * ⚠️ O tipo "Venda" depende da confirmação de que a empresa também vende (ponto 2).
 */
import { fmtMoeda, fmtData, badge, esc, rotuloImovel, totaisCompra, barraProgresso, hojeISO } from '../util.js';
import { secaoRelacionada } from '../crud.js';

const ehVenda = (r) => r.tipo === 'Venda';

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
    { secao: 'Contrato', nome: 'dataContrato', rotulo: 'Data do contrato', tipo: 'data' },
    { secao: 'Contrato', nome: 'situacaoEscritura', rotulo: 'Situação da escritura', tipo: 'select', obrigatorio: true,
      opcoes: ctx.tabelas.situacoesEscritura },
    { secao: 'Contrato', nome: 'imovelId', rotulo: 'Imóvel', tipo: 'ref', ref: 'imoveis', obrigatorio: true, largo: true,
      ajuda: 'Escolha do cadastro de imóveis. Se for uma compra nova, cadastre o imóvel antes (situação "Em aquisição").' },

    { secao: 'Outra parte', nome: 'parteNome', tipo: 'texto', obrigatorio: true,
      rotulo: (r) => (ehVenda(r) ? 'Comprador – nome' : 'Vendedor – nome') },
    { secao: 'Outra parte', nome: 'parteDocumento', rotulo: 'CPF/CNPJ', tipo: 'texto' },

    { secao: 'Valores', nome: 'valorTotal', rotulo: 'Valor total', tipo: 'moeda', obrigatorio: true, atualizaConferencia: true },
    { secao: 'Valores', nome: 'entradaValor', rotulo: 'Entrada – valor', tipo: 'moeda', atualizaConferencia: true },
    { secao: 'Valores', nome: 'entradaData', rotulo: 'Entrada – data', tipo: 'data' },

    { secao: 'Saldo a quitar (parcelas)', nome: 'parcelas', rotulo: 'Parcelas', tipo: 'parcelas',
      ajuda: 'Marque "Paga?" conforme as parcelas forem quitadas.' },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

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
      ...(r.entradaValor ? [{ id: 'entrada', rotulo: 'Entrada', vencimento: r.entradaData, valor: r.entradaValor, pago: !r.entradaData || r.entradaData <= hoje }] : []),
      ...(r.parcelas || []).map((p) => ({ ...p, rotulo: `Parcela ${p.numero}/${r.parcelas.length}` }))
    ];
    const situacaoParcela = (p) => {
      if (p.pago) return badge(ehVenda(r) ? 'Recebida' : 'Paga', 'verde');
      if (p.vencimento && p.vencimento < hoje) return badge('Vencida', 'vermelho');
      return badge('A vencer', 'cinza');
    };
    const lancamentos = ctx.dados.lancamentos.filter((l) => l.contrato === `compras:${r.id}`).sort((a, b) => b.data.localeCompare(a.data));
    const documentos = ctx.dados.documentos.filter((d) => d.vinculoTipo === 'compras' && d.vinculoId === r.id);

    return `
      <div class="cartao">
        <h2>Entrada e parcelas <a class="btn btn-pequeno" href="#/compras/${r.id}/editar">✎ Marcar parcelas pagas</a></h2>
        <div class="tabela-container"><table>
          <thead><tr><th></th><th>Vencimento</th><th class="num">Valor</th><th>Situação</th></tr></thead>
          <tbody>${linhasParcelas.map((p) => `<tr><td>${esc(p.rotulo)}</td><td>${fmtData(p.vencimento)}</td><td class="num">${fmtMoeda(p.valor)}</td><td>${situacaoParcela(p)}</td></tr>`).join('')
            || '<tr><td colspan="4" class="vazio">Sem entrada nem parcelas cadastradas.</td></tr>'}</tbody>
        </table></div>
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

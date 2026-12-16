/**
 * MÓDULO: CONTRATOS DE LOCAÇÃO
 *   Proprietário: a empresa é dona do imóvel e aluga para alguém  -> gera ENTRADA.
 *   Terceiros:    a empresa aluga um imóvel de outra pessoa       -> gera SAÍDA.
 * ⚠️ A interpretação de "Terceiros" ainda será confirmada com o Carlos (ponto 1).
 */
import { fmtMoeda, fmtData, badge, esc, rotuloImovel, diasAte, locacaoVencendo, DIAS_ALERTA_LOCACAO } from '../util.js';
import { secaoRelacionada } from '../crud.js';

const ehTerceiros = (r) => r.tipo === 'Terceiros';
const semCadastro = (r) => ehTerceiros(r) && r.imovelNaoCadastrado;

/** Endereço/imóvel do contrato (do cadastro ou digitado, no caso de terceiros). */
export function imovelDaLocacao(r, ctx) {
  if (semCadastro(r)) return r.enderecoImovel || '(endereço não informado)';
  return rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas);
}

function etiquetaPrazo(r) {
  if (r.situacao !== 'Ativo' || !r.dataFim) return '';
  const dias = diasAte(r.dataFim);
  if (dias < 0) return badge('Prazo vencido', 'vermelho');
  if (locacaoVencendo(r)) return badge(`Vence em ${dias} dia(s)`, 'amarelo');
  return '';
}

export default {
  colecao: 'locacoes',
  titulo: 'Contratos de locação',
  singular: 'contrato de locação',
  subtitulo: `Contratos ativos que terminam nos próximos ${DIAS_ALERTA_LOCACAO} dias aparecem destacados.`,
  selos: [1],
  aceitaLeituraDocumento: true,

  rotulo: (r, ctx) => `Locação ${r.tipo === 'Terceiros' ? '(terceiros)' : '(proprietário)'} – ${r.parteNome} – ${imovelDaLocacao(r, ctx).split(' – ')[0]}`,
  busca: (r, ctx) => [r.tipo, r.parteNome, r.parteDocumento, imovelDaLocacao(r, ctx), r.situacao].join(' '),
  ordenar: (a, b) => (a.situacao === b.situacao ? String(a.dataFim).localeCompare(String(b.dataFim)) : a.situacao.localeCompare(b.situacao)),
  classeLinha: (r) => (locacaoVencendo(r) ? 'linha-alerta' : ''),
  novo: () => ({ tipo: 'Proprietário', situacao: 'Ativo' }),

  campos: () => [
    { secao: 'Contrato', nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrigatorio: true, selo: 1,
      opcoes: [
        { valor: 'Proprietário', rotulo: 'Locação (proprietário) – a empresa aluga para alguém → entrada' },
        { valor: 'Terceiros', rotulo: 'Locação (terceiros) – a empresa aluga de outra pessoa → saída' }
      ],
      formatar: (v) => (v === 'Terceiros'
        ? `${badge('Saída', 'vermelho')} Locação (terceiros): a empresa aluga de outra pessoa`
        : `${badge('Entrada', 'verde')} Locação (proprietário): a empresa aluga para alguém`), largo: true },
    { secao: 'Contrato', nome: 'imovelNaoCadastrado', rotulo: 'O imóvel não está no cadastro de imóveis', tipo: 'checkbox',
      mostrarSe: ehTerceiros, ocultarNoDetalhe: true },
    { secao: 'Contrato', nome: 'imovelId', rotulo: 'Imóvel', tipo: 'ref', ref: 'imoveis', obrigatorio: true, largo: true,
      mostrarSe: (r) => !semCadastro(r),
      filtroRef: (im, r) => r.tipo === 'Terceiros' || im.situacao !== 'Vendido' || im.id === r.imovelId },
    { secao: 'Contrato', nome: 'enderecoImovel', rotulo: 'Endereço do imóvel (não cadastrado)', tipo: 'texto', obrigatorio: true, largo: true,
      mostrarSe: semCadastro, placeholder: 'Rua, número – complemento – bairro – cidade/UF' },
    { secao: 'Contrato', nome: 'situacao', rotulo: 'Situação', tipo: 'select', obrigatorio: true, opcoes: ['Ativo', 'Encerrado'] },

    { secao: 'Outra parte', nome: 'parteNome', obrigatorio: true, tipo: 'texto',
      rotulo: (r) => (ehTerceiros(r) ? 'Locador (dono do imóvel) – nome' : 'Locatário (inquilino) – nome') },
    { secao: 'Outra parte', nome: 'parteDocumento', rotulo: 'CPF/CNPJ', tipo: 'texto' },
    { secao: 'Outra parte', nome: 'parteTelefone', rotulo: 'Telefone', tipo: 'texto' },
    { secao: 'Outra parte', nome: 'parteEmail', rotulo: 'E-mail', tipo: 'email' },

    { secao: 'Valores e prazo', nome: 'valorAluguel', rotulo: 'Valor do aluguel', tipo: 'moeda', obrigatorio: true },
    { secao: 'Valores e prazo', nome: 'diaVencimento', rotulo: 'Dia de vencimento', tipo: 'numero', min: 1, max: 31, passo: 1 },
    { secao: 'Valores e prazo', nome: 'dataInicio', rotulo: 'Data de início', tipo: 'data', obrigatorio: true },
    { secao: 'Valores e prazo', nome: 'dataFim', rotulo: 'Data de fim (prazo)', tipo: 'data', obrigatorio: true },
    { secao: 'Valores e prazo', nome: 'indiceReajuste', rotulo: 'Índice de reajuste (opcional)', tipo: 'texto',
      sugestoes: ['IGP-M', 'IPCA', 'INPC'] },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  validar: (r) => (r.dataInicio && r.dataFim && r.dataFim < r.dataInicio ? ['A data de fim não pode ser anterior à data de início.'] : []),

  colunas: () => [
    { rotulo: 'Tipo', valor: (r) => (r.tipo === 'Terceiros'
      ? `${badge('Terceiros', 'roxo')}<br><span class="texto-suave valor-saida">saída</span>`
      : `${badge('Proprietário', 'azul')}<br><span class="texto-suave valor-entrada">entrada</span>`) },
    { rotulo: 'Imóvel', valor: (r, ctx) => esc(imovelDaLocacao(r, ctx)) },
    { rotulo: 'Outra parte', valor: (r) => esc(r.parteNome) },
    { rotulo: 'Aluguel', valor: (r) => `${fmtMoeda(r.valorAluguel)}<br><span class="texto-suave">dia ${esc(r.diaVencimento || '—')}</span>`, classe: 'num' },
    { rotulo: 'Vigência', valor: (r) => `${fmtData(r.dataInicio)} a ${fmtData(r.dataFim)} ${etiquetaPrazo(r)}` },
    { rotulo: 'Situação', valor: (r) => badge(r.situacao, r.situacao === 'Ativo' ? 'verde' : 'cinza') }
  ],

  filtros: () => [
    { nome: 'tipo', rotulo: 'Tipo', opcoes: ['Proprietário', 'Terceiros'], aplicar: (r, v) => r.tipo === v },
    { nome: 'situacao', rotulo: 'Situação', opcoes: ['Ativo', 'Encerrado'], aplicar: (r, v) => r.situacao === v },
    { nome: 'prazo', rotulo: 'Prazo', opcoes: [{ valor: 'vencendo', rotulo: `Vencendo em ${DIAS_ALERTA_LOCACAO} dias` }],
      aplicar: (r) => locacaoVencendo(r) }
  ],

  alertaDetalhe: (r) => {
    if (r.situacao !== 'Ativo' || !r.dataFim) return '';
    const dias = diasAte(r.dataFim);
    if (dias < 0) return `<div class="alerta">⚠ O prazo deste contrato terminou em ${fmtData(r.dataFim)} e ele ainda está como "Ativo".</div>`;
    if (locacaoVencendo(r)) return `<div class="alerta">⏰ Este contrato termina em <strong>${dias} dia(s)</strong> (${fmtData(r.dataFim)}). Verifique renovação ou encerramento.</div>`;
    return '';
  },

  vinculos: (r, ctx) => {
    const lanc = ctx.dados.lancamentos.filter((l) => l.contrato === `locacoes:${r.id}`).length;
    const docs = ctx.dados.documentos.filter((d) => d.vinculoTipo === 'locacoes' && d.vinculoId === r.id).length;
    return [lanc && `${lanc} lançamento(s) financeiro(s)`, docs && `${docs} documento(s)`].filter(Boolean);
  },

  detalheExtra: (r, ctx) => {
    const lancamentos = ctx.dados.lancamentos.filter((l) => l.contrato === `locacoes:${r.id}`).sort((a, b) => b.data.localeCompare(a.data));
    const documentos = ctx.dados.documentos.filter((d) => d.vinculoTipo === 'locacoes' && d.vinculoId === r.id);
    const total = lancamentos.reduce((s, l) => s + Number(l.valor), 0);
    return `
      ${secaoRelacionada({
        titulo: r.tipo === 'Terceiros' ? 'Aluguéis pagos (lançamentos)' : 'Aluguéis recebidos (lançamentos)',
        colecao: 'lancamentos', registros: lancamentos,
        linkNovo: `#/lancamentos/novo?contrato=locacoes:${r.id}&tipo=${r.tipo === 'Terceiros' ? 'Sa%C3%ADda' : 'Entrada'}&categoria=${r.tipo === 'Terceiros' ? 'Aluguel%20pago' : 'Aluguel%20recebido'}${r.imovelId ? `&imovelId=${r.imovelId}` : ''}&valor=${r.valorAluguel}`,
        colunas: [
          { rotulo: 'Data', valor: (l) => fmtData(l.data) },
          { rotulo: 'Descrição', valor: (l) => esc(l.descricao) },
          { rotulo: 'Valor', valor: (l) => fmtMoeda(l.valor), classe: 'num' }
        ],
        rodape: lancamentos.length ? `<tr><td colspan="2">Total</td><td class="num">${fmtMoeda(total)}</td></tr>` : ''
      })}
      ${secaoRelacionada({
        titulo: 'Documentos', colecao: 'documentos', registros: documentos,
        linkNovo: `#/documentos/novo?vinculoTipo=locacoes&vinculoId=${r.id}&tipo=Contrato%20de%20loca%C3%A7%C3%A3o`,
        colunas: [
          { rotulo: 'Documento', valor: (d) => esc(d.nome) },
          { rotulo: 'Tipo', valor: (d) => esc(d.tipo) },
          { rotulo: 'Data', valor: (d) => fmtData(d.data) }
        ]
      })}`;
  }
};

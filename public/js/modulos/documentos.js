/**
 * MÓDULO: DOCUMENTOS (lista simulada — sem upload real de arquivos)
 * ✓ Confirmado com o Carlos: documentos fiscais e contábeis são só para controle e para
 *   guardar a informação. Não precisa gerar relatório para a contabilidade.
 */
import { fmtData, badge, esc } from '../util.js';

// Com o que um documento pode ser ligado (um vínculo por documento).
const TIPOS_VINCULO = [
  { valor: 'imoveis', rotulo: 'Imóvel' },
  { valor: 'locacoes', rotulo: 'Contrato de locação' },
  { valor: 'compras', rotulo: 'Contrato de compra e venda' },
  { valor: 'lancamentos', rotulo: 'Lançamento financeiro' }
];
const nomeVinculo = (tipo) => TIPOS_VINCULO.find((t) => t.valor === tipo)?.rotulo || 'Sem vínculo';

function descricaoVinculo(r, ctx) {
  if (!r.vinculoTipo) return '<span class="texto-suave">Sem vínculo</span>';
  const registro = ctx.porId(r.vinculoTipo, r.vinculoId);
  if (!registro) return `${esc(nomeVinculo(r.vinculoTipo))}: <em class="texto-suave">(registro excluído)</em>`;
  return `<span class="texto-suave">${esc(nomeVinculo(r.vinculoTipo))}:</span> ${esc(ctx.rotuloDe(r.vinculoTipo, registro))}`;
}

export default {
  colecao: 'documentos',
  titulo: 'Documentos',
  singular: 'documento',
  subtitulo: 'Lista simulada: no protótipo não há envio nem armazenamento real de arquivos.',

  rotulo: (r) => r.nome,
  busca: (r, ctx) => [r.nome, r.tipo, r.vinculoTipo ? ctx.rotuloDe(r.vinculoTipo, ctx.porId(r.vinculoTipo, r.vinculoId)) : ''].join(' '),
  ordenar: (a, b) => String(b.data).localeCompare(String(a.data)),
  novo: () => ({ vinculoTipo: '' }),

  campos: (ctx) => [
    { secao: 'Documento', nome: 'nome', rotulo: 'Nome do documento', tipo: 'texto', obrigatorio: true, largo: true },
    { secao: 'Documento', nome: 'tipo', rotulo: 'Tipo', tipo: 'select', obrigatorio: true, opcoes: ctx.tabelas.tiposDocumento },
    { secao: 'Documento', nome: 'data', rotulo: 'Data', tipo: 'data', naoFuturo: true },
    { secao: 'Documento', nome: '_arquivo', tipo: 'info',
      texto: '📎 Envio do arquivo: não disponível no protótipo. Na versão final, o arquivo será anexado aqui (e, no futuro, lido por IA).' },

    { secao: 'Vínculo', nome: 'vinculoTipo', rotulo: 'Ligado a', tipo: 'select', opcoes: TIPOS_VINCULO, limpar: ['vinculoId'], selo: 'F7',
      formatar: (v) => esc(nomeVinculo(v)) },
    { secao: 'Vínculo', nome: 'vinculoId', tipo: 'ref', obrigatorio: true, largo: true,
      ref: (r) => r.vinculoTipo || null,
      rotulo: (r) => nomeVinculo(r.vinculoTipo),
      mostrarSe: (r) => Boolean(r.vinculoTipo) },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  colunas: () => [
    { rotulo: 'Documento', valor: (r) => `📄 ${esc(r.nome)}` },
    { rotulo: 'Tipo', valor: (r) => badge(r.tipo, ['Documento fiscal', 'Documento contábil'].includes(r.tipo) ? 'roxo' : 'cinza') },
    { rotulo: 'Data', valor: (r) => fmtData(r.data) },
    { rotulo: 'Ligado a', valor: (r, ctx) => descricaoVinculo(r, ctx) }
  ],

  filtros: (ctx) => [
    { nome: 'tipo', rotulo: 'Tipo', opcoes: ctx.tabelas.tiposDocumento, aplicar: (r, v) => r.tipo === v },
    { nome: 'vinculoTipo', rotulo: 'Ligado a', opcoes: [...TIPOS_VINCULO, { valor: 'nenhum', rotulo: 'Sem vínculo' }],
      aplicar: (r, v) => (v === 'nenhum' ? !r.vinculoTipo : r.vinculoTipo === v) }
  ]
};

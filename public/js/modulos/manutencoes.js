/**
 * MÓDULO: MANUTENÇÃO (versão mais simples)
 * ⚠️ A confirmar com o Carlos (ponto 3): controlar só o custo, ou também pedidos e prestadores?
 */
import { fmtMoeda, fmtData, badge, esc, rotuloImovel } from '../util.js';

export default {
  colecao: 'manutencoes',
  titulo: 'Manutenção',
  singular: 'manutenção',
  feminino: true, // "Nova manutenção", "salva", "excluída"
  subtitulo: 'Versão simples: imóvel, data, descrição, prestador, valor e situação.',
  selos: [3],

  rotulo: (r) => `${r.descricao} (${fmtData(r.data)})`,
  busca: (r, ctx) => [r.descricao, r.prestador, rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas), r.situacao].join(' '),
  ordenar: (a, b) => b.data.localeCompare(a.data),
  novo: () => ({ situacao: 'Pendente' }),

  campos: () => [
    { nome: 'imovelId', rotulo: 'Imóvel', tipo: 'ref', ref: 'imoveis', obrigatorio: true, largo: true },
    { nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true },
    { nome: 'situacao', rotulo: 'Situação', tipo: 'select', obrigatorio: true, opcoes: ['Pendente', 'Concluída'] },
    { nome: 'descricao', rotulo: 'Descrição', tipo: 'texto', obrigatorio: true, largo: true },
    { nome: 'prestador', rotulo: 'Prestador', tipo: 'texto' },
    { nome: 'valor', rotulo: 'Valor', tipo: 'moeda', positivo: true },
    { nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  colunas: () => [
    { rotulo: 'Data', valor: (r) => fmtData(r.data) },
    { rotulo: 'Imóvel', valor: (r, ctx) => esc(rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas)) },
    { rotulo: 'Descrição', valor: (r) => esc(r.descricao) },
    { rotulo: 'Prestador', valor: (r) => esc(r.prestador || '—') },
    { rotulo: 'Valor', valor: (r) => fmtMoeda(r.valor), classe: 'num' },
    { rotulo: 'Situação', valor: (r) => badge(r.situacao, r.situacao === 'Concluída' ? 'verde' : 'amarelo') }
  ],

  filtros: (ctx) => [
    { nome: 'situacao', rotulo: 'Situação', opcoes: ['Pendente', 'Concluída'], aplicar: (r, v) => r.situacao === v },
    { nome: 'imovelId', rotulo: 'Imóvel', opcoes: ctx.dados.imoveis.map((i) => ({ valor: i.id, rotulo: rotuloImovel(i, ctx.tabelas) })),
      aplicar: (r, v) => r.imovelId === Number(v) }
  ],

  topoLista: (registros) => {
    const total = registros.reduce((s, r) => s + Number(r.valor || 0), 0);
    const pendente = registros.filter((r) => r.situacao === 'Pendente').reduce((s, r) => s + Number(r.valor || 0), 0);
    return `<div class="indicadores">
      <div class="indicador"><div class="rotulo">Custo total (filtro atual)</div><div class="valor">${fmtMoeda(total)}</div></div>
      <div class="indicador"><div class="rotulo">Pendentes</div><div class="valor">${fmtMoeda(pendente)}</div></div>
    </div>`;
  }
};

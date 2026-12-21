/**
 * MÓDULO: MANUTENÇÃO
 * ✓ Confirmado com o Carlos: o sistema tem as DUAS formas de registro, escolhidas no início do cadastro.
 *   - Registro simples: só o que foi feito e quanto custou (imóvel, data, descrição, valor).
 *     Já entra como "Concluída".
 *   - Acompanhar serviço: além disso, quem está fazendo (prestador e contato), a situação
 *     (Pendente, Em andamento, Concluída) e as datas de abertura e de conclusão.
 */
import { fmtMoeda, fmtData, badge, esc, rotuloImovel } from '../util.js';

const ehAcompanhamento = (r) => r.modo === 'Acompanhar serviço';
const corSituacao = { Pendente: 'amarelo', 'Em andamento': 'azul', 'Concluída': 'verde' };
const emAberto = (r) => r.situacao !== 'Concluída';

export const badgeSituacaoManutencao = (situacao) => badge(situacao || '—', corSituacao[situacao] || 'cinza');

export default {
  colecao: 'manutencoes',
  titulo: 'Manutenção',
  singular: 'manutenção',
  feminino: true, // "Nova manutenção", "salva", "excluída"
  subtitulo: 'Registro simples (o que foi feito e quanto custou) ou acompanhamento do serviço (prestador, situação e datas). Pendentes e em andamento ficam destacadas.',

  rotulo: (r) => `${r.descricao} (${fmtData(r.data)})`,
  busca: (r, ctx) => [r.descricao, r.prestador, r.modo, rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas), r.situacao].join(' '),
  // Primeiro o que está em aberto (pendente, depois em andamento), depois as concluídas; dentro de cada grupo, a mais recente primeiro.
  ordenar: (a, b) => {
    const ordem = { Pendente: 0, 'Em andamento': 1, 'Concluída': 2 };
    return (ordem[a.situacao] ?? 3) - (ordem[b.situacao] ?? 3) || b.data.localeCompare(a.data);
  },
  classeLinha: (r) => (emAberto(r) ? 'linha-alerta' : ''),
  novo: () => ({ modo: 'Registro simples', situacao: 'Pendente' }),

  campos: (ctx) => [
    { secao: 'Forma de registro', nome: 'modo', rotulo: 'Como deseja registrar?', tipo: 'select', obrigatorio: true, largo: true,
      opcoes: ctx.tabelas.modosManutencao,
      ajuda: (r) => (ehAcompanhamento(r)
        ? 'Acompanhar serviço: controla quem está fazendo, a situação e as datas de abertura e conclusão.'
        : 'Registro simples: só o que foi feito e quanto custou. Já entra como "Concluída".') },

    { secao: 'Serviço', nome: 'imovelId', rotulo: 'Imóvel', tipo: 'ref', ref: 'imoveis', obrigatorio: true, largo: true },
    { secao: 'Serviço', nome: 'data', tipo: 'data', obrigatorio: true,
      rotulo: (r) => (ehAcompanhamento(r) ? 'Data de abertura' : 'Data do serviço') },
    { secao: 'Serviço', nome: 'descricao', rotulo: 'Descrição (o que foi / será feito)', tipo: 'texto', obrigatorio: true, largo: true },
    { secao: 'Serviço', nome: 'valor', tipo: 'moeda', positivo: true,
      rotulo: (r) => (ehAcompanhamento(r) ? 'Valor (orçado ou final)' : 'Valor') },

    { secao: 'Acompanhamento do serviço', nome: 'prestador', rotulo: 'Prestador (quem está fazendo)', tipo: 'texto', mostrarSe: ehAcompanhamento },
    { secao: 'Acompanhamento do serviço', nome: 'prestadorContato', rotulo: 'Contato do prestador', tipo: 'texto',
      placeholder: 'Telefone ou e-mail', mostrarSe: ehAcompanhamento },
    { secao: 'Acompanhamento do serviço', nome: 'situacao', rotulo: 'Situação', tipo: 'select', obrigatorio: true,
      opcoes: ctx.tabelas.situacoesManutencao, mostrarSe: ehAcompanhamento,
      formatar: (v) => badgeSituacaoManutencao(v) },
    { secao: 'Acompanhamento do serviço', nome: 'dataConclusao', rotulo: 'Data de conclusão', tipo: 'data', obrigatorio: true, naoFuturo: true,
      mostrarSe: (r) => ehAcompanhamento(r) && r.situacao === 'Concluída' },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  validar: (r) => {
    const erros = [];
    if (!ehAcompanhamento(r) && !r.valor) erros.push('No registro simples, informe quanto custou ("Valor").');
    if (ehAcompanhamento(r) && r.dataConclusao && r.data && r.dataConclusao < r.data) {
      erros.push('A data de conclusão não pode ser antes da data de abertura.');
    }
    return erros;
  },

  // Registro simples sempre entra como concluído, na própria data do serviço, e sem prestador.
  antesDeSalvar: (r) => (ehAcompanhamento(r)
    ? { dataConclusao: r.situacao === 'Concluída' ? r.dataConclusao : null }
    : { situacao: 'Concluída', dataConclusao: r.data, prestador: null, prestadorContato: null }),

  colunas: () => [
    { rotulo: 'Data', valor: (r) => fmtData(r.data) },
    { rotulo: 'Imóvel', valor: (r, ctx) => esc(rotuloImovel(ctx.porId('imoveis', r.imovelId), ctx.tabelas)) },
    { rotulo: 'Descrição', valor: (r) => `${esc(r.descricao)}<br><span class="texto-suave">${esc(r.modo || '')}</span>` },
    { rotulo: 'Prestador', valor: (r) => esc(r.prestador || '—') },
    { rotulo: 'Valor', valor: (r) => fmtMoeda(r.valor), classe: 'num' },
    { rotulo: 'Situação', valor: (r) => `${badgeSituacaoManutencao(r.situacao)}${ehAcompanhamento(r) && r.situacao === 'Concluída' && r.dataConclusao ? `<br><span class="texto-suave">em ${fmtData(r.dataConclusao)}</span>` : ''}` }
  ],

  filtros: (ctx) => [
    { nome: 'situacao', rotulo: 'Situação', opcoes: [{ valor: 'aberto', rotulo: 'Em aberto (pendente ou em andamento)' }, ...ctx.tabelas.situacoesManutencao],
      aplicar: (r, v) => (v === 'aberto' ? emAberto(r) : r.situacao === v) },
    { nome: 'imovelId', rotulo: 'Imóvel', opcoes: ctx.dados.imoveis.map((i) => ({ valor: i.id, rotulo: rotuloImovel(i, ctx.tabelas) })),
      aplicar: (r, v) => r.imovelId === Number(v) },
    { nome: 'modo', rotulo: 'Forma de registro', opcoes: ctx.tabelas.modosManutencao, aplicar: (r, v) => r.modo === v }
  ],

  topoLista: (registros) => {
    const total = registros.reduce((s, r) => s + Number(r.valor || 0), 0);
    const qtd = (s) => registros.filter((r) => r.situacao === s).length;
    return `<div class="indicadores">
      <div class="indicador"><div class="rotulo">Custo total (filtro atual)</div><div class="valor">${fmtMoeda(total)}</div></div>
      <div class="indicador"><div class="rotulo">Pendentes</div><div class="valor">${qtd('Pendente')}</div></div>
      <div class="indicador"><div class="rotulo">Em andamento</div><div class="valor">${qtd('Em andamento')}</div></div>
    </div>`;
  }
};

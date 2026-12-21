/**
 * MÓDULO: FICHA DE BENS MÓVEIS (Grupo 02)
 * ✓ Confirmado com o Carlos: por enquanto são só carros e veículos
 *   (Grupo 02 – código 01 – Veículo automotor terrestre: carro, moto, caminhão).
 */
import { fmtMoeda, badge, esc, selo } from '../util.js';

const VEICULO = '01'; // 01 – Veículo automotor terrestre (único código usado)

export default {
  colecao: 'moveis',
  titulo: 'Bens móveis',
  singular: 'bem móvel',
  subtitulo: 'Veículos – Grupo 02 – Bens Móveis, código 01 (veículo automotor terrestre: carro, moto, caminhão)',
  selos: ['F1'], // F1: empresa só ou grupo? (se for grupo, falta a empresa dona do bem)

  rotulo: (r) => `${r.descricao}${r.placa ? ` (${r.placa})` : ''}`,
  busca: (r) => [r.descricao, r.tipoVeiculo, r.marca, r.modelo, r.placa, r.renavam, r.situacao].join(' '),
  ordenar: (a, b) => a.descricao.localeCompare(b.descricao),
  novo: () => ({ codigo: VEICULO, tipoVeiculo: 'Carro', situacao: 'Ativo' }),

  campos: (ctx) => [
    // O código é sempre 01 (só veículos): aparece como informação, sem precisar escolher.
    { secao: 'Identificação', nome: '_grupo', tipo: 'info',
      texto: () => `Grupo 02 – Bens Móveis · código ${VEICULO} – ${esc(ctx.tabelas.grupoMoveis[0].nome)}` },
    { secao: 'Identificação', nome: 'tipoVeiculo', rotulo: 'Tipo de veículo', tipo: 'select', obrigatorio: true, opcoes: ctx.tabelas.tiposVeiculo },
    { secao: 'Identificação', nome: 'descricao', rotulo: 'Descrição', tipo: 'texto', obrigatorio: true, largo: true },
    { secao: 'Identificação', nome: 'situacao', rotulo: 'Situação', tipo: 'select', obrigatorio: true, opcoes: ['Ativo', 'Vendido'], selo: 'F5' },

    { secao: 'Dados do veículo', nome: 'marca', rotulo: 'Marca', tipo: 'texto', obrigatorio: true },
    { secao: 'Dados do veículo', nome: 'modelo', rotulo: 'Modelo', tipo: 'texto', obrigatorio: true },
    { secao: 'Dados do veículo', nome: 'ano', rotulo: 'Ano', tipo: 'numero', min: 1900, max: new Date().getFullYear() + 1, passo: 1,
      formatar: (v) => esc(v ?? '—') },
    { secao: 'Dados do veículo', nome: 'placa', rotulo: 'Placa', tipo: 'texto', placeholder: 'AAA0A00',
      formato: { regex: /^[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}$/, mensagem: 'use o formato AAA0A00 (Mercosul) ou AAA-0000.' } },
    { secao: 'Dados do veículo', nome: 'renavam', rotulo: 'RENAVAM', tipo: 'texto',
      formato: { regex: /^\d{9,11}$/, mensagem: 'informe só números (9 a 11 dígitos).' } },

    { secao: 'Aquisição', nome: 'dataAquisicao', rotulo: 'Data de aquisição', tipo: 'data', naoFuturo: true },
    { secao: 'Aquisição', nome: 'valorAquisicao', rotulo: 'Valor de aquisição', tipo: 'moeda', positivo: true },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  // O código fica sempre 01 (não aparece no formulário, mas é guardado para seguir a tabela do IR).
  antesDeSalvar: () => ({ codigo: VEICULO }),

  colunas: () => [
    { rotulo: 'Tipo', valor: (r) => esc(r.tipoVeiculo || '—') },
    { rotulo: 'Descrição', valor: (r) => `${esc(r.descricao)}<br><span class="texto-suave">${esc([r.marca, r.modelo].filter(Boolean).join(' '))}</span>` },
    { rotulo: 'Placa', valor: (r) => esc(r.placa || '—') },
    { rotulo: 'Ano', valor: (r) => esc(r.ano || '—') },
    { rotulo: 'Situação', valor: (r) => badge(r.situacao, r.situacao === 'Ativo' ? 'verde' : 'cinza') },
    { rotulo: 'Valor de aquisição', valor: (r) => fmtMoeda(r.valorAquisicao), classe: 'num' }
  ],

  filtros: (ctx) => [
    { nome: 'tipoVeiculo', rotulo: 'Tipo de veículo', opcoes: ctx.tabelas.tiposVeiculo, aplicar: (r, v) => r.tipoVeiculo === v },
    { nome: 'situacao', rotulo: 'Situação', opcoes: ['Ativo', 'Vendido'], aplicar: (r, v) => r.situacao === v }
  ],

  // O bem móvel ainda não se liga ao Financeiro, à Manutenção nem aos Documentos (item F4).
  detalheExtra: (r, ctx) => `<div class="cartao"><h2><span class="titulo-secao">Financeiro, manutenção e documentos ${selo('F4', ctx.tabelas)}</span></h2>
    <p class="texto-suave" style="margin:0">Ainda não é possível ligar lançamentos (IPVA, seguro, revisão), manutenções ou documentos a um bem móvel.</p></div>`
};

/**
 * MÓDULO: FICHA DE BENS IMÓVEIS (Grupo 01)
 * Base: ficha "Bens e Direitos" da declaração do IR (não precisa ser igual à da Receita).
 */
import { fmtMoeda, fmtData, fmtArea, rotuloImovel, badge, esc, selo, totaisCompra, barraProgresso, classificarLancamentos } from '../util.js';
import { secaoRelacionada } from '../crud.js';

// Tipos em que "área construída" não faz sentido (só existe terreno).
const SEM_AREA_CONSTRUIDA = ['13', '14']; // 13 Terreno, 14 Terra nua

// Tipos que só existem na cidade (urbano) e tipos que só existem no campo (rural).
const SO_URBANO = ['01', '02', '11', '15', '18']; // prédios, apartamento, sala, loja
const SO_RURAL = ['14']; // terra nua

export const corSituacaoImovel = {
  'Próprio': 'verde',
  'Em aquisição': 'amarelo',
  'Locado a inquilino': 'azul',
  'Vendido': 'cinza'
};

const nomeTipo = (r, ctx) => ctx.tabelas.grupoImoveis.find((g) => g.codigo === r.codigo)?.nome || '—';

export default {
  colecao: 'imoveis',
  titulo: 'Bens imóveis',
  singular: 'imóvel',
  subtitulo: 'Grupo 01 – Bens Imóveis (base: ficha "Bens e Direitos" do Imposto de Renda)',
  aceitaLeituraDocumento: true,
  seloLeituraDocumento: 'F3', // modelo de escritura ainda não chegou
  selos: ['F1'], // falta o "dono do bem" (empresa do grupo)

  rotulo: (r, ctx) => rotuloImovel(r, ctx.tabelas),
  busca: (r, ctx) => [rotuloImovel(r, ctx.tabelas), r.bairro, r.matricula, r.inscricaoMunicipal, r.cibNirf, r.incraCcir, r.situacao].join(' '),
  ordenar: (a, b) => a.codigo.localeCompare(b.codigo) || a.logradouro.localeCompare(b.logradouro),

  novo: () => ({ localizacao: 'Urbano', unidadeArea: 'm²', registrado: 'Não', situacao: 'Próprio' }),

  campos: (ctx) => [
    // --- Identificação ---
    { secao: 'Identificação', nome: 'codigo', rotulo: 'Grupo/Código (tipo do imóvel)', tipo: 'select', obrigatorio: true,
      opcoes: ctx.tabelas.grupoImoveis.map((g) => ({ valor: g.codigo, rotulo: `${g.codigo} – ${g.nome}` })) },
    { secao: 'Identificação', nome: 'localizacao', rotulo: 'Localização', tipo: 'select', obrigatorio: true,
      opcoes: ['Urbano', 'Rural'], ajuda: 'Muda os campos de cadastro (IPTU para urbano; CIB/NIRF e CCIR para rural).' },
    { secao: 'Identificação', nome: 'situacao', rotulo: 'Situação', tipo: 'select', obrigatorio: true,
      opcoes: ctx.tabelas.situacoesImovel, selo: [2, 'F10'],
      ajuda: 'Alterada manualmente. "Locado a inquilino" = a empresa aluga o imóvel para alguém. "Vendido" depende da confirmação de que a empresa também vende.' },

    // --- Cadastros: aparecem conforme a localização ---
    { secao: 'Identificação', nome: 'inscricaoMunicipal', rotulo: 'Inscrição municipal (IPTU)', tipo: 'texto',
      mostrarSe: (r) => r.localizacao === 'Urbano' },
    { secao: 'Identificação', nome: 'cibNirf', rotulo: 'CIB/NIRF (cadastro na Receita)', tipo: 'texto',
      mostrarSe: (r) => r.localizacao === 'Rural' },
    { secao: 'Identificação', nome: 'incraCcir', rotulo: 'INCRA (CCIR)', tipo: 'texto',
      mostrarSe: (r) => r.localizacao === 'Rural' },

    // --- Endereço ---
    { secao: 'Endereço', nome: 'cep', rotulo: 'CEP', tipo: 'texto', placeholder: '00000-000', mascara: 'cep',
      formato: { regex: /^\d{5}-\d{3}$/, mensagem: 'use o formato 00000-000 (8 números).' } },
    { secao: 'Endereço', nome: 'logradouro', rotulo: 'Logradouro', tipo: 'texto', obrigatorio: true },
    { secao: 'Endereço', nome: 'numero', rotulo: 'Número', tipo: 'texto' },
    { secao: 'Endereço', nome: 'complemento', rotulo: 'Complemento', tipo: 'texto' },
    { secao: 'Endereço', nome: 'bairro', rotulo: 'Bairro', tipo: 'texto' },
    { secao: 'Endereço', nome: 'cidade', rotulo: 'Cidade', tipo: 'texto', obrigatorio: true },
    { secao: 'Endereço', nome: 'uf', rotulo: 'UF', tipo: 'select', obrigatorio: true, opcoes: ctx.tabelas.ufs },

    // --- Áreas ---
    { secao: 'Áreas', nome: 'areaTotal', rotulo: 'Área total', tipo: 'numero', min: 0, positivo: true,
      formatar: (v, r) => esc(fmtArea(v, r.unidadeArea)) },
    { secao: 'Áreas', nome: 'unidadeArea', rotulo: 'Unidade da área total', tipo: 'select', opcoes: ['m²', 'ha'], ocultarNoDetalhe: true },
    { secao: 'Áreas', nome: 'areaConstruida', rotulo: 'Área construída / privativa (m²)', tipo: 'numero', min: 0, positivo: true,
      mostrarSe: (r) => !SEM_AREA_CONSTRUIDA.includes(r.codigo),
      formatar: (v) => esc(fmtArea(v, 'm²')) },

    // --- Registro em cartório ---
    { secao: 'Registro em cartório', nome: 'registrado', rotulo: 'Registrado em cartório?', tipo: 'simnao', obrigatorio: true },
    { secao: 'Registro em cartório', nome: 'matricula', rotulo: 'Matrícula', tipo: 'texto', obrigatorio: true,
      mostrarSe: (r) => r.registrado === 'Sim' },
    { secao: 'Registro em cartório', nome: 'cartorio', rotulo: 'Nome do cartório', tipo: 'texto', largo: true,
      mostrarSe: (r) => r.registrado === 'Sim' },

    // --- Aquisição ---
    { secao: 'Aquisição', nome: 'dataAquisicao', rotulo: 'Data de aquisição', tipo: 'data', naoFuturo: true },
    { secao: 'Aquisição', nome: 'valorAquisicao', rotulo: 'Valor de aquisição', tipo: 'moeda', positivo: true, selo: 'F2' },
    { secao: 'Aquisição', nome: 'formaAquisicao', rotulo: 'Forma de aquisição', tipo: 'select',
      opcoes: ['Escritura', 'Contrato de compra e venda'] },
    // Para não repetir informação, o vínculo fica guardado no próprio contrato (que já aponta para o imóvel).
    { secao: 'Aquisição', nome: '_avisoContrato', tipo: 'info',
      mostrarSe: (r) => r.formaAquisicao === 'Contrato de compra e venda',
      texto: 'O contrato é vinculado pelo cadastro <a href="#/compras">Compra e venda</a>, escolhendo este imóvel. Ele aparece automaticamente na tela de detalhe do imóvel.' },

    { secao: 'Observações', nome: 'observacoes', rotulo: 'Observações', tipo: 'textarea' }
  ],

  // Regras que envolvem mais de um campo (conferidas ao salvar).
  validar: (r, ctx) => {
    const erros = [];
    const tipo = `${r.codigo} – ${nomeTipo(r, ctx)}`;
    if (r.localizacao === 'Rural' && SO_URBANO.includes(r.codigo)) {
      erros.push(`"${tipo}" é um imóvel urbano: não pode ter localização Rural.`);
    }
    if (r.localizacao === 'Urbano' && SO_RURAL.includes(r.codigo)) {
      erros.push(`"${tipo}" é um imóvel rural: a localização deve ser Rural.`);
    }
    return erros;
  },

  colunas: () => [
    { rotulo: 'Código / Tipo', valor: (r, ctx) => `<strong>${esc(r.codigo)}</strong> – ${esc(nomeTipo(r, ctx))}` },
    { rotulo: 'Endereço', valor: (r) => `${esc(r.logradouro)}, ${esc(r.numero || 's/n')}${r.complemento ? ` – ${esc(r.complemento)}` : ''}<br><span class="texto-suave">${esc(r.bairro || '')} · ${esc(r.cidade)}/${esc(r.uf)}</span>` },
    { rotulo: 'Localização', valor: (r) => badge(r.localizacao, r.localizacao === 'Rural' ? 'roxo' : 'cinza') },
    { rotulo: 'Área', valor: (r) => esc(fmtArea(r.areaTotal, r.unidadeArea)), classe: 'num' },
    { rotulo: 'Situação', valor: (r) => badge(r.situacao, corSituacaoImovel[r.situacao]) },
    { rotulo: 'Valor de aquisição', valor: (r) => fmtMoeda(r.valorAquisicao), classe: 'num' }
  ],

  filtros: (ctx) => [
    { nome: 'codigo', rotulo: 'Tipo', opcoes: ctx.tabelas.grupoImoveis.map((g) => ({ valor: g.codigo, rotulo: `${g.codigo} – ${g.nome}` })),
      aplicar: (r, v) => r.codigo === v },
    { nome: 'localizacao', rotulo: 'Localização', opcoes: ['Urbano', 'Rural'], aplicar: (r, v) => r.localizacao === v },
    { nome: 'situacao', rotulo: 'Situação', opcoes: ctx.tabelas.situacoesImovel, aplicar: (r, v) => r.situacao === v }
  ],

  // Antes de excluir: avisa o que está ligado a este imóvel.
  vinculos: (r, ctx) => relacionados(r, ctx).resumo,

  // Tela de detalhe: tudo que está ligado ao imóvel.
  detalheExtra: (r, ctx) => {
    const rel = relacionados(r, ctx);
    // Mesmo critério do Financeiro: parcela de compra é investimento e venda não é receita do dia a dia.
    const t = classificarLancamentos(rel.lancamentos, ctx.tabelas);

    return `
      ${secaoRelacionada({
        titulo: 'Contratos de compra e venda', colecao: 'compras', registros: rel.compras,
        linkNovo: `#/compras/novo?imovelId=${r.id}`, seloHtml: selo(2, ctx.tabelas),
        colunas: [
          { rotulo: 'Tipo', valor: (c) => badge(c.tipo, c.tipo === 'Compra' ? 'azul' : 'roxo') },
          { rotulo: 'Outra parte', valor: (c) => esc(c.parteNome) },
          { rotulo: 'Data do contrato', valor: (c) => fmtData(c.dataContrato) },
          { rotulo: 'Valor total', valor: (c) => fmtMoeda(c.valorTotal), classe: 'num' },
          // Mesmo cálculo da lista de compras: entrada (se já venceu) + parcelas pagas.
          { rotulo: 'Pago / recebido', classe: 'num', valor: (c) => { const t = totaisCompra(c); return `${fmtMoeda(t.pago)}${barraProgresso(t.percentual)}`; } },
          { rotulo: 'Falta', classe: 'num', valor: (c) => { const f = totaisCompra(c).falta; return f > 0 ? `<strong>${fmtMoeda(f)}</strong>` : badge('Quitado', 'verde'); } },
          { rotulo: 'Escritura', valor: (c) => badge(c.situacaoEscritura, c.situacaoEscritura === 'Escriturado' ? 'verde' : 'amarelo') }
        ]
      })}
      ${secaoRelacionada({
        titulo: 'Contratos de locação', colecao: 'locacoes', registros: rel.locacoes,
        linkNovo: `#/locacoes/novo?imovelId=${r.id}&tipo=Propriet%C3%A1rio`,
        colunas: [
          { rotulo: 'Tipo', valor: (l) => esc(l.tipo) },
          { rotulo: 'Outra parte', valor: (l) => esc(l.parteNome) },
          { rotulo: 'Aluguel', valor: (l) => fmtMoeda(l.valorAluguel), classe: 'num' },
          { rotulo: 'Vigência', valor: (l) => `${fmtData(l.dataInicio)} a ${fmtData(l.dataFim)}` },
          { rotulo: 'Situação', valor: (l) => badge(l.situacao, l.situacao === 'Ativo' ? 'verde' : 'cinza') }
        ]
      })}
      ${secaoRelacionada({
        titulo: 'Manutenções', colecao: 'manutencoes', registros: rel.manutencoes,
        linkNovo: `#/manutencoes/novo?imovelId=${r.id}`, seloHtml: selo(3, ctx.tabelas),
        colunas: [
          { rotulo: 'Data', valor: (m) => fmtData(m.data) },
          { rotulo: 'Descrição', valor: (m) => esc(m.descricao) },
          { rotulo: 'Prestador', valor: (m) => esc(m.prestador || '—') },
          { rotulo: 'Valor', valor: (m) => fmtMoeda(m.valor), classe: 'num' },
          { rotulo: 'Situação', valor: (m) => badge(m.situacao, m.situacao === 'Concluída' ? 'verde' : 'amarelo') }
        ]
      })}
      ${secaoRelacionada({
        titulo: 'Lançamentos financeiros', colecao: 'lancamentos', registros: rel.lancamentos,
        linkNovo: `#/lancamentos/novo?imovelId=${r.id}`,
        colunas: [
          { rotulo: 'Data', valor: (l) => fmtData(l.data) },
          { rotulo: 'Descrição', valor: (l) => esc(l.descricao) },
          { rotulo: 'Categoria', valor: (l) => esc(l.categoria) },
          { rotulo: 'Valor', classe: 'num', valor: (l) => `<span class="${l.tipo === 'Entrada' ? 'valor-entrada' : 'valor-saida'}">${l.tipo === 'Entrada' ? '+' : '−'} ${fmtMoeda(l.valor)}</span>` }
        ],
        rodape: rel.lancamentos.length ? `<tr><td colspan="3">Receitas ${fmtMoeda(t.receitas)} · Despesas ${fmtMoeda(t.despesas)} · Resultado operacional
            ${t.investimentos ? `<br><span class="texto-suave">Investimento (parcelas de compra, fora do resultado): ${fmtMoeda(t.investimentos)}</span>` : ''}
            ${t.vendas ? `<br><span class="texto-suave">Venda do imóvel recebida (fora do resultado): ${fmtMoeda(t.vendas)}</span>` : ''}</td>
          <td class="num ${t.resultadoOperacional >= 0 ? 'valor-entrada' : 'valor-saida'}">${fmtMoeda(t.resultadoOperacional)}</td></tr>` : ''
      })}
      ${secaoRelacionada({
        titulo: 'Documentos', colecao: 'documentos', registros: rel.documentos,
        linkNovo: `#/documentos/novo?vinculoTipo=imoveis&vinculoId=${r.id}`, seloHtml: selo(4, ctx.tabelas),
        colunas: [
          { rotulo: 'Documento', valor: (d) => esc(d.nome) },
          { rotulo: 'Tipo', valor: (d) => esc(d.tipo) },
          { rotulo: 'Data', valor: (d) => fmtData(d.data) },
          { rotulo: 'Ligado a', valor: (d) => (d.vinculoTipo === 'imoveis' ? 'Este imóvel' : esc(ctx.rotuloDe(d.vinculoTipo, ctx.porId(d.vinculoTipo, d.vinculoId)) || '')) }
        ]
      })}`;
  }
};

/** Junta todos os registros ligados a um imóvel (direta ou indiretamente). */
function relacionados(imovel, ctx) {
  const d = ctx.dados;
  const compras = d.compras.filter((c) => c.imovelId === imovel.id);
  const locacoes = d.locacoes.filter((l) => l.imovelId === imovel.id);
  const manutencoes = d.manutencoes.filter((m) => m.imovelId === imovel.id);
  const lancamentos = d.lancamentos.filter((l) => l.imovelId === imovel.id).sort((a, b) => b.data.localeCompare(a.data));
  // Documentos: ligados ao imóvel, ou a um contrato/lançamento deste imóvel.
  const idsPorColecao = {
    imoveis: [imovel.id],
    compras: compras.map((x) => x.id),
    locacoes: locacoes.map((x) => x.id),
    lancamentos: lancamentos.map((x) => x.id)
  };
  const documentos = d.documentos.filter((doc) => (idsPorColecao[doc.vinculoTipo] || []).includes(doc.vinculoId));

  const resumo = [];
  if (compras.length) resumo.push(`${compras.length} contrato(s) de compra e venda`);
  if (locacoes.length) resumo.push(`${locacoes.length} contrato(s) de locação`);
  if (manutencoes.length) resumo.push(`${manutencoes.length} manutenção(ões)`);
  if (lancamentos.length) resumo.push(`${lancamentos.length} lançamento(s) financeiro(s)`);
  const docsDiretos = d.documentos.filter((doc) => doc.vinculoTipo === 'imoveis' && doc.vinculoId === imovel.id);
  if (docsDiretos.length) resumo.push(`${docsDiretos.length} documento(s)`);

  return { compras, locacoes, manutencoes, lancamentos, documentos, resumo };
}

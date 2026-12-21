/**
 * TABELAS DE APOIO (listas fixas usadas nos formulários)
 * ------------------------------------------------------
 * Tudo que é "lista de opções" fica aqui, num lugar só.
 * Se o Carlos pedir para mudar uma categoria ou um código, basta alterar este arquivo:
 * as telas leem estas listas pela rota GET /api/tabelas.
 */

// Grupo 01 – Bens Imóveis (base: ficha "Bens e Direitos" do IRPF).
// ⚠️ Conferir na tabela oficial da Receita do ano vigente antes de usar em produção.
const grupoImoveis = [
  { codigo: '01', nome: 'Prédio residencial' },
  { codigo: '02', nome: 'Prédio comercial' },
  { codigo: '03', nome: 'Galpão' },
  { codigo: '11', nome: 'Apartamento' },
  { codigo: '12', nome: 'Casa' },
  { codigo: '13', nome: 'Terreno' },
  { codigo: '14', nome: 'Terra nua' },
  { codigo: '15', nome: 'Sala ou conjunto' },
  { codigo: '16', nome: 'Construção' },
  { codigo: '17', nome: 'Benfeitorias' },
  { codigo: '18', nome: 'Loja' },
  { codigo: '19', nome: 'Outros bens imóveis' }
];

// Grupo 02 – Bens Móveis. ✓ Confirmado com o Carlos: por enquanto só VEÍCULOS
// (código 01 – Veículo automotor terrestre). Os outros códigos do grupo não entram.
const grupoMoveis = [
  { codigo: '01', nome: 'Veículo automotor terrestre: caminhão, automóvel, moto etc.' }
];
const tiposVeiculo = ['Carro', 'Moto', 'Caminhão', 'Outro'];

// Manutenção. ✓ Confirmado com o Carlos: o sistema tem as duas formas de registro.
const modosManutencao = ['Registro simples', 'Acompanhar serviço'];
const situacoesManutencao = ['Pendente', 'Em andamento', 'Concluída'];

// "Locado a inquilino" = a empresa é a LOCADORA (aluga o imóvel PARA alguém).
// Antes era "Alugado para terceiros", o que confundia com o tipo de locação "Terceiros"
// (em que a empresa aluga DE alguém).
const situacoesImovel = ['Próprio', 'Em aquisição', 'Locado a inquilino', 'Vendido'];

const situacoesEscritura = [
  'Pendente – inventário',
  'Pendente – regularização',
  'Pendente – outros',
  'Escriturado'
];

const categoriasFinanceiro = {
  Entrada: ['Aluguel recebido', 'Aporte do sócio', 'Venda de imóvel', 'Outras entradas'],
  'Saída': [
    'Aluguel pago', 'Energia', 'Água', 'Contabilidade', 'Taxas', 'IPTU',
    'Condomínio', 'Manutenção', 'Parcela de compra de imóvel', 'Outras saídas'
  ]
};

const tiposDocumento = [
  'Escritura', 'Contrato de locação', 'Contrato de compra e venda', 'Conta de energia',
  'Comprovante de pagamento', 'Documento fiscal', 'Documento contábil', 'Outro'
];

const ufs = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO'
];

// Pontos "A confirmar" com o Carlos (seção 7 do documento do protótipo).
// O número é usado pelos selos "A confirmar" espalhados pelas telas.
// Os pontos já CONFIRMADOS pelo Carlos saem desta lista e vão para "confirmados" (abaixo).
// Os números não mudam, porque os textos citam "ponto 2", "ponto 5" etc.
const pendencias = {
  2: 'A empresa só compra imóveis, ou também vende?',
  5: 'Contas de energia e água: quem paga nos imóveis alugados, a empresa ou o inquilino?',
  6: 'Quem vai usar o sistema e o que cada um pode ver?',
  7: 'Despesas: o Carlos quer uma visão geral, "mas podendo validar por conta". O que é "por conta": por tipo de despesa (luz, água), por imóvel ou por conta bancária?'
};

// Respostas já dadas pelo Carlos (aparecem como "Já confirmado" na tela de pendências).
const confirmados = [
  { numero: '1', texto: '"Locação (terceiros)" é a empresa alugando um imóvel de outra pessoa: sim. A empresa tem os dois casos (aluga para alguém e aluga de alguém).' },
  { numero: '3', texto: 'Manutenção: o sistema tem as duas opções, "Registro simples" (o que foi feito e quanto custou) e "Acompanhar serviço" (prestador, situação e datas).' },
  { numero: '4', texto: 'Documentos fiscais e contábeis: só para controle e para guardar a informação. Não precisa de relatório para a contabilidade.' },
  { numero: 'Bens móveis', texto: 'Só carros e veículos (Grupo 02, código 01). Por isso o item F6 (aeronave e embarcação) foi descartado.' }
];

// Como cada categoria entra nos resumos financeiros.
// Só "receita" e "despesa" formam o RESULTADO OPERACIONAL.
// Aporte, venda de imóvel e parcela de compra mexem no caixa, mas não são receita nem custo do dia a dia.
const grupoCategoria = {
  'Aluguel recebido': 'receita',
  'Outras entradas': 'receita',
  'Aporte do sócio': 'aporte',
  'Venda de imóvel': 'venda',
  'Parcela de compra de imóvel': 'investimento'
  // Todas as outras saídas: 'despesa'
};

// Itens que AINDA NÃO ESTÃO no protótipo e precisam ser decididos com o Carlos.
// Ficam separados das perguntas numeradas (numeração própria F1, F2...). NÃO implementados.
const itensFaltando = {
  F1: { titulo: 'É uma empresa só ou um grupo de empresas?',
    texto: 'Primeiro saber se existe mais de uma empresa (mais de um CNPJ, um grupo). Se for um grupo, cada imóvel e bem móvel precisaria indicar a empresa dona e, talvez, o percentual de participação. Se for uma empresa só, não precisa desse campo.',
    onde: 'Fichas de imóveis e de bens móveis (campo "Empresa dona"), só se for um grupo.', link: '#/imoveis' },
  F2: { titulo: 'Valores por ano, no padrão do Imposto de Renda',
    texto: 'A ficha "Bens e Direitos" do IR tem a situação em 31/12 do ano anterior e do ano atual, e benfeitorias que aumentam o valor. Hoje só temos o valor de aquisição.',
    onde: 'Ficha de imóveis (e móveis).', link: '#/imoveis' },
  F3: { titulo: 'Modelo de escritura (aguardando o Carlos/Jessica)',
    texto: 'Quando o modelo chegar, comparar com os campos atuais para ver o que a IA consegue extrair e o que será preenchido à mão.',
    onde: 'Ficha de imóveis e botão "Preencher a partir de um documento".', link: '#/imoveis/novo' },
  F4: { titulo: 'Bens móveis ligados ao restante do sistema',
    texto: 'Os bens móveis não se ligam ao Financeiro, à Manutenção nem aos Documentos. Hoje não dá para lançar IPVA, seguro ou revisão de um veículo.',
    onde: 'Detalhe do bem móvel, Financeiro, Manutenção e Documentos.', link: '#/moveis' },
  F5: { titulo: 'Dados da venda de bem móvel',
    texto: 'Ao marcar "Vendido", não há data, valor nem comprador.',
    onde: 'Ficha de bens móveis.', link: '#/moveis' },
  F7: { titulo: 'Documentos de bens móveis',
    texto: '"Ligado a" não tem a opção "Bem móvel", e falta o tipo de documento CRLV.',
    onde: 'Documentos.', link: '#/documentos/novo' },
  F8: { titulo: 'Novas categorias no Financeiro',
    texto: 'ITR (imóvel rural), IPVA, seguro, licenciamento, ITBI e custos de escritura/cartório.',
    onde: 'Categorias de lançamento.', link: '#/lancamentos/novo' },
  F9: { titulo: 'Garantia e reajuste na locação',
    texto: 'Tipo de garantia (caução, fiador, seguro-fiança) e aviso de data de reajuste. O contrato tem índice IGP-M, mas o sistema não avisa quando reajustar.',
    onde: 'Contratos de locação e Painel.', link: '#/locacoes' },
  F10: { titulo: 'Situação "Vendido – a receber"',
    texto: 'A Loja está como "Vendido", mas ainda faltam R$ 105 mil e a escritura. Talvez precise de uma situação intermediária. Depende do ponto 2 (a empresa também vende?).',
    onde: 'Situação do imóvel.', link: '#/imoveis/7' }
};

module.exports = {
  grupoImoveis,
  grupoMoveis,
  tiposVeiculo,
  modosManutencao,
  situacoesManutencao,
  situacoesImovel,
  situacoesEscritura,
  categoriasFinanceiro,
  tiposDocumento,
  ufs,
  pendencias,
  confirmados,
  grupoCategoria,
  itensFaltando
};

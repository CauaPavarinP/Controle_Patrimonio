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

// Grupo 02 – Bens Móveis.
// ⚠️ Lista montada de memória (não conferida na tabela oficial). Conferir no programa do IRPF.
const grupoMoveis = [
  { codigo: '01', nome: 'Veículo automotor terrestre: caminhão, automóvel, moto etc.' },
  { codigo: '02', nome: 'Aeronave' },
  { codigo: '03', nome: 'Embarcação' },
  { codigo: '04', nome: 'Bem relacionado com o exercício de atividade autônoma' },
  { codigo: '05', nome: 'Joia, quadro, objeto de arte, de coleção, antiguidade etc.' },
  { codigo: '06', nome: 'Outros bens móveis' }
];

const situacoesImovel = ['Próprio', 'Em aquisição', 'Alugado para terceiros', 'Vendido'];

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
const pendencias = {
  1: '"Locação (terceiros)" é a empresa alugando um imóvel de outra pessoa?',
  2: 'A empresa só compra imóveis, ou também vende?',
  3: 'O que controlar na manutenção: só custo, ou também pedidos e prestadores?',
  4: 'Documentos fiscais e contábeis: só guardar, ou gerar relatório para a contabilidade?',
  5: 'Contas de energia e água: quem paga nos imóveis alugados, a empresa ou o inquilino?',
  6: 'Quem vai usar o sistema e o que cada um pode ver?'
};

module.exports = {
  grupoImoveis,
  grupoMoveis,
  situacoesImovel,
  situacoesEscritura,
  categoriasFinanceiro,
  tiposDocumento,
  ufs,
  pendencias
};

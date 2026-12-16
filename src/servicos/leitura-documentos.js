/**
 * LEITURA DE DOCUMENTOS POR IA — PONTO DE EXTENSÃO (NÃO IMPLEMENTADO NO PROTÓTIPO)
 * ---------------------------------------------------------------------------------
 * Ideia futura: o usuário envia um documento (escritura, contrato, comprovante),
 * a IA lê e devolve os campos que encontrou; o formulário é preenchido com eles
 * e o usuário completa o resto à mão.
 *
 * Como encaixar depois, sem mexer nas telas:
 *   1. Criar uma rota no server.js, por exemplo:
 *        POST /api/leitura-documento   (recebe o arquivo + o tipo de cadastro)
 *   2. Essa rota chama a função extrairCampos() abaixo.
 *   3. A função devolve um objeto com os MESMOS nomes de campo usados nos cadastros
 *      (ex.: { matricula: '45.871', dataAquisicao: '2019-05-14', valorAquisicao: 385000 }).
 *   4. No navegador, a função preencherComDadosExtraidos() de public/js/crud.js
 *      já sabe colocar esses valores no formulário aberto.
 *
 * @param {Buffer} arquivo  Conteúdo do documento enviado.
 * @param {string} colecao  Cadastro de destino: 'imoveis', 'locacoes', 'compras' ou 'lancamentos'.
 * @returns {Promise<object>} Campos encontrados (somente os que a IA tiver certeza).
 */
async function extrairCampos(arquivo, colecao) { // eslint-disable-line no-unused-vars
  throw new Error('Leitura de documentos por IA ainda não implementada (fora do escopo do protótipo).');
}

module.exports = { extrairCampos };

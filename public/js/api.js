/**
 * API (lado do navegador)
 * -----------------------
 * Funções que conversam com o servidor (server.js) usando fetch.
 * As telas usam SÓ estas funções; nenhuma tela chama fetch direto.
 */

// Avisos de "os dados mudaram" (usado pelo cache do app.js).
const ouvintes = [];
/** Registra uma função chamada sempre que algo é salvo, excluído ou restaurado. */
export function aoMudarDados(funcao) { ouvintes.push(funcao); }

async function requisicao(metodo, url, corpo) {
  const opcoes = { method: metodo, headers: {} };
  if (corpo !== undefined) {
    opcoes.headers['Content-Type'] = 'application/json';
    opcoes.body = JSON.stringify(corpo);
  }
  const resposta = await fetch(url, opcoes);
  const dados = await resposta.json().catch(() => ({}));
  // Mesmo com erro, uma gravação pode ter mudado algo: avisa para o cache recarregar.
  if (metodo !== 'GET') ouvintes.forEach((f) => f());
  if (!resposta.ok) throw new Error(dados.erro || `Erro ${resposta.status}`);
  return dados;
}

export const api = {
  tabelas: () => requisicao('GET', '/api/tabelas'),
  listar: (colecao) => requisicao('GET', `/api/${colecao}`),
  buscar: (colecao, id) => requisicao('GET', `/api/${colecao}/${id}`),
  criar: (colecao, registro) => requisicao('POST', `/api/${colecao}`, registro),
  atualizar: (colecao, id, registro) => requisicao('PUT', `/api/${colecao}/${id}`, registro),
  excluir: (colecao, id) => requisicao('DELETE', `/api/${colecao}/${id}`),
  restaurarExemplos: () => requisicao('POST', '/api/restaurar-exemplos')
};

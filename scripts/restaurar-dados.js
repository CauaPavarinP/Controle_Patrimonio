// Volta os dados para o estado original (data/dados-exemplo.json).
// Uso: npm run restaurar   (pode rodar com o servidor ligado ou desligado)
const repositorio = require('../src/repositorio');

repositorio.restaurarExemplos().then(() => {
  console.log('Dados de exemplo restaurados com sucesso.');
});

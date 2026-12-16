/**
 * TELA "PONTOS A CONFIRMAR"
 * Reúne as perguntas em aberto com o Carlos (seção 7 do documento) e onde cada uma aparece.
 * Serve de roteiro para a apresentação.
 */
import { esc } from '../util.js';
import { cabecalho } from '../crud.js';

// Onde cada ponto aparece no protótipo (para facilitar mostrar na apresentação).
const ONDE = {
  1: ['Contratos de locação (campo "Tipo")', '#/locacoes'],
  2: ['Compra e venda (tipo "Venda"), situação "Vendido" do imóvel e categoria "Venda de imóvel"', '#/compras'],
  3: ['Manutenção (módulo inteiro na versão mais simples)', '#/manutencoes'],
  4: ['Documentos (módulo inteiro como lista simulada)', '#/documentos'],
  5: ['Financeiro (categorias Energia e Água) e resumo por imóvel', '#/resumo-imoveis'],
  6: ['Sistema todo: o protótipo não tem login nem permissões', '#/painel']
};

export function renderPendencias(ctx, el) {
  el.innerHTML = `
    ${cabecalho({ titulo: 'Pontos a confirmar com o Carlos', subtitulo: 'Implementados na versão mais simples e marcados com o selo "⚠ A confirmar" nas telas.', ctx })}
    <div class="cartao">
      <ul class="lista-pendencias">
        ${Object.entries(ctx.tabelas.pendencias).map(([n, pergunta]) => `<li>
          <span class="numero">${n}</span>
          <div><strong>${esc(pergunta)}</strong><br>
            <span class="texto-suave">Onde aparece: <a href="${ONDE[n][1]}">${esc(ONDE[n][0])}</a></span></div>
        </li>`).join('')}
      </ul>
    </div>`;
}

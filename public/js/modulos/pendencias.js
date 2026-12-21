/**
 * TELA "PONTOS A CONFIRMAR"
 * Reúne as perguntas em aberto com o Carlos (seção 7 do documento) e onde cada uma aparece.
 * Serve de roteiro para a apresentação.
 */
import { esc, selo } from '../util.js';
import { cabecalho } from '../crud.js';

// Os pontos já confirmados pelo Carlos ficam em src/tabelas.js (lista "confirmados").

// Onde cada ponto aparece no protótipo (para facilitar mostrar na apresentação).
const ONDE = {
  2: ['Compra e venda (tipo "Venda"), situação "Vendido" do imóvel e categoria "Venda de imóvel"', '#/compras'],
  5: ['Financeiro (categorias Energia e Água) e resumo por imóvel', '#/resumo-imoveis'],
  6: ['Sistema todo: o protótipo não tem login nem permissões', '#/painel'],
  7: ['Financeiro: hoje há a visão geral com filtro por categoria e por imóvel, e o resumo por imóvel', '#/lancamentos']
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
    </div>

    <h2 class="titulo-faltando">✓ Já confirmado com o Carlos</h2>
    <div class="cartao">
      <ul class="lista-pendencias lista-confirmados">
        ${ctx.tabelas.confirmados.map((c) => `<li>
          <span class="numero">✓</span>
          <div><strong>${/^\d+$/.test(c.numero) ? `Ponto ${esc(c.numero)}` : esc(c.numero)}</strong><br>${esc(c.texto)}</div>
        </li>`).join('')}
      </ul>
    </div>

    <h2 class="titulo-faltando">O que pode estar faltando (para decidir com o Carlos)</h2>
    <p class="subtitulo">Itens que ainda não estão no protótipo. Marcar o que entra na próxima versão.
      Nas telas, eles também aparecem com o selo ${selo('F1', ctx.tabelas)} no lugar onde entrariam.</p>
    <div class="cartao">
      <ul class="lista-pendencias lista-faltando">
        ${Object.entries(ctx.tabelas.itensFaltando).map(([codigo, item]) => `<li>
          <span class="numero">${esc(codigo)}</span>
          <div><strong>${esc(item.titulo)}</strong><br>
            ${esc(item.texto)}<br>
            <span class="texto-suave">Onde entraria: <a href="${item.link}">${esc(item.onde)}</a></span></div>
        </li>`).join('')}
      </ul>
    </div>`;
}

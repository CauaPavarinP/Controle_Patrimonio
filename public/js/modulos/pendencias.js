/**
 * TELA "PONTOS A CONFIRMAR"
 * Reúne as perguntas em aberto com o Carlos (seção 7 do documento) e onde cada uma aparece.
 * Serve de roteiro para a apresentação.
 */
import { esc, selo } from '../util.js';
import { cabecalho } from '../crud.js';

// Pontos que o Carlos já confirmou (saíram da lista de perguntas).
const CONFIRMADOS = [
  { numero: 1, texto: '"Locação (terceiros)" é a empresa alugando um imóvel de outra pessoa: sim. A empresa tem os dois casos.' }
];

// Onde cada ponto aparece no protótipo (para facilitar mostrar na apresentação).
const ONDE = {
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
      <p class="texto-suave" style="margin:12px 0 0">✓ Já confirmado${CONFIRMADOS.length > 1 ? 's' : ''}:
        ${CONFIRMADOS.map((c) => `ponto ${c.numero} – ${esc(c.texto)}`).join(' · ')}</p>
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

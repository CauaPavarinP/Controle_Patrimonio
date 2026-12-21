/**
 * MOTOR GENÉRICO DE CADASTRO (CRUD)
 * ---------------------------------
 * Em vez de escrever à mão a listagem, o formulário e o detalhe de cada módulo,
 * cada módulo (pasta /modulos) só DESCREVE seus campos num objeto "definição".
 * Este arquivo lê essa definição e desenha as telas.
 *
 * Principais propriedades de uma definição de módulo:
 *   colecao     nome da coleção na API ('imoveis', 'locacoes'...)
 *   titulo      título da tela;  singular: nome de um registro ("imóvel")
 *   selos       números dos pontos "A confirmar" exibidos no cabeçalho
 *   campos(ctx) lista de campos do formulário (ver "Tipos de campo" abaixo)
 *   colunas(ctx) colunas da listagem;  filtros(ctx): filtros da listagem
 *   rotulo(r, ctx) nome legível de um registro (usado em selects e títulos)
 *   detalheExtra(r, ctx) HTML extra na tela de detalhe (registros vinculados)
 *   vinculos(r, ctx) avisos mostrados antes de excluir
 *
 * Tipos de campo: texto, email, numero, moeda, data, select, simnao, checkbox,
 *   textarea, ref (escolher registro de outra coleção), info (só texto) e parcelas.
 * Opções úteis de um campo: obrigatorio, mostrarSe(r) (mostra só se a condição for verdadeira),
 *   ajuda, selo (nº do ponto "A confirmar"), largo, secao, formatar(valor, r, ctx),
 *   limpar (campos zerados quando este muda), atualizaConferencia (recalcula a soma das parcelas).
 * Validações (conferidas ao salvar): obrigatorio, min/max (número), positivo (número ou valor > 0),
 *   naoFuturo (data não pode passar de hoje), formato: { regex, mensagem } (texto), mascara: 'cep'.
 *   Campos de valor (R$) obrigatórios também precisam ser maiores que zero.
 * Outras opções do módulo: feminino (textos "Nova", "salva", "excluída"), validar(r, ctx) -> [erros],
 *   aposSalvar(salvo, original, ctx) -> endereço para onde ir depois de salvar (ou nada),
 *   aoMontarDetalhe(el, r, ctx) -> liga os botões próprios do módulo na tela de detalhe,
 *   antesDeSalvar(registro, ctx) -> campos calculados que entram no registro (ex.: situação automática).
 */
import { api } from './api.js';
import {
  esc, fmtMoeda, fmtData, selo, confirmar, aviso, tabelaHtml, normalizar, somarMeses, hojeISO, linkVoltar,
  fmtValorMascara, lerValorMascara, aplicarMascaraMoeda, aplicarMascaraCep,
  isoParaCampo, campoParaIso, aplicarMascaraData, lerCampoData, ehDataIso, ANO_MINIMO, ANO_MAXIMO
} from './util.js';

// Concordância dos textos: "Novo imóvel" x "Nova manutenção", "salvo" x "salva".
const novoOuNova = (def) => (def.feminino ? 'Nova' : 'Novo');
const fimOA = (def) => (def.feminino ? 'a' : 'o');
const comMaiuscula = (texto) => texto[0].toUpperCase() + texto.slice(1);

// Guarda os filtros de cada listagem enquanto o usuário navega (ex.: volta do detalhe e o filtro continua).
const estadoFiltros = {};

// ============================================================
// Funções auxiliares sobre os campos
// ============================================================

const camposDe = (def, ctx) => (typeof def.campos === 'function' ? def.campos(ctx) : def.campos);
const visivel = (campo, r, ctx) => !campo.mostrarSe || campo.mostrarSe(r, ctx);
const textoDe = (valor, r) => (typeof valor === 'function' ? valor(r) : valor);
const colecaoRef = (campo, r) => (typeof campo.ref === 'function' ? campo.ref(r) : campo.ref);
const vazio = (v) => v === undefined || v === null || v === '';
// Data ISO válida: no padrão aaaa-mm-dd, existe no calendário e tem ano entre 1900 e 2100.
const ehDataValida = (v) => ehDataIso(v) && campoParaIso(isoParaCampo(v)) === v;

/** Lista de opções de um select ou ref, sempre no formato [{ valor, rotulo }]. */
function opcoesDe(campo, r, ctx) {
  if (campo.tipo === 'ref') {
    const colecao = colecaoRef(campo, r);
    if (!colecao) return [];
    let registros = ctx.dados[colecao] || [];
    if (campo.filtroRef) registros = registros.filter((x) => campo.filtroRef(x, r, ctx));
    return registros.map((x) => ({ valor: String(x.id), rotulo: ctx.rotuloDe(colecao, x) }));
  }
  if (campo.tipo === 'simnao') return [{ valor: 'Sim', rotulo: 'Sim' }, { valor: 'Não', rotulo: 'Não' }];
  const opcoes = typeof campo.opcoes === 'function' ? campo.opcoes(r, ctx) : (campo.opcoes || []);
  return opcoes.map((o) => (typeof o === 'object' ? { valor: String(o.valor), rotulo: o.rotulo } : { valor: String(o), rotulo: String(o) }));
}

/** Valor de um campo pronto para exibir (R$, dd/mm/aaaa, nome do registro vinculado...). Retorna HTML. */
export function valorFormatado(campo, r, ctx) {
  const valor = r[campo.nome];
  if (campo.formatar) return campo.formatar(valor, r, ctx);
  if (vazio(valor)) return '<span class="texto-suave">—</span>';
  switch (campo.tipo) {
    case 'moeda': return fmtMoeda(valor);
    case 'data': return fmtData(valor);
    case 'checkbox': return valor ? 'Sim' : 'Não';
    case 'numero': return esc(Number(valor).toLocaleString('pt-BR'));
    case 'textarea': return esc(valor).replace(/\n/g, '<br>');
    case 'ref': {
      const colecao = colecaoRef(campo, r);
      const registro = ctx.porId(colecao, valor);
      return registro
        ? `<a href="#/${colecao}/${registro.id}">${esc(ctx.rotuloDe(colecao, registro))}</a>`
        : '<em class="texto-suave">(registro excluído)</em>';
    }
    case 'select': {
      const opcao = opcoesDe(campo, r, ctx).find((o) => o.valor === String(valor));
      return esc(opcao ? opcao.rotulo : valor);
    }
    default: return esc(valor);
  }
}

/** Cabeçalho padrão das telas: título, selos "A confirmar", subtítulo e botões. */
export function cabecalho({ titulo, subtitulo, selos = [], acoes = '', ctx }) {
  return `<div class="cabecalho">
    <div>
      <h1>${esc(titulo)} ${selos.map((n) => selo(n, ctx.tabelas)).join(' ')}</h1>
      ${subtitulo ? `<p class="subtitulo">${subtitulo}</p>` : ''}
    </div>
    <div class="acoes">${acoes}</div>
  </div>`;
}

// ============================================================
// LISTAGEM (com busca e filtros)
// ============================================================

export function renderLista(def, ctx, el, parametros = new URLSearchParams()) {
  const filtros = typeof def.filtros === 'function' ? def.filtros(ctx) : (def.filtros || []);

  // Valores iniciais dos filtros (só na primeira vez que a tela é aberta).
  if (!estadoFiltros[def.colecao]) {
    estadoFiltros[def.colecao] = { busca: '' };
    for (const f of filtros) estadoFiltros[def.colecao][f.nome] = f.padrao ? f.padrao() : '';
  }
  const estado = estadoFiltros[def.colecao];
  // Filtro vindo no endereço (ex.: link do Painel #/locacoes?aluguel=atrasado).
  for (const f of filtros) if (parametros.has(f.nome)) estado[f.nome] = parametros.get(f.nome);

  const htmlFiltros = filtros.map((f) => {
    const opcoes = typeof f.opcoes === 'function' ? f.opcoes(ctx) : f.opcoes;
    return `<label>${esc(f.rotulo)}<select data-filtro="${f.nome}">
      <option value="">${esc(f.rotuloTodos || 'Todos')}</option>
      ${opcoes.map((o) => {
        const valor = typeof o === 'object' ? o.valor : o;
        const rotulo = typeof o === 'object' ? o.rotulo : o;
        return `<option value="${esc(valor)}" ${String(estado[f.nome]) === String(valor) ? 'selected' : ''}>${esc(rotulo)}</option>`;
      }).join('')}
    </select></label>`;
  }).join('');

  el.innerHTML = `
    ${cabecalho({
      titulo: def.titulo,
      subtitulo: def.subtitulo,
      selos: def.selos,
      ctx,
      acoes: `<a class="btn btn-primario" href="#/${def.colecao}/novo">+ ${novoOuNova(def)} ${esc(def.singular)}</a>`
    })}
    ${def.abas ? def.abas('lista') : ''}
    <div class="filtros">
      <label class="busca">Buscar<input type="search" data-filtro="busca" placeholder="Digite para buscar…" value="${esc(estado.busca)}"></label>
      ${htmlFiltros}
    </div>
    <div id="topo-lista"></div>
    <p class="contador" id="contador"></p>
    <div id="tabela-lista"></div>`;

  const colunas = def.colunas(ctx);

  // Aplica busca + filtros e redesenha só a tabela (não a tela toda), para não perder o foco do campo.
  const atualizar = () => {
    let registros = [...ctx.dados[def.colecao]];
    if (estado.busca) {
      const termo = normalizar(estado.busca);
      registros = registros.filter((r) => normalizar(def.busca ? def.busca(r, ctx) : def.rotulo(r, ctx)).includes(termo));
    }
    for (const f of filtros) {
      if (estado[f.nome]) registros = registros.filter((r) => f.aplicar(r, estado[f.nome], ctx));
    }
    if (def.ordenar) registros.sort((a, b) => def.ordenar(a, b, ctx));

    el.querySelector('#topo-lista').innerHTML = def.topoLista ? def.topoLista(registros, ctx, estado) : '';
    el.querySelector('#contador').textContent =
      `${registros.length} de ${ctx.dados[def.colecao].length} registro(s)`;
    el.querySelector('#tabela-lista').innerHTML = tabelaHtml(colunas.map((c) => ({ ...c, valor: (r) => c.valor(r, ctx) })), registros, {
      href: (r) => `#/${def.colecao}/${r.id}`,
      classeLinha: def.classeLinha ? (r) => def.classeLinha(r, ctx) : null,
      vazio: 'Nenhum registro encontrado com esses filtros.'
    });
  };

  el.querySelectorAll('[data-filtro]').forEach((campo) => {
    campo.addEventListener('input', () => { estado[campo.dataset.filtro] = campo.value; atualizar(); });
  });
  atualizar();
}

// ============================================================
// FORMULÁRIO (criar e editar)
// ============================================================

/** HTML de um campo do formulário. */
function htmlCampo(campo, r, ctx) {
  const id = `f_${campo.nome}`;
  const rotulo = textoDe(campo.rotulo, r);
  const ajuda = textoDe(campo.ajuda, r);
  const htmlAjuda = ajuda ? `<small>${ajuda}</small>` : '';
  const classeLargura = campo.largo || campo.tipo === 'textarea' ? 'campo-largo' : '';
  const label = `<label for="${id}">${esc(rotulo)}${campo.obrigatorio ? ' <span class="obrig">*</span>' : ''} ${campo.selo ? selo(campo.selo, ctx.tabelas) : ''}</label>`;
  const valor = r[campo.nome] ?? '';
  const atributos = `id="${id}" data-campo="${campo.nome}"`;

  switch (campo.tipo) {
    case 'info':
      return `<div class="campo campo-largo"><div class="info">${textoDe(campo.texto, r)}</div></div>`;

    case 'parcelas':
      return `<div class="campo campo-largo">${label}${htmlEditorParcelas(r)}</div>`;

    case 'checkbox':
      return `<div class="campo campo-check"><input type="checkbox" ${atributos} ${valor ? 'checked' : ''}>
        <label for="${id}">${esc(rotulo)}</label>${htmlAjuda}</div>`;

    case 'select':
    case 'simnao':
    case 'ref': {
      const opcoes = opcoesDe(campo, r, ctx);
      // Se o valor atual não existe mais nas opções (ex.: mudou o tipo e a categoria antiga não vale), limpa.
      if (!vazio(valor) && !opcoes.some((o) => o.valor === String(valor))) r[campo.nome] = '';
      const atual = String(r[campo.nome] ?? '');
      return `<div class="campo ${classeLargura}">${label}
        <select ${atributos}>
          <option value="">${campo.obrigatorio ? 'Selecione…' : '(nenhum)'}</option>
          ${opcoes.map((o) => `<option value="${esc(o.valor)}" ${o.valor === atual ? 'selected' : ''}>${esc(o.rotulo)}</option>`).join('')}
        </select>${htmlAjuda}</div>`;
    }

    case 'textarea':
      return `<div class="campo campo-largo">${label}<textarea ${atributos}>${esc(valor)}</textarea>${htmlAjuda}</div>`;

    case 'moeda':
      return `<div class="campo ${classeLargura}">${label}
        <div class="campo-moeda"><span>R$</span><input type="text" inputmode="numeric" data-moeda ${atributos} value="${esc(fmtValorMascara(valor))}" placeholder="0,00"></div>${htmlAjuda}</div>`;

    case 'numero':
      return `<div class="campo ${classeLargura}">${label}<input type="number" step="${campo.passo || 'any'}" ${campo.min !== undefined ? `min="${campo.min}"` : ''} ${campo.max !== undefined ? `max="${campo.max}"` : ''} ${atributos} value="${esc(valor)}">${htmlAjuda}</div>`;

    case 'data':
      return `<div class="campo ${classeLargura}">${label}<input type="text" inputmode="numeric" maxlength="10" data-data placeholder="dd/mm/aaaa" ${atributos} value="${esc(isoParaCampo(valor))}">${htmlAjuda}</div>`;

    default: { // texto, email
      const lista = campo.sugestoes ? `list="lista_${campo.nome}"` : '';
      const datalist = campo.sugestoes
        ? `<datalist id="lista_${campo.nome}">${campo.sugestoes.map((s) => `<option value="${esc(s)}">`).join('')}</datalist>` : '';
      const mascara = campo.mascara ? `data-mascara="${campo.mascara}" inputmode="numeric"` : '';
      return `<div class="campo ${classeLargura}">${label}<input type="${campo.tipo === 'email' ? 'email' : 'text'}" ${atributos} ${lista} ${mascara} value="${esc(valor)}" ${campo.placeholder ? `placeholder="${esc(campo.placeholder)}"` : ''}>${datalist}${htmlAjuda}</div>`;
    }
  }
}

/** Editor das parcelas de um contrato de compra e venda. */
function htmlEditorParcelas(r) {
  const parcelas = r.parcelas || [];

  return `
    <div class="parcelas-gerador">
      <label>Quantidade<input type="number" min="1" id="gerar_qtd" placeholder="Ex.: 12"></label>
      <label>Valor de cada parcela<input type="text" inputmode="numeric" data-moeda id="gerar_valor" placeholder="0,00"></label>
      <label>1º vencimento<input type="text" inputmode="numeric" maxlength="10" data-data placeholder="dd/mm/aaaa" id="gerar_venc"></label>
      <button type="button" class="btn" data-acao="gerar-parcelas">Gerar parcelas mensais</button>
      <button type="button" class="btn" data-acao="adicionar-parcela">+ Adicionar uma parcela</button>
    </div>
    ${parcelas.length ? `<div class="tabela-container"><table class="tabela-parcelas">
      <thead><tr><th>Nº</th><th>Vencimento</th><th>Valor (R$)</th><th>Paga?</th><th></th></tr></thead>
      <tbody>${parcelas.map((p, i) => `<tr>
        <td>${i + 1}</td>
        <td><input type="text" inputmode="numeric" maxlength="10" data-data placeholder="dd/mm/aaaa" data-parcela="${i}" data-parcela-campo="vencimento" value="${esc(isoParaCampo(p.vencimento))}"></td>
        <td><input type="text" inputmode="numeric" data-moeda data-parcela="${i}" data-parcela-campo="valor" value="${esc(fmtValorMascara(p.valor))}"></td>
        <td><input type="checkbox" data-parcela="${i}" data-parcela-campo="pago" ${p.pago ? 'checked' : ''}></td>
        <td><button type="button" class="btn btn-pequeno btn-perigo" data-acao="remover-parcela" data-indice="${i}">Remover</button></td>
      </tr>`).join('')}</tbody></table></div>` : '<p class="texto-suave">Nenhuma parcela. Se o pagamento foi à vista, deixe sem parcelas.</p>'}
    ${htmlConferencia(r)}`;
}

/** Linha que confere se entrada + parcelas = valor total do contrato. */
function htmlConferencia(r) {
  const somaParcelas = (r.parcelas || []).reduce((s, p) => s + Number(p.valor || 0), 0);
  const somaContrato = Number(r.entradaValor || 0) + somaParcelas;
  const total = Number(r.valorTotal || 0);
  const confere = Math.abs(somaContrato - total) < 0.01;
  return `<p class="conferencia ${confere ? 'valor-entrada' : 'valor-saida'}">
      Entrada + parcelas = <strong>${fmtMoeda(somaContrato)}</strong> · Valor total do contrato = <strong>${fmtMoeda(total)}</strong>
      ${confere ? '✓ confere' : '⚠ não confere com o valor total'}
    </p>`;
}

/**
 * Preenche o formulário aberto com dados vindos de fora.
 * PONTO DE EXTENSÃO para a futura leitura de documentos por IA (ver src/servicos/leitura-documentos.js):
 * a IA devolverá um objeto { nomeDoCampo: valor } e esta função coloca os valores no formulário.
 */
let formularioAberto = null;
export function preencherComDadosExtraidos(dadosExtraidos) {
  if (!formularioAberto) return;
  Object.assign(formularioAberto.rascunho, dadosExtraidos);
  formularioAberto.redesenhar();
}

export function renderFormulario(def, ctx, el, id, parametros) {
  const original = id ? ctx.porId(def.colecao, id) : null;
  if (id && !original) { el.innerHTML = '<p>Registro não encontrado.</p>'; return; }

  // "rascunho" guarda o que está sendo digitado. Só vai para o servidor ao clicar em Salvar.
  const rascunho = original ? structuredClone(original) : (def.novo ? def.novo(ctx) : {});
  // Permite abrir o formulário já preenchido, ex.: #/manutencoes/novo?imovelId=3 (botão no detalhe do imóvel).
  for (const [chave, valor] of parametros) rascunho[chave] = /^\d+(\.\d+)?$/.test(valor) ? Number(valor) : valor;

  const voltar = original ? `#/${def.colecao}/${original.id}` : `#/${def.colecao}`;
  let erros = [];

  const redesenhar = () => {
    const campos = camposDe(def, ctx).filter((c) => visivel(c, rascunho, ctx));
    // Agrupa os campos por seção, na ordem em que aparecem.
    const secoes = [];
    for (const c of campos) {
      const nome = c.secao || 'Dados';
      let secao = secoes.find((s) => s.nome === nome);
      if (!secao) secoes.push(secao = { nome, campos: [] });
      secao.campos.push(c);
    }
    const posicaoRolagem = window.scrollY;
    const idEmFoco = el.contains(document.activeElement) ? document.activeElement.id : null;
    el.innerHTML = `
      ${cabecalho({
        titulo: `${original ? 'Editar' : novoOuNova(def)} ${def.singular}`,
        subtitulo: original ? esc(def.rotulo(original, ctx)) : def.subtitulo,
        selos: def.selos,
        ctx,
        acoes: linkVoltar(voltar, 'Cancelar')
      })}
      ${def.aceitaLeituraDocumento ? `<div class="cartao ia-futuro">
          <button type="button" class="btn" disabled>📄 Preencher a partir de um documento</button>
          <span>Em breve: enviar o documento e a IA preenche os campos encontrados. (Fora do escopo do protótipo.)</span>
          ${def.seloLeituraDocumento ? selo(def.seloLeituraDocumento, ctx.tabelas) : ''}
        </div>` : ''}
      ${erros.length ? `<div class="erros"><strong>Corrija antes de salvar:</strong><ul>${erros.map((e) => `<li>${esc(e)}</li>`).join('')}</ul></div>` : ''}
      <form id="formulario" novalidate>
        ${secoes.map((s) => `<div class="cartao form-secao"><h2>${esc(s.nome)}</h2>
          <div class="form-grade">${s.campos.map((c) => htmlCampo(c, rascunho, ctx)).join('')}</div></div>`).join('')}
        <div class="barra-form">
          ${linkVoltar(voltar, 'Cancelar')}
          <button type="submit" class="btn btn-primario">Salvar</button>
        </div>
      </form>`;
    window.scrollTo(0, posicaoRolagem);
    if (idEmFoco) el.querySelector(`#${idEmFoco}`)?.focus();
  };

  formularioAberto = { rascunho, redesenhar };

  // ----- Eventos (registrados uma vez só no elemento pai; funcionam mesmo após redesenhar) -----

  const lerCampo = (alvo) => {
    const campo = camposDe(def, ctx).find((c) => c.nome === alvo.dataset.campo);
    if (!campo) return null;
    if (campo.tipo === 'checkbox') rascunho[campo.nome] = alvo.checked;
    else if (campo.tipo === 'moeda') rascunho[campo.nome] = lerValorMascara(alvo.value); // "1.234,56" -> 1234.56
    else if (campo.tipo === 'data') rascunho[campo.nome] = lerCampoData(alvo.value); // "17/12/2026" -> "2026-12-17"
    else if (campo.tipo === 'numero') rascunho[campo.nome] = alvo.value === '' ? '' : Number(alvo.value);
    else rascunho[campo.nome] = alvo.value;
    // "limpar": campos que perdem o sentido quando este muda (ex.: trocar "Ligado a" limpa o registro escolhido).
    for (const outro of campo.limpar || []) rascunho[outro] = '';
    return campo;
  };

  const lerParcela = (alvo) => {
    const parcela = rascunho.parcelas[Number(alvo.dataset.parcela)];
    const nome = alvo.dataset.parcelaCampo;
    if (nome === 'pago') {
      parcela.pago = alvo.checked;
      parcela.dataPagamento = alvo.checked ? (parcela.dataPagamento || hojeISO()) : null;
    }
    else if (nome === 'valor') parcela.valor = lerValorMascara(alvo.value);
    else if (nome === 'vencimento') parcela.vencimento = lerCampoData(alvo.value);
    else parcela[nome] = alvo.value;
  };

  // Atualiza só a linha de conferência das parcelas (sem redesenhar o formulário e sem perder o foco).
  const atualizarConferencia = () => {
    const conferencia = el.querySelector('.conferencia');
    if (conferencia) conferencia.outerHTML = htmlConferencia(rascunho);
  };

  // "input": enquanto digita, só guarda o valor (sem redesenhar, para não perder o foco).
  el.oninput = (e) => {
    // Campos de valor (R$): formata com ponto e vírgula enquanto digita, antes de ler o valor.
    if (e.target.hasAttribute('data-moeda')) aplicarMascaraMoeda(e.target);
    // Campos de data: coloca as barras (dd/mm/aaaa) enquanto digita.
    if (e.target.hasAttribute('data-data')) aplicarMascaraData(e.target);
    // CEP: deixa só números e coloca o hífen.
    if (e.target.dataset.mascara === 'cep') aplicarMascaraCep(e.target);
    if (e.target.dataset.campo) {
      const campo = lerCampo(e.target);
      if (campo?.atualizaConferencia) atualizarConferencia();
    }
    if (e.target.dataset.parcela !== undefined) { lerParcela(e.target); atualizarConferencia(); }
  };

  // "change": ao escolher uma opção num select/checkbox, redesenha o formulário,
  // porque outros campos podem aparecer ou sumir (ex.: Urbano x Rural).
  // Campos de texto/número NÃO redesenham: senão o valor digitado no próximo campo se perderia.
  el.onchange = (e) => {
    if (!e.target.dataset.campo) return;
    const campo = lerCampo(e.target);
    if (campo && ['select', 'simnao', 'ref', 'checkbox'].includes(campo.tipo)) redesenhar();
  };

  el.onclick = (e) => {
    const botao = e.target.closest('[data-acao]');
    if (!botao) return;
    rascunho.parcelas = rascunho.parcelas || [];
    if (botao.dataset.acao === 'gerar-parcelas') {
      const qtd = Number(el.querySelector('#gerar_qtd').value);
      const valor = Number(lerValorMascara(el.querySelector('#gerar_valor').value));
      const primeiro = campoParaIso(el.querySelector('#gerar_venc').value);
      if (!qtd || !valor || !primeiro) { aviso('Informe quantidade, valor e um 1º vencimento válido (dd/mm/aaaa).', 'erro'); return; }
      rascunho.parcelas = Array.from({ length: qtd }, (_, i) => ({
        numero: i + 1, vencimento: somarMeses(primeiro, i), valor, pago: false
      }));
    }
    if (botao.dataset.acao === 'adicionar-parcela') {
      const ultima = rascunho.parcelas[rascunho.parcelas.length - 1];
      rascunho.parcelas.push({
        numero: rascunho.parcelas.length + 1,
        vencimento: ultima?.vencimento ? somarMeses(ultima.vencimento, 1) : hojeISO(),
        valor: ultima?.valor || '',
        pago: false
      });
    }
    if (botao.dataset.acao === 'remover-parcela') rascunho.parcelas.splice(Number(botao.dataset.indice), 1);
    redesenhar();
  };

  el.onsubmit = async (e) => {
    e.preventDefault();
    const campos = camposDe(def, ctx).filter((c) => visivel(c, rascunho, ctx) && c.tipo !== 'info');

    // 1) Validação: campos obrigatórios visíveis precisam estar preenchidos.
    erros = campos.filter((c) => c.obrigatorio && vazio(rascunho[c.nome]))
      .map((c) => `"${textoDe(c.rotulo, rascunho)}" é obrigatório.`);
    // 2) Datas: precisam existir no calendário e ter ano entre 1900 e 2100.
    const msgData = `use dd/mm/aaaa, com ano entre ${ANO_MINIMO} e ${ANO_MAXIMO}`;
    const hoje = hojeISO();
    for (const c of campos) {
      const v = rascunho[c.nome];
      const nome = `"${textoDe(c.rotulo, rascunho)}"`;
      if (c.tipo === 'data' && !vazio(v) && !ehDataValida(v)) {
        erros.push(`${nome}: data inválida (${msgData}).`);
      } else if (c.tipo === 'data' && c.naoFuturo && !vazio(v) && v > hoje) {
        erros.push(`${nome} não pode ser depois de hoje (${fmtData(hoje)}).`);
      }
      // Números (áreas, ano, dia de vencimento): limites e "maior que zero".
      if (c.tipo === 'numero' && !vazio(v)) {
        if (Number.isNaN(Number(v))) erros.push(`${nome}: número inválido.`);
        else if (c.positivo && Number(v) <= 0) erros.push(`${nome} deve ser maior que zero.`);
        else if (c.min !== undefined && Number(v) < c.min) erros.push(`${nome} não pode ser menor que ${c.min}.`);
        else if (c.max !== undefined && Number(v) > c.max) erros.push(`${nome} não pode ser maior que ${c.max}.`);
      }
      // Valores em R$: obrigatórios (ou marcados como "positivo") precisam ser maiores que zero.
      if (c.tipo === 'moeda' && !vazio(v) && Number(v) <= 0 && (c.obrigatorio || c.positivo)) {
        erros.push(`${nome} deve ser maior que zero.`);
      }
      // Textos com formato fixo (ex.: CEP 00000-000).
      if (c.formato && !vazio(v) && !c.formato.regex.test(String(v))) erros.push(`${nome}: ${c.formato.mensagem}`);
      if (c.tipo === 'parcelas') {
        (rascunho.parcelas || []).forEach((p, i) => {
          if (vazio(p.vencimento) && vazio(p.valor)) return; // linha em branco: é descartada
          if (vazio(p.vencimento)) erros.push(`Parcela ${i + 1}: informe o vencimento.`);
          else if (!ehDataValida(p.vencimento)) erros.push(`Parcela ${i + 1}: vencimento inválido (${msgData}).`);
          if (vazio(p.valor) || Number(p.valor) <= 0) erros.push(`Parcela ${i + 1}: o valor deve ser maior que zero.`);
        });
      }
    }
    // 3) Regras específicas do módulo (só depois que as datas estão certas).
    if (!erros.length && def.validar) erros.push(...def.validar(rascunho, ctx));
    if (erros.length) { redesenhar(); window.scrollTo(0, 0); return; }

    // 4) Monta o registro só com os campos VISÍVEIS.
    //    Ex.: se mudou de Rural para Urbano, o CIB/NIRF antigo não é salvo junto.
    const registro = {};
    for (const c of campos) {
      let valor = rascunho[c.nome];
      if (c.tipo === 'ref') valor = vazio(valor) ? null : Number(valor);
      else if (c.tipo === 'checkbox') valor = Boolean(valor);
      else if (c.tipo === 'parcelas') {
        valor = (valor || [])
          .filter((p) => p.vencimento || p.valor)
          .sort((a, b) => String(a.vencimento).localeCompare(String(b.vencimento)))
          .map((p, i) => ({ numero: i + 1, vencimento: p.vencimento, valor: Number(p.valor || 0), pago: Boolean(p.pago),
            dataPagamento: p.pago ? (p.dataPagamento || null) : null }));
      } else if (vazio(valor)) valor = null;
      registro[c.nome] = valor;
    }

    // Campos calculados pelo módulo (ex.: registro simples de manutenção já entra como "Concluída").
    if (def.antesDeSalvar) Object.assign(registro, def.antesDeSalvar(registro, ctx) || {});

    // 5) Envia para o servidor.
    try {
      const salvo = original
        ? await api.atualizar(def.colecao, original.id, registro)
        : await api.criar(def.colecao, registro);
      aviso(`${comMaiuscula(def.singular)} salv${fimOA(def)} com sucesso.`);
      // Alguns módulos oferecem um próximo passo (ex.: criar o lançamento da parcela paga).
      const destino = def.aposSalvar ? await def.aposSalvar(salvo, original, ctx) : null;
      location.hash = destino || `#/${def.colecao}/${salvo.id}`;
    } catch (erro) {
      aviso(`Não foi possível salvar: ${erro.message}`, 'erro');
    }
  };

  redesenhar();
}

// ============================================================
// DETALHE (ver um registro, editar e excluir)
// ============================================================

export function renderDetalhe(def, ctx, el, id) {
  const r = ctx.porId(def.colecao, id);
  if (!r) { el.innerHTML = `<p>Registro não encontrado.</p>${linkVoltar(`#/${def.colecao}`)}`; return; }

  const campos = camposDe(def, ctx).filter((c) =>
    visivel(c, r, ctx) && !['info', 'parcelas'].includes(c.tipo) && !c.ocultarNoDetalhe);
  const secoes = [];
  for (const c of campos) {
    const nome = c.secao || 'Dados';
    let secao = secoes.find((s) => s.nome === nome);
    if (!secao) secoes.push(secao = { nome, campos: [] });
    secao.campos.push(c);
  }

  el.innerHTML = `
    ${cabecalho({
      titulo: def.rotulo(r, ctx),
      subtitulo: esc(def.titulo),
      selos: def.selos,
      ctx,
      acoes: `${linkVoltar(`#/${def.colecao}`)}
        <a class="btn" href="#/${def.colecao}/${r.id}/editar">✎ Editar</a>
        <button type="button" class="btn btn-perigo" id="btn-excluir">🗑 Excluir</button>`
    })}
    ${def.alertaDetalhe ? def.alertaDetalhe(r, ctx) : ''}
    ${secoes.map((s) => `<div class="cartao"><h2>${esc(s.nome)}</h2><dl class="grade-detalhe">
      ${s.campos.map((c) => `<div class="${c.largo || c.tipo === 'textarea' ? 'largo' : ''}">
        <dt>${esc(textoDe(c.rotuloDetalhe || c.rotulo, r))} ${c.selo ? selo(c.selo, ctx.tabelas) : ''}</dt>
        <dd>${valorFormatado(c, r, ctx)}</dd></div>`).join('')}
    </dl></div>`).join('')}
    ${def.detalheExtra ? def.detalheExtra(r, ctx) : ''}`;

  el.querySelector('#btn-excluir').addEventListener('click', async () => {
    const vinculos = def.vinculos ? def.vinculos(r, ctx) : [];
    const ok = await confirmar({
      titulo: `Excluir ${def.singular}?`,
      mensagem: `"${def.rotulo(r, ctx)}" será excluíd${fimOA(def)}. Esta ação não pode ser desfeita.`,
      detalhes: vinculos.length ? ['Atenção, existem registros ligados a ele:', ...vinculos, 'Eles continuarão existindo, mas ficarão sem este vínculo.'] : []
    });
    if (!ok) return;
    try {
      await api.excluir(def.colecao, r.id);
      aviso('Registro excluído.');
      location.hash = `#/${def.colecao}`;
    } catch (erro) {
      aviso(`Não foi possível excluir: ${erro.message}`, 'erro');
    }
  });
  // Botões próprios do módulo no detalhe (ex.: "Marcar como paga" nas parcelas).
  if (def.aoMontarDetalhe) def.aoMontarDetalhe(el, r, ctx);
}

// ============================================================
// Bloco de "registros relacionados" (usado no detalhe do imóvel, contratos etc.)
// ============================================================

export function secaoRelacionada({ titulo, registros, colunas, colecao, linkNovo, vazio: textoVazio, rodape, seloHtml = '' }) {
  return `<div class="cartao">
    <h2><span class="titulo-secao">${esc(titulo)} <span class="badge">${registros.length}</span> ${seloHtml}</span>
      ${linkNovo ? `<a class="btn btn-pequeno" href="${linkNovo}">+ Adicionar</a>` : ''}</h2>
    ${tabelaHtml(colunas, registros, { href: (r) => `#/${colecao}/${r.id}`, vazio: textoVazio || 'Nada vinculado.', rodape })}
  </div>`;
}

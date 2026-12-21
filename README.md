# Gestão Patrimonial – Protótipo

Protótipo navegável de um sistema para controlar **imóveis, bens móveis, contratos de locação, contratos de compra e venda, manutenção, financeiro e documentos**, tudo num lugar só.

> ⚠️ **É só um protótipo.** Serve para o Carlos clicar, ver o fluxo e dizer o que quer diferente antes de construir o sistema de verdade. Todos os dados são **fictícios** (nomes, CPFs, CNPJs, endereços e matrículas inventados).

---

## Como rodar no seu computador

Pré-requisito: **Node.js 18 ou mais novo** (`node -v` mostra a versão instalada).

1. Instale as dependências (só uma vez; baixa o `express` para a pasta `node_modules`):

```bash
npm install
```

2. Ligue o servidor:

```bash
npm start
```

3. Abra no navegador: **http://localhost:3000**

Para desligar, aperte `Ctrl + C` no terminal.

### Voltar aos dados de exemplo

Tudo o que você cria, edita ou exclui fica salvo em `data/dados.json`. Para voltar ao estado original (bom fazer antes de cada apresentação), use o botão **"↺ Restaurar dados de exemplo"** no menu lateral ou rode:

```bash
npm run restaurar
```

---

## O que tem no protótipo

| Menu | O que faz |
|---|---|
| **Painel** | Quantidade de imóveis e bens móveis, imóveis por situação, locações vencendo em 60 dias, compras com saldo a pagar e entradas/saídas/saldo do mês. |
| **Bens imóveis** | Ficha baseada em "Bens e Direitos" do IR (Grupo 01). Campos mudam conforme Urbano/Rural, registro em cartório e tipo do imóvel. O detalhe mostra **tudo ligado ao imóvel**: contratos, manutenções, lançamentos (com resultado) e documentos. |
| **Bens móveis** | Só veículos (Grupo 02, código 01): tipo (carro, moto, caminhão, outro), marca, modelo, ano, placa, RENAVAM, aquisição e situação. |
| **Locação** | Proprietário (gera entrada) e Terceiros (gera saída). Contratos que vencem em até 60 dias ficam destacados. |
| **Compra e venda** | Contrato particular antes da escritura: entrada, parcelas (gerador automático de parcelas mensais), marcação de parcelas pagas, quanto já foi pago e quanto falta. |
| **Financeiro** | Lançamentos de entrada e saída com filtros (mês, tipo, categoria e imóvel), resumo do mês e **resumo por imóvel** (receita, despesas e resultado). |
| **Manutenção** | Duas formas, escolhidas no início: **Registro simples** (imóvel, data, descrição e valor; já entra como concluída) e **Acompanhar serviço** (prestador, contato, situação Pendente/Em andamento/Concluída e datas de abertura e conclusão). Em aberto ficam destacadas. |
| **Documentos** | Lista simulada (sem upload real) com vínculo a imóvel, contrato ou lançamento. |
| **Pontos a confirmar** | As perguntas em aberto com o Carlos e onde cada uma aparece. |

Todo cadastro tem: **listagem com busca e filtros, detalhe, criar, editar e excluir (com confirmação)**.

Os pontos ainda não validados aparecem nas telas com o selo **⚠ A confirmar**. Passe o mouse sobre ele para ver a pergunta.

---

## Tecnologia e estrutura de pastas

- **Servidor:** Node.js + Express (uma API REST simples).
- **Telas:** HTML, CSS e JavaScript puro (sem framework), em uma única página com rotas no `#` da URL.
- **Dados:** arquivo JSON. **Sem banco de dados.**

```
controle_patrimonio/
├── server.js                  # Servidor: entrega as telas e a API /api/...
├── package.json               # Dependências (express) e comandos (npm start, npm run restaurar)
├── data/
│   ├── dados-exemplo.json     # Dados de exemplo originais (versionados no Git)
│   └── dados.json             # Dados em uso (criado na 1ª execução; fora do Git)
├── src/
│   ├── repositorio.js         # ÚNICO lugar que lê/grava os dados  ← trocar aqui pelo PostgreSQL
│   ├── tabelas.js             # Listas fixas: códigos da Receita, categorias, situações, pontos a confirmar
│   └── servicos/
│       └── leitura-documentos.js  # Ponto reservado para a futura leitura de documentos por IA
├── scripts/
│   └── restaurar-dados.js     # Usado pelo "npm run restaurar"
└── public/                    # Tudo o que roda no navegador
    ├── index.html             # Página base com o menu lateral
    ├── css/estilo.css         # Visual (cores no topo do arquivo, em :root)
    └── js/
        ├── app.js             # Navegação: lê o # da URL e chama a tela certa
        ├── api.js             # Funções que conversam com o servidor (fetch)
        ├── crud.js            # "Motor" genérico: listagem, formulário e detalhe de qualquer cadastro
        ├── util.js            # Formatação (R$, datas, m²/ha), selos, janelas, regras compartilhadas
        └── modulos/           # Um arquivo por módulo, descrevendo campos, colunas e filtros
            ├── imoveis.js  moveis.js  locacoes.js  compras.js
            ├── financeiro.js  manutencoes.js  documentos.js
            └── painel.js  pendencias.js
```

### Como o código está organizado (para manter depois)

1. **Camadas separadas:** telas (`public/js`) → API (`server.js`) → repositório (`src/repositorio.js`) → arquivo JSON.
   As telas **nunca** acessam o arquivo diretamente. Para ir para o **PostgreSQL**, basta reescrever as funções de `repositorio.js` (`listar`, `buscarPorId`, `criar`, `atualizar`, `excluir`) com SQL, mantendo os mesmos nomes. As telas não mudam.
2. **Cadastros descritos, não programados um a um:** cada arquivo em `public/js/modulos/` só descreve os campos (tipo, obrigatório, quando aparece etc.). O `crud.js` monta a listagem, o formulário e o detalhe. Para adicionar um campo, normalmente basta incluir uma linha em `campos`.
3. **Listas fixas num lugar só:** para mudar uma categoria, um código ou uma situação, edite `src/tabelas.js`.
4. **Leitura de documentos por IA (futuro):** `src/servicos/leitura-documentos.js` explica onde encaixar. No navegador, a função `preencherComDadosExtraidos()` do `crud.js` já coloca no formulário aberto os campos que a IA devolver. Os formulários de imóveis, locação, compra e venda e financeiro já mostram o botão (desativado) "Preencher a partir de um documento".

### Formatos

- Valores: `R$ 1.234,56` · Datas exibidas como `dd/mm/aaaa` (guardadas como `aaaa-mm-dd`) · Áreas em `m²` ou `ha`.
- Campos de valor em reais têm máscara: digita-se só números e o campo formata sozinho, com os centavos nas duas últimas casas (`123456` → `1.234,56`). Internamente o valor é guardado como número (`1234.56`).
- Campos de data têm máscara `dd/mm/aaaa` (digita-se só números e as barras entram sozinhas), em qualquer idioma do navegador. Ao salvar, o sistema recusa datas que não existem (ex.: 31/02) e anos fora de 1900 a 2100.

---

## Decisões tomadas no protótipo (revisar com o Carlos)

Escolhas feitas pela opção mais simples, onde o documento não definia:

1. **Locação de terceiros com imóvel fora do cadastro:** uma caixa "O imóvel não está no cadastro" mostra um campo de endereço no próprio contrato.
2. **Situação do imóvel** (Próprio, Alugado...) é alterada **manualmente**. Ela não muda sozinha quando se cria um contrato.
3. **Parcela paga não gera lançamento automático** no financeiro. O lançamento é manual, mas os botões "+ Novo" no detalhe do contrato já abrem o lançamento preenchido (contrato, imóvel, tipo e categoria).
4. **O sistema não cria cobranças mensais de aluguel previstas:** o financeiro registra só o que foi efetivamente pago ou recebido.
5. **Entrada da compra conta como paga** quando a data dela já chegou (ou não foi informada).
6. **Vínculo do imóvel com o contrato de compra e venda** fica guardado só no contrato (para não repetir a informação). O imóvel mostra o contrato no detalhe.
7. **Bens móveis:** só veículos (código 01 do Grupo 02), confirmado com o Carlos.
8. **Documentos:** cada documento tem **um** vínculo (imóvel, contrato de locação, contrato de compra e venda ou lançamento).
9. **Exclusão:** antes de excluir, o sistema avisa o que está ligado ao registro. Os registros ligados continuam existindo, só perdem o vínculo.
10. **Nome do sistema:** "Gestão Patrimonial" (genérico, até definir o nome da empresa).
11. **Códigos da Receita:** a lista do Grupo 01 veio do documento. A do Grupo 02 foi montada de memória. **As duas devem ser conferidas** na tabela oficial do IRPF (`src/tabelas.js`).

---

## Pendências

### Pontos a confirmar com o Carlos (selo "⚠ A confirmar" nas telas)

2. A empresa só compra imóveis, ou também vende?
5. Contas de energia e água: quem paga nos imóveis alugados, a empresa ou o inquilino?
6. Quem vai usar o sistema e o que cada um pode ver?
7. Despesas: o Carlos quer uma visão geral, "mas podendo validar por conta". O que é "por conta": por tipo de despesa, por imóvel ou por conta bancária? (Hoje: visão geral com filtro por categoria e por imóvel.)

**Já confirmado com o Carlos** (os outros pontos mantêm o número original):

- **Ponto 1:** "Locação (terceiros)" é a empresa alugando um imóvel de outra pessoa. A empresa tem os dois casos.
- **Ponto 3:** a manutenção tem as duas opções, registro simples e acompanhamento do serviço.
- **Ponto 4:** documentos fiscais e contábeis são só para controle e guarda. Não precisa de relatório.
- **Bens móveis:** só carros e veículos. Por isso o item F6 (aeronave e embarcação) foi descartado.

Mais as decisões da seção anterior, que também precisam do "de acordo" dele.

### O que pode estar faltando (itens F, para decidir com o Carlos)

Itens que **ainda não estão no protótipo** (não implementados). Ficam na tela "Pontos a confirmar", com numeração própria, e com o selo "⚠ A confirmar" no lugar onde entrariam.

| Item | O que é | Onde entraria |
|---|---|---|
| F1 | É uma empresa só ou um grupo de empresas? Se for grupo, cada bem indicaria a empresa dona (e talvez o percentual de participação) | Fichas de imóveis e de bens móveis, só se for grupo |
| F2 | Valores por ano no padrão do IR (31/12 do ano anterior e atual, benfeitorias) | Ficha de imóveis (e móveis) |
| F3 | Modelo de escritura (aguardando Carlos/Jessica) | Ficha de imóveis e "Preencher a partir de um documento" |
| F4 | Bens móveis ligados ao Financeiro, Manutenção e Documentos (IPVA, seguro, revisão) | Detalhe do bem móvel e demais módulos |
| F5 | Dados da venda de bem móvel (data, valor, comprador) | Ficha de bens móveis |
| F7 | Documentos de bens móveis ("Bem móvel" em "Ligado a" e tipo CRLV) | Documentos |
| F8 | Categorias ITR, IPVA, seguro, licenciamento, ITBI, escritura/cartório | Categorias de lançamento |
| F9 | Garantia da locação e aviso de reajuste | Contratos de locação e Painel |
| F10 | Situação "Vendido – a receber" | Situação do imóvel |

### Regras do protótipo (para conferir com o Carlos)

- **Aluguel atrasado:** contrato de locação ativo, o dia de vencimento deste mês já passou e não há lançamento de aluguel (recebido ou pago) ligado ao contrato neste mês. Aparece no Painel, na lista de locações e no detalhe do contrato. Só confere o mês atual.
- **Resumos do Financeiro:** *Receitas operacionais* (aluguel recebido, outras entradas) − *Despesas* = *Resultado operacional*. *Aporte do sócio* e *Venda de imóvel* entram no caixa, mas ficam fora do resultado. *Parcela de compra de imóvel* é **investimento**, não despesa. *Saldo de caixa* = todas as entradas − todas as saídas.
- **Parcela paga × lançamento:** ao marcar uma parcela como paga (no detalhe ou na edição do contrato), o sistema oferece criar o lançamento já preenchido. O detalhe do contrato confere parcelas pagas × lançamentos ligados, só a partir do mês do primeiro lançamento do Financeiro (pagamentos anteriores não são conferidos).
- **Situação do imóvel:** "Locado a inquilino" = a empresa é a locadora (antes se chamava "Alugado para terceiros"). O tipo de locação "Terceiros" continua significando que a empresa aluga **de** alguém.
- **Validações ao salvar:** valores e áreas maiores que zero, datas que existem (e, onde faz sentido, não depois de hoje), CEP 00000-000, matrícula obrigatória quando o imóvel é registrado, tipo do imóvel compatível com urbano/rural, fim da locação depois do início.

### O que é só protótipo (não existe ainda)

- Banco de dados real (hoje é um arquivo JSON).
- Login, usuários e permissões.
- Upload e armazenamento de arquivos.
- Leitura de documentos por IA.
- Publicação (deploy) em servidor.
- Validação de CPF/CNPJ, busca de endereço pelo CEP e máscaras de digitação.

### Sugestões de próximos passos

1. **Validar o protótipo com o Carlos** e ajustar campos, telas e regras (principalmente os 6 pontos acima).
2. **Banco PostgreSQL:** modelar as tabelas a partir das coleções (`imoveis`, `moveis`, `locacoes`, `compras` + `parcelas`, `manutencoes`, `lancamentos`, `documentos`) e reescrever `src/repositorio.js`.
3. **Login e permissões**, conforme a resposta do ponto 6.
4. **Upload de documentos** (armazenamento em nuvem) ligado ao cadastro de Documentos.
5. **Leitura de documentos por IA:** enviar escritura/contrato/comprovante e preencher o formulário com o que for encontrado, usando o ponto de extensão já preparado.
6. **Relatórios** (por imóvel, por período). Relatório para a contabilidade não é necessário (ponto 4 confirmado).
7. **Publicação** em um servidor com backup automático.

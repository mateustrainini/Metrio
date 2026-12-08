# Contexto do projeto Metrio

## Visão geral

Metrio é um aplicativo de controle financeiro pessoal em português (Brasil). Ele registra ganhos, despesas e movimentações entre caixa e economia, mostra saldos e gastos por mês, e exporta um resumo mensal em PDF.

O produto é uma aplicação web estática feita com HTML, CSS e JavaScript tradicional. A mesma interface é empacotada para Android usando Capacitor. Não há servidor de aplicação, API ou banco de dados remoto: os registros ficam no `localStorage` do navegador/WebView do dispositivo.

## Funcionalidades

- Cadastro de ganhos nas categorias Salário, Vale Transporte e Outros.
- Cadastro de despesas nas categorias Alimentação, Transporte, Lazer e Outros.
- Edição de despesas e ganhos; exclusão com uma confirmação que identifica o registro.
- Movimentação de valores entre caixa e economia.
- Seleção de mês para consultar despesas, ganhos e resumo.
- Cards com caixa disponível, saldo de transporte, economia, gastos comuns, gastos com transporte e total de gastos.
- Gráfico de pizza de despesas por categoria e gráfico de despesas por mês.
- Geração de PDF do mês selecionado, com ganhos, gastos, saldo (ganhos menos gastos), gráfico de pizza e listas de ganhos e despesas lado a lado. As listas continuam em páginas adicionais quando necessário.

## Arquitetura e fluxo de execução

O ponto de entrada web é [`www/index.html`](./www/index.html). Ele define a estrutura da interface e carrega os scripts em sequência. A ordem importa, pois são scripts clássicos que compartilham funções e dados no escopo global:

1. [`www/script.js`](./www/script.js) carrega os dados, constrói o filtro mensal, calcula o resumo e renderiza a tabela de despesas.
2. [`www/modalAddEarning.js`](./www/modalAddEarning.js) e [`www/modalAddExpense.js`](./www/modalAddExpense.js) implementam os formulários de cadastro.
3. [`www/modalEditEconomy.js`](./www/modalEditEconomy.js) registra movimentações de economia.
4. [`www/modalEditExpense.js`](./www/modalEditExpense.js) edita despesas.
5. [`www/modalEarnings.js`](./www/modalEarnings.js) abre a lista de ganhos e implementa sua edição e exclusão.
6. Chart.js é carregado de uma CDN, seguido por [`www/charts.js`](./www/charts.js), que desenha os gráficos.
7. [`www/pdf-lib.min.js`](./www/pdf-lib.min.js) disponibiliza a distribuição de navegador do pdf-lib localmente; [`www/pdfConfig.js`](./www/pdfConfig.js) usa essa biblioteca para montar e baixar o relatório mensal.

Os modais são criados dinamicamente no DOM. Após cadastros, edições e exclusões, os dados são salvos e a interface é atualizada.

O estilo visual e o comportamento responsivo estão em [`www/style.css`](./www/style.css). Ícones da interface vêm de Bootstrap Icons via jsDelivr.

## Dados e persistência

O estado da aplicação é salvo sob a chave `controle-de-gastos-data` no `localStorage`. O objeto persistido contém:

- `earnings`: ganhos com `id`, descrição, categoria, valor, data (`createdAt`) e chave do mês.
- `expenses`: despesas com `id`, descrição, categoria, valor, data formatada, data ISO e chave do mês.
- `economies`: movimentações de economia com `id`, operação (`add` ou `rem`), valor, data e mês.
- `summary`: último resumo calculado, incluindo os saldos e totais exibidos.

As chaves mensais usam o formato `AAAA-MM`. Para dados antigos sem a chave `month`, o código tenta obtê-la a partir da data. Ganhos e despesas são filtrados pelo mês selecionado; o resumo é recalculado e salvo na inicialização e quando o mês muda.

Como a persistência é local, os dados não são sincronizados entre navegadores ou dispositivos. Limpar os dados do navegador/WebView pode apagá-los.

A chave legada `controle-de-gastos-data` é mantida para preservar os registros que já existem no `localStorage`.

## Cálculo financeiro

O cálculo principal fica em `recalcSummary()` em [`www/script.js`](./www/script.js):

- Ganhos de transporte alimentam um saldo separado.
- Salário alimenta o caixa; ganhos de outras categorias também são somados ao caixa.
- A operação `add` transfere valor do caixa para economia. `rem` transfere valor de economia de volta ao caixa.
- Despesas são processadas cronologicamente. Despesas de transporte consomem primeiro o saldo de transporte; o restante consome caixa e, por fim, economia.
- O total de gastos é dividido entre transporte e demais categorias para os cards.

O saldo apresentado nos cards representa recursos restantes por origem. O saldo mostrado no PDF, por sua vez, é calculado como total bruto de ganhos menos total bruto de despesas; movimentações internas entre caixa e economia não são ganhos nem gastos.

## Gráficos e PDF

[`www/charts.js`](./www/charts.js) usa Chart.js para:

- Desenhar um gráfico de pizza com despesas do mês selecionado, por categoria.
- Desenhar uma visão de despesas agregadas por mês para um ano de referência.

O PDF é criado no navegador pelo pdf-lib, sem envio de dados a um serviço. Ele captura o canvas do gráfico de pizza, compõe uma página A4 com cards de totais e organiza as listas em duas colunas. O arquivo baixado segue o padrão `resumo-financeiro-AAAA-MM.pdf`.

O pdf-lib é carregado de um arquivo local em `www` para que a biblioteca faça parte dos recursos web empacotados pelo Capacitor. Chart.js e Bootstrap Icons ainda dependem de CDNs.

## Aplicativo Android

O projeto Android fica em [`android/`](./android/) e é uma aplicação Capacitor com uma `MainActivity` que estende `BridgeActivity`. A configuração de origem está em [`capacitor.config.json`](./capacitor.config.json), na raiz, e aponta para `www/`. `npx cap sync android` gera a cópia de runtime em `android/app/src/main/assets/capacitor.config.json` e sincroniza os recursos web para a plataforma. O wrapper Gradle e os recursos nativos estão em `android/`.

Configuração observada:

- Capacitor Android, CLI e Core: 8.4.0.
- Android Gradle Plugin: 8.13.0.
- Gradle Wrapper: 8.14.3.
- `minSdkVersion`: 24; `compileSdkVersion` e `targetSdkVersion`: 36.
- Compatibilidade Java configurada para Java 21.
- A permissão de Internet está declarada no Manifest.
- O `appId`, o `applicationId` e o esquema Android estão alinhados como `com.mt.metrio`. A mudança do identificador Android pode fazer o sistema tratar a versão como outro aplicativo; confirme a estratégia de atualização antes de substituir instalações existentes.

O tutorial [`tutorial_atualizar_app_capacitor.md`](./tutorial_atualizar_app_capacitor.md) descreve a sincronização dos recursos web com `npx cap sync` e a abertura do Android Studio.

## Dependências e execução

As dependências são declaradas em [`package.json`](./package.json):

- `@capacitor/android`, `@capacitor/cli` e `@capacitor/core` 8.4.0.
- `pdf-lib` 1.17.1.
- `@capacitor/assets` 3.0.5 como dependência de desenvolvimento.

Não há scripts npm de desenvolvimento, build web ou teste. Para visualizar a interface, sirva a pasta `www` por um servidor web ou abra `www/index.html`. Para Android, execute `npx cap sync android` na raiz do projeto quando quiser sincronizar os recursos e abra a plataforma com `npx cap open android`.

## Estrutura principal

```text
Metrio/
├── assets/                 # Imagens de origem da marca/ícones
├── capacitor.config.json   # Configuração de origem do Capacitor
├── android/                # Projeto nativo Android e configuração Capacitor
├── www/
│   ├── assets/icon.png     # Cópia web do ícone/favicon
│   ├── index.html          # Entrada e estrutura da interface
│   ├── script.js           # Estado, persistência, resumo, filtro e despesas
│   ├── modal*.js           # Cadastro, edição e visualização em modais
│   ├── charts.js           # Gráficos Chart.js
│   ├── pdfConfig.js        # Montagem e download do relatório PDF
│   ├── pdf-lib.min.js      # Biblioteca PDF para navegador
│   └── style.css           # Estilos e responsividade
├── package.json            # Dependências npm
└── tutorial_atualizar_app_capacitor.md
```
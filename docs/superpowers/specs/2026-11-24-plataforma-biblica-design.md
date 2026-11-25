# Plataforma de Formação Bíblica — Documento de Planejamento (v1)

*Status: APROVADO pelo usuário em 2026-11-24.*
*Legenda: **[Decisão sua]** = respondido por você · **[Proposta minha]** = escolha técnica minha, que você pode corrigir.*

---

## 1. Visão consolidada

Uma escola bíblica pessoal e privada que acompanhe você por anos. Ela começa pelos fundamentos (ler a Bíblia inteira entendendo o contexto, saber o que são as Escrituras, aprender a interpretar) e cresce em direção a teologia, pregação e formação pastoral.

Princípios:
- **Ensinar a pensar, não entregar respostas.** Toda explicação aponta para o texto bíblico, para que você confira por conta própria.
- **Separação visível** entre o que o texto diz, o que é consenso, o que é debatido e o que é hipótese.
- **Neutralidade doutrinária** nos temas que dividem os cristãos, inclusive nos temas próprios do pentecostalismo **[Decisão sua]**.
- **Funciona sem internet e sem custo.**

A **primeira versão (v1)** entrega: o leitor bíblico com anotações, o acompanhamento da leitura da Bíblia inteira, duas trilhas de estudo e o estudo aprofundado de passagens.

## 2. Perfil do usuário e objetivos

**[Decisão sua]**
- Uso pessoal, sem fins comerciais, com um único usuário.
- Nível de conhecimento 1 de 5. Leitura da Bíblia em andamento (parou em 2 Reis), sem formação teológica formal. Frequenta cultos e EBD.
- Ensina na Escola Bíblica Infantil duas vezes por mês.
- Tradição pentecostal, seguindo a declaração de fé da denominação.
- Objetivo: crescimento pessoal, sem prazo nem destino formal. Tem um mentor (pastor), mas não precisa de relatórios para ele.
- Tempo de estudo variável. Quer um app que **não cobre metas**, apenas mostre de onde continuar.
- Aprende bem com todos os formatos: texto, perguntas, exercícios e vídeos indicados.
- Não usa nenhum software bíblico hoje.
- Uso ideal: abrir o app, ler e entender o versículo e seu contexto.

## 3. Requisitos funcionais aprovados (v1)

### 3.1 Leitor bíblico
- Navegação rápida por livro, capítulo e versículo, e ir direto a uma referência digitada ("Jo 3.16", "1Co 13", "Rm 8:28-30").
- Busca por palavra, expressão ou frase, sem distinguir acentos nem maiúsculas, com filtro por testamento e por livro.
- Histórico de leitura, favoritos, **marcações coloridas** e **anotações** por versículo ou por trecho.
- **Painel lateral fixo** **[Decisão sua]** com abas: *Contexto* (do livro e do capítulo), *Minhas notas* e *Marcações*. No celular, o painel vira uma gaveta que sobe da parte de baixo da tela.
- Os trechos entre `[colchetes]` da ARA, que marcam variantes de manuscritos, recebem uma explicação ao passar o mouse ou tocar.
- Tema claro e escuro **[Decisão sua]**, além de ajuste do tamanho da letra.

### 3.2 Acompanhamento da leitura da Bíblia
- Marcar capítulos como lidos. O progresso começa com Gênesis até 2 Reis 1 já marcados como lidos (ponto de partida a confirmar na configuração inicial).
- Botão "Continuar leitura" na tela inicial. Sem metas nem cobranças **[Decisão sua]**.
- Visão geral do progresso por livro e pela Bíblia inteira.

### 3.3 Trilhas de estudo
- Duas trilhas na v1: **Introdução às Escrituras** e **Como interpretar a Bíblia (básico)**, com 10 a 12 aulas cada.
- Cada aula traz: objetivos, leitura bíblica, explicação, vídeos do YouTube indicados (links externos opcionais; **[Proposta minha]** só entram links que eu tenha aberto e conferido durante o desenvolvimento, de canais identificáveis, e você pode acrescentar os seus no app), **teste curto** e **pergunta aberta** **[Decisão sua]**.
- Indicação de progresso por aula e por trilha.

### 3.4 Estudo aprofundado de passagem
- Roteiro guiado para estudar uma passagem escolhida. Em cada etapa, o app mostra o conteúdo disponível e você escreve o que observou:
  1. Observação: o que o texto diz.
  2. Contexto imediato: o que vem antes e depois.
  3. Contexto do livro: autor, destinatários, propósito.
  4. Contexto histórico e cultural.
  5. Gênero literário.
  6. Estrutura e ideia central.
  7. Conexões com outras passagens.
  8. Aplicação coerente com o sentido do texto.
- **Conteúdo de cada etapa [Proposta minha]:** não há texto pré-escrito por passagem. As etapas 3 e 4 reaproveitam a introdução do livro e o contexto do capítulo. As etapas 5 e 6 trazem orientação geral por gênero e perguntas-guia. Na etapa 7, você liga as passagens que encontrar, já que referências cruzadas ficam para o futuro. O valor está no roteiro e na sua escrita.
- Os estudos são salvos, ficam disponíveis para revisão e podem ser retomados.
- **Sem idiomas originais na v1** **[Decisão sua]**.

### 3.5 Confiabilidade do conteúdo **[Decisão sua — modelo de verificação em camadas]**
- Selos em cada afirmação ou bloco: 📖 *O texto diz* · ✅ *Consenso* · ⚖️ *Debatido* · 🔍 *Hipótese acadêmica*.
- Toda afirmação traz a referência bíblica que a sustenta, e um clique abre a passagem.
- Botão **"Isso parece errado"**: registra a dúvida e marca o trecho para revisão.
- Lista **"Levar ao pastor"**: reúne dúvidas para conversar com o mentor. É opcional e não gera relatório.

### 3.6 Dados e conta
- Login e sincronização entre PC e celular pelo **Supabase** **[Decisão sua]**.
- **Cópia de segurança automática** **[Decisão sua]**. O Supabase já funciona como cópia. Além disso, no PC (Chrome ou Edge), o app grava um arquivo de cópia numa pasta escolhida por você, como uma pasta do OneDrive ou Google Drive. No celular (**Xiaomi Poco X6 Pro, Android** **[Decisão sua]**, usando o Chrome), a cópia é exportada manualmente.
- Exportação e importação de todos os seus dados num arquivo único (JSON).

## 4. Estrutura dos módulos educacionais

**[Proposta minha]** Modelo do conteúdo:

```
Trilha → Unidade → Aula → { objetivos, leitura bíblica, explicação (com selos),
                            recursos (vídeos/livros indicados), teste, pergunta aberta }
```

- Cada trilha tem um **nível** (1 a 4) e **pré-requisitos** sugeridos, que não bloqueiam o acesso.
- O conteúdo fica em arquivos de texto (Markdown) dentro do projeto. Cada arquivo tem um cabeçalho com: fontes consultadas, status de revisão, nível e referências bíblicas usadas.
- O mesmo modelo serve para todas as 18 trilhas futuras, sem mudar o programa.

## 5. Organização do currículo

**[Proposta minha]** Os níveis abaixo são um mapa. Apenas o Nível 1 entra na v1.

| Nível | Trilhas |
|---|---|
| **1 — Fundamentos** (v1) | Leitura guiada da Bíblia · Introdução às Escrituras · Como interpretar a Bíblia (básico) |
| 2 — Panorama | Panorama do AT · Panorama do NT · História e contexto dos livros · Geografia e cultura · Memorização |
| 3 — Ferramentas | Hermenêutica · Teologia bíblica · Homilética · Ensino (inclui EBI) |
| 4 — Aprofundamento | Exegese · Teologia sistemática · História da Igreja · Apologética · Ética cristã |
| 5 — Ministério | Teologia e prática pastoral · Aconselhamento e discipulado |
| 6 — Idiomas | Introdução ao hebraico · Introdução ao grego |

**Esboço das aulas da v1** (a confirmar quando o conteúdo for escrito):
- *Introdução às Escrituras:* o que é a Bíblia · AT e NT · como os livros estão organizados · como ler referências · cânon (como os livros foram reconhecidos) · inspiração e autoridade · manuscritos e traduções (e por que a ARA tem colchetes) · as traduções em português · a grande história da Bíblia · gêneros literários · como estudar com constância.
- *Como interpretar a Bíblia (básico):* por que interpretar · observar antes de interpretar · contexto imediato · contexto do livro · contexto histórico · gêneros (narrativa, lei, poesia, profecia, evangelho, epístola) · Bíblia explica Bíblia · erros comuns (versículo isolado, alegoria indevida) · da interpretação à aplicação · exercício completo numa passagem.

**Critério de conclusão de uma aula** **[Proposta minha]**: pelo menos 70% de acertos no teste e a pergunta aberta respondida e autoavaliada.

## 6. Principais fluxos de uso

1. **Abrir o app:** a tela inicial mostra "Continuar leitura" (próximo capítulo), "Continuar aula" e os estudos recentes.
2. **Ler um capítulo:** o texto aparece no centro e o painel ao lado mostra o contexto do capítulo. Ao clicar num versículo, abre-se um menu para marcar, anotar, favoritar, estudar a passagem ou dizer que algo parece errado. Ao final, um botão marca o capítulo como lido.
3. **Fazer uma aula:** ler a aula, abrir as passagens citadas, responder o teste com explicação de cada resposta, escrever a resposta aberta, comparar com a resposta modelo e se autoavaliar.
4. **Estudar uma passagem:** escolher a referência e seguir o roteiro de oito etapas. O estudo é salvo.
5. **Buscar:** digitar uma palavra ou referência na barra de busca, sempre visível no topo.
6. **Registrar uma dúvida:** usar "parece errado" ou "levar ao pastor", e depois consultar a lista na área de notas.

## 7. Interface e navegação

**[Decisão sua]** tema claro e escuro e painel lateral fixo. **[Proposta minha]** a estrutura abaixo. A aparência (cores, fontes, estilo) será proposta com a skill de design, e **mostrarei telas de exemplo para você escolher antes de construir**.

```
┌─────────┬────────────────────────────────┬──────────────────┐
│ Início  │  [ Buscar / ir para referência ] │  Contexto │ Notas │
│ Bíblia  │                                │  ──────────────  │
│ Trilhas │   2 Reis 5                      │  2 Reis — autor,  │
│ Estudos │   ¹ Naamã, comandante do...     │  época, propósito │
│ Notas   │   ² ...                         │  Capítulo 5: ...  │
│ ⚙       │                                │                  │
└─────────┴────────────────────────────────┴──────────────────┘
```

No celular, a barra da esquerda vira um menu inferior e o painel vira uma gaveta. A leitura usa uma fonte confortável para textos longos.

## 8. Arquitetura técnica

**[Decisão sua]**: site no **GitHub Pages público e gratuito**, instalável no PC e no celular (PWA), sincronização pelo **Supabase**, **Opção A** (o app funciona primeiro no aparelho e sincroniza depois). **[Proposta minha]**: os detalhes abaixo.

| Camada | Escolha |
|---|---|
| Interface | React + TypeScript + Vite |
| Instalação e uso sem internet | PWA (service worker com cache de todo o app e dos textos) |
| Dados locais | IndexedDB (banco do navegador) via Dexie |
| Busca | Índice gerado na publicação, normalizado para ignorar acentos e maiúsculas, carregado sob demanda |
| Sincronização | Supabase (login por código de 6 dígitos enviado por e-mail, que funciona também no app instalado no iPhone + Postgres com Row Level Security, para que só a sua conta acesse os seus dados) |
| Conteúdo de estudo | Arquivos Markdown no repositório, validados na publicação |
| Publicação | GitHub Actions: valida, converte, testa e publica no Pages |
| Testes | Vitest (unidade) e Playwright (fluxos completos, inclusive no tamanho de celular) |

**Sincronização [Proposta minha]:** cada registro (nota, marcação etc.) tem um identificador único e uma data de alteração. Quando o mesmo registro é alterado em dois aparelhos, vence a alteração mais recente, e a versão anterior fica guardada localmente para recuperação. Exclusões são marcadas como excluídas, em vez de apagadas na hora. O app funciona normalmente sem conexão e sincroniza quando ela volta.

**Python, FastAPI e Electron** deixam de fazer parte do projeto: o GitHub Pages não roda servidor, e o PWA substitui o Electron.

## 9. Integração com o ARA.sqlite

- **Os arquivos originais nunca são alterados.** São abertos apenas para leitura.
- **Criptografia desde o primeiro dia [Decisão sua]:**
  - Os arquivos `.sqlite` **nunca entram no repositório** (ficam fora do controle de versão).
  - Um script roda no seu PC, converte os textos, gera o índice de busca e **criptografa tudo** com AES-256, usando uma chave derivada de uma frase-senha sua. Só a versão criptografada vai para o repositório e para o site.
  - Em cada aparelho, a frase-senha é pedida **uma única vez**. Depois disso, os textos ficam guardados no aparelho.
  - Para checar as referências do conteúdo, a publicação automática decifra os textos usando a frase-senha guardada como segredo do GitHub, que não é visível publicamente.
  - **Limite:** isso protege contra acesso casual e contra cópia, mas não contra um ataque dirigido a uma senha fraca. Por isso a frase-senha precisa ser longa, de 4 ou mais palavras.
- Na publicação, um script lê o `ARA.sqlite` e gera:
  - um arquivo por livro;
  - o índice de busca;
  - a tabela de livros, com abreviações em português (o banco não tem abreviações, então elas são criadas no app).
- **Verificação automática** a cada publicação: 66 livros, 31.104 versículos, nenhum versículo vazio, sem duplicados nem lacunas. Se algo falhar, a publicação é interrompida.
- **Camada de traduções substituível:** acrescentar ARC, NAA ou NTLH depois, ou criptografar os textos, não exige mudar o app. As anomalias já encontradas nessas traduções estão registradas:
  - NAA: faltam versículos e há capítulos gravados como número decimal.
  - NTLH: versículos agrupados aparecem repetidos e 2 Sm 23 tem numeração errada.
  - ARC: há um versículo a mais em Jz 5:32.
- Interpretador de referências: aceita "Jo 3.16", "João 3:16", "1Co 13", "1 Coríntios 13.4-7", "Gn 1–3".

## 10. Criação e validação do conteúdo educacional

**[Decisão sua]**: o conteúdo é escrito por IA (Claude, durante o desenvolvimento) e passa pela verificação em camadas. Regras **[Proposta minha]**:

1. Toda afirmação de fato ou de interpretação traz um selo e pelo menos uma referência bíblica.
2. No Nível 1, o conteúdo fica no que é **consenso** entre tradições. Temas debatidos aparecem como ⚖️, com as posições lado a lado, cada uma com sua base bíblica e as tradições que a defendem.
3. **Nunca inventar citações.** Os livros indicados para aprofundar serão apenas obras reais e conhecidas, de várias tradições, inclusive pentecostais. Se houver dúvida de que a obra existe, ela não é citada.
4. **Checagem automática na publicação:** toda referência bíblica do conteúdo precisa existir no banco. Referência quebrada interrompe a publicação.
5. **Segunda leitura por IA** de cada texto, procurando erros, afirmações sem apoio e falta de neutralidade.
6. Status no cabeçalho de cada texto: *rascunho → checado por IA → lido por você → (opcional) conversado com o mentor*. O app mostra esse status.
7. O botão "parece errado" alimenta uma fila de revisão.
8. **Como a revisão volta aos arquivos [Proposta minha]:** suas marcações de "lido" e "parece errado" são dados seus, sincronizados pelo Supabase e mostrados por cima do status do arquivo. O app exporta a fila de revisão num arquivo. Numa sessão de desenvolvimento, eu leio esse arquivo e corrijo o conteúdo. Você nunca edita arquivos técnicos.

**Definição de "v1 pronta" [Proposta minha]:** o software completo (etapas 1 a 7 e 9), a introdução aos 66 livros, as duas trilhas e o contexto de capítulo de 2 Reis até o fim de Ester, ou seja, a sua leitura atual. Os demais contextos de capítulo (cerca de 1.100) serão publicados aos poucos depois da v1, e o app mostra "contexto em preparação" onde ainda não houver.

**Ordem de produção [Proposta minha]:**
1. Introdução aos 66 livros (necessária para o painel de contexto).
2. Contexto dos capítulos de 2 Reis 1 até Apocalipse.
3. Trilha Introdução às Escrituras.
4. Trilha Interpretação básica.
5. Contexto dos capítulos de Gênesis a 1 Reis.

## 11. Avaliações e acompanhamento

- **Teste curto:** múltipla escolha com explicação de cada alternativa, certa ou errada. Inclui identificar o livro e o contexto e interpretar um trecho, não só decorar.
- **Pergunta aberta:** você escreve a resposta, depois vê uma **resposta modelo e critérios de avaliação**, e se autoavalia (atendeu, atendeu em parte, não atendeu). Sem IA ao vivo, essa é a forma honesta de corrigir.
- **Revisão:** as perguntas que você errou voltam em revisões posteriores.
- **Progresso:** por aula, por trilha e pela leitura da Bíblia, mostrado na tela inicial e na área de progresso. Sem cobranças.
- *Futuro:* correção da pergunta aberta por IA opcional.

## 12. Etapas de desenvolvimento

| # | Etapa | Entrega verificável |
|---|---|---|
| 0 | Telas de exemplo (design) | Você escolhe a aparência |
| 1 | Fundação | Repositório, publicação automática no Pages, conversão do ARA com verificação de integridade |
| 2 | Leitor | Navegação, leitura, busca, referências, temas, uso sem internet |
| 3 | Dados pessoais locais | Marcações, notas, favoritos, histórico, acompanhamento da leitura |
| 4 | Conta e sincronização | Login, sincronização PC e celular, cópia automática, exportação e importação |
| 5 | Motor de conteúdo | Painel de contexto, selos, "parece errado", "levar ao pastor" |
| 6 | Trilhas e avaliações | Aulas, testes, pergunta aberta, revisão, progresso |
| 7 | Estudo aprofundado | Roteiro de oito etapas, estudos salvos |
| 8 | Conteúdo | Produção na ordem da seção 10, em paralelo às etapas 6 e 7 |
| 9 | Acabamento | Testes no celular, acessibilidade, desempenho |

Ao final de cada etapa, você recebe algo que já pode usar e testar.

## 13. Critérios de qualidade e aceitação

- Os 31.104 versículos estão presentes e conferidos automaticamente.
- Depois da primeira abertura, um capítulo abre em menos de 0,2 s e a busca responde em menos de 0,3 s, num celular comum.
- O app funciona sem internet: leitura, busca, notas, aulas e estudos.
- **Nenhum dado é perdido:** testes automatizados de sincronização com edições em dois aparelhos e sem conexão. A exportação seguida de importação recupera tudo.
- Nenhuma referência quebrada no conteúdo, e todo texto tem selos e status.
- Contraste e navegação por teclado dentro do padrão de acessibilidade WCAG AA.
- Os fluxos da seção 6 passam nos testes automatizados, em tamanho de PC e de celular (Chrome no Windows e no Android).
- Nenhum texto bíblico legível no repositório nem no site publicado. Isso é verificado automaticamente.

## 14. Dependências, riscos e limitações

| Risco | Impacto | Mitigação |
|---|---|---|
| **Textos da SBB num site público** | Redistribuição de texto com direitos autorais | Criptografados desde o primeiro dia **[Decisão sua]**. A licença formal fica para você resolver depois |
| Esquecer a frase-senha | Não é possível liberar os textos num aparelho novo | Os arquivos `.sqlite` originais continuam no seu PC: basta gerar de novo com uma frase-senha nova. Guarde a frase-senha num lugar seguro |
| O Supabase gratuito **pausa o projeto após cerca de 7 dias sem uso** | A sincronização para até você reativar o projeto no painel do Supabase | O app funciona offline mesmo assim. O app avisa quando a sincronização falhar. Opcional: uma tarefa automática no GitHub que acessa o Supabase periodicamente para mantê-lo ativo |
| Erros no conteúdo gerado por IA | Aprendizado errado | Verificação em camadas (seção 10) |
| Volume de conteúdo | Prazo | Produção priorizada. O app é útil desde a etapa 2 |
| Xiaomi (HyperOS) pode encerrar apps em segundo plano e limpar dados do navegador | Sincronização atrasada; perda de dados locais | Instalar o app pelo **Chrome**, não pelo navegador da Xiaomi. O app sincroniza ao abrir. Com o Supabase, nada se perde |
| Planos gratuitos podem mudar | Custo inesperado | Exportação completa a qualquer momento. O Supabase pode ser trocado |

## 15. V1 e versões futuras

**V1:** leitor com anotações e marcações · acompanhamento da leitura da Bíblia · trilhas de Introdução às Escrituras e Interpretação básica · estudo aprofundado de passagem · selos de certeza, "parece errado" e "levar ao pastor" · login, sincronização e cópia de segurança · tema claro e escuro · instalável e utilizável sem internet.

**Futuro** (a ordem será decidida por você no momento adequado **[Decisão sua]**): comparação de traduções (ARC, NAA, NTLH) · memorização com revisão espaçada · preparação de aulas para a EBI · preparação de sermões · biblioteca pessoal · IA ao vivo opcional (professor e consultor) · idiomas originais · trilhas dos níveis 2 a 6 · referências cruzadas (dados abertos traduzidos) · avaliação diagnóstica · relatórios de evolução.

---

## Alternativas consideradas

- **Armazenamento:** A (funciona no aparelho e sincroniza) **— escolhida**, porque é a única que funciona sem internet, rápida no celular e com sincronização. B (SQLite no navegador) é mais pesada no celular. C (tudo online) não funciona sem internet.
- **Hospedagem:** GitHub Pages público **— escolhida por você**. Cloudflare Pages com login seria privado e gratuito. O PC de casa com Tailscale dependeria do PC ligado.
- **Sincronização:** Supabase **— escolhida por você**. Um repositório do GitHub seria a alternativa sem conta nova. Sem sincronização seria o mais simples.
- **IA:** conteúdo pronto como base **— escolhida**. IA local no PC tem qualidade baixa. Planos gratuitos na nuvem ficam para o futuro, como opção.

## O que fica a critério do desenvolvedor

As bibliotecas de apoio, a organização interna do código, o formato dos arquivos convertidos, a estratégia de cache e os detalhes dos testes. Tudo isso deve respeitar este documento.

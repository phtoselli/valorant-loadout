# Loadout Builder

Montador de inventário de VALORANT 100% web: sem backend e sem banco de dados.
Os dados vêm da API pública [valorant-api.com](https://valorant-api.com) e as suas configurações ficam no `localStorage` do navegador.

## Funcionalidades

- **Coleção:** grade de armas no layout do cliente (pistolas · SMG/escopetas · fuzis/corpo a corpo · precisão/pesadas) e coluna de identidade com card, nível, nome#tag, título e 4 sprays.
- **Tela da arma:** lista de skins com busca e filtro por edição (Select, Deluxe, Premium, Exclusive, Ultra), variantes (chromas), níveis com vídeo de prévia, chaveiros e botão **Equipar**.
- **Info da arma** (modal): preço, dano por distância (cabeça/corpo/pernas), disparos para abater com e sem escudo, cadência, velocidade de corrida, tempo de equipar e recarga, pente, penetração e disparo alternativo (ADS, rajada, explosão aérea).
- **Agentes:** tela no estilo da seleção de agente, com grade de ícones, filtro por função, nome, função, kit de habilidades (C/Q/E/X/passiva) e botão **Travar**, que abre o dossiê completo.
- **Mapas:** mesmo layout da tela de agentes, com filtro por modo (padrão, mata-mata, duelo, outros), bombsites, coordenadas, codinome interno e mecânicas de cada mapa. O minimapa é interativo: os callouts aparecem posicionados e coloridos por região, ligados à lista ao lado.
- **Configurações → Mira:** arsenal de miras (clique para copiar o código), criador com prévia ao vivo, importação de códigos e miras salvas no navegador.
- **Vários inventários:** criar, duplicar, renomear, excluir e alternar entre eles pelo botão no topo.
- **Compartilhar por link:** o ícone de compartilhar, ao lado de **Renomear** em cada item da lista de inventários, copia um link curto (`#/compartilhar/…`) com o inventário inteiro: skins, variantes, níveis, chaveiros, card, título e sprays. Quem abre vê tudo, só para leitura, e pode salvar uma cópia. O link é comprimido e validado ao abrir, porque é tratado como dado não confiável.
- **Custo estimado em VP:** soma o preço padrão de loja de cada edição das skins equipadas (faca custa o dobro). Skins de passe, gratuitas e padrão não entram na conta.
- **Importar/exportar JSON:** um inventário ou todos de uma vez. Ao importar, os itens recebem novos ids, então nada é sobrescrito.
- **Cards por origem:** filtros de passe de batalha, gratuitos, contratos de agente, passes de evento, coleções, esports, limitados e outros. Dentro de cada filtro dá para escolher o passe, o agente ou o evento.
- **Três idiomas:** PT-BR, EN-US e ES-ES, com bandeira no seletor. A interface usa i18next e os dados do jogo vêm traduzidos da API.
- **Sem rolagem no desktop:** cada tela cabe na janela a partir de 981×560. Listas longas rolam dentro do próprio painel e, em telas menores, a página rola normalmente.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # gera dist/ estático (base relativa, funciona em qualquer host/GitHub Pages)
```

## Deploy na Cloudflare Workers (plano gratuito)

Em produção: **https://valorant-loadout.pedrotoselli.com** (é o único endereço público).

O site é um Worker só de arquivos estáticos (`valorant-loadout`), conectado a este repositório pelo Workers Builds. **Cada push na `main` roda `npm run build` e `npx wrangler deploy` e publica a pasta `dist/` automaticamente.** Arquivos estáticos não têm limite de acessos nem de banda no plano gratuito.

A configuração fica em `wrangler.jsonc`:
- `routes` com `custom_domain` cria o domínio e o registro DNS.
- `workers_dev: false` e `preview_urls: false` deixam o domínio como único endereço.

A versão do Node fica em `.nvmrc`. As builds de prévia estão desligadas no painel.

```bash
npm run cf:preview      # build + servidor local igual ao da Cloudflare em http://localhost:8787
npm run cf:deploy       # publicação manual (opcional; o normal é só dar push)
```

`public/_headers` define o cache permanente de `/assets/*` e os cabeçalhos de segurança (CSP, `X-Frame-Options` etc.). A CSP libera apenas `valorant-api.com`, `media.valorant-api.com`, `valorant.dyn.riotcdn.net` (vídeos das skins) e o Google Fonts. Se a API passar a usar outro domínio, ele precisa ser adicionado lá.
## Tour guiado

O botão **?** no topo inicia um tour interativo por todas as funcionalidades. Na primeira visita, um aviso explica o botão e fecha sozinho em 5 segundos. O tour nunca abre sozinho.

Enquanto o tour roda, o resto da página fica bloqueado. Só o elemento destacado aceita clique, e só quando o passo pede. Fazer o que o passo pede avança para o próximo. O tour sempre oferece Voltar, Próximo e Encerrar, e também funciona pelo teclado: setas para navegar e Esc para sair.

**Toda funcionalidade nova precisa entrar no tour.** O passo a passo para isso está no topo de `src/tour/steps.ts` e no `CLAUDE.md`.

## Segurança e privacidade

- **Site 100% estático:** não tem servidor, login nem segredos. Não existe nada do lado do servidor para atacar, e ninguém consegue gerar custo na conta da Cloudflare.
- **Importação de JSON:** os arquivos podem vir de outras pessoas, então são tratados como não confiáveis. O limite é de 2 MB e 100 inventários. Todo id precisa ser um UUID, os textos são cortados no tamanho máximo e caracteres de controle ou de inversão de direção são removidos. O React renderiza tudo como texto.
- **CSP restritiva em `public/_headers`:** só scripts do próprio site e, se ativado, o beacon do Cloudflare Web Analytics. Mídia só da valorant-api e da Riot CDN. O site não pode ser embutido em iframes.
- **Fontes empacotadas:** vêm do próprio build via `@fontsource`, sem chamar o Google Fonts, então o IP dos visitantes não vai para terceiros. As únicas chamadas externas são para a valorant-api.com e a Riot CDN, que fornecem os dados e as imagens do jogo.
- **Dependabot:** `.github/dependabot.yml` abre PRs semanais de atualização de dependências, que passam pelo build antes do merge.

## Traduções

Os textos da interface ficam em `src/i18n/locales/`. O `pt-BR.ts` é a fonte, e `en-US.ts` e `es-ES.ts` são tipados contra ele: uma chave faltando ou sobrando quebra o `npm run build`.

Para adicionar um idioma:

1. Crie o arquivo do dicionário em `src/i18n/locales/`.
2. Registre o idioma em `src/i18n/index.ts` (`LANGS` e `resources`).
3. Desenhe a bandeira em `src/components/Flags.tsx`.
4. Inclua o código no tipo `Lang` em `src/api/valorant.ts`. Ele precisa ser aceito pelo parâmetro `language` da valorant-api.com.

## Formato do JSON exportado

```json
{
  "app": "valorant-loadout",
  "version": 1,
  "loadouts": [
    {
      "name": "Meu inventário",
      "profile": { "name": "Agente", "tag": "BR1", "level": 120, "cardId": "<uuid>", "titleId": "<uuid|null>" },
      "weapons": {
        "<weaponUuid>": { "skinId": "<uuid>", "chromaId": "<uuid>", "levelId": "<uuid>", "buddyId": "<uuid|null>" }
      },
      "sprays": ["<uuid|null>", null, null, null]
    }
  ]
}
```

Armas ausentes em `weapons` usam a skin padrão. Ids que deixarem de existir na API também voltam para o padrão.

## Estrutura

```
src/
  api/          tipos + fetch com cache (valorant-api.com)
  i18n/         i18next + dicionários pt-BR / en-US / es-ES
  store/        catálogo indexado e store dos inventários (reducer + localStorage)
  lib/          helpers (categorias, origem dos cards, resolução de slot equipado)
  components/   top bar, gaveta de inventários, modal, seletores, ícones
  pages/
    collection/ coleção, identidade, tela da arma, modal de stats
    agents/     seleção de agente + dossiê
  styles/       tokens e CSS por tela
```

## Notas de design

- As fontes do jogo (Tungsten/DIN) são proprietárias. O app usa **Anton** nos títulos e **Barlow / Barlow Condensed** na interface, que são as alternativas livres mais próximas.
- Paleta: navy `#0f1923`, off-white `#ece8e1` e vermelho `#ff4655`, este só em ações primárias.
- Projeto de fã, sem vínculo com a Riot Games. O aviso legal exigido pela política de projetos de fãs da Riot fica no rodapé. As imagens são servidas pela valorant-api.com.

# Loadout Builder

Montador de inventário de VALORANT 100% web: sem backend e sem banco de dados.
Os dados vêm da API pública [valorant-api.com](https://valorant-api.com) e as suas configurações ficam no `localStorage` do navegador.

## Funcionalidades

- **Coleção:** grade de armas no layout do cliente (pistolas · SMG/escopetas · fuzis/corpo a corpo · precisão/pesadas) e coluna de identidade com card, nível, nome#tag, título e 4 sprays.
- **Tela da arma:** lista de skins com busca e filtro por edição (Select, Deluxe, Premium, Exclusive, Ultra), variantes (chromas), níveis com vídeo de prévia, chaveiros e botão **Equipar**.
- **Info da arma** (modal): preço, dano por distância (cabeça/corpo/pernas), disparos para abater com e sem escudo, cadência, velocidade de corrida, tempo de equipar e recarga, pente, penetração e disparo alternativo (ADS, rajada, explosão aérea).
- **Agentes:** tela no estilo da seleção de agente, com grade de ícones, filtro por função, nome, função, kit de habilidades (C/Q/E/X/passiva) e botão **Travar**, que abre o dossiê completo.
- **Vários inventários:** criar, duplicar, renomear, excluir e alternar entre eles pelo botão no topo.
- **Importar/exportar JSON:** um inventário ou todos de uma vez. Ao importar, os itens recebem novos ids, então nada é sobrescrito.
- Idioma dos dados: PT-BR, EN-US e ES-ES.

## Rodar

```bash
npm install
npm run dev      # http://localhost:5180
npm run build    # gera dist/ estático (base relativa, funciona em qualquer host/GitHub Pages)
```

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
  store/        catálogo indexado e store dos inventários (reducer + localStorage)
  lib/          helpers (categorias, rótulos, resolução de slot equipado)
  components/   top bar, gaveta de inventários, modal, seletores, ícones
  pages/
    collection/ coleção, identidade, tela da arma, modal de stats
    agents/     seleção de agente + dossiê
  styles/       tokens e CSS por tela
```

## Notas de design

- As fontes do jogo (Tungsten/DIN) são proprietárias. O app usa **Anton** nos títulos e **Barlow / Barlow Condensed** na interface, que são as alternativas livres mais próximas.
- Paleta: navy `#0f1923`, off-white `#ece8e1` e vermelho `#ff4655`, este só em ações primárias.
- Projeto de fã, sem vínculo com a Riot Games. As imagens são servidas pela valorant-api.com.

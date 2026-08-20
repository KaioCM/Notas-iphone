# Minha Rotina 📋

App **local** para iPhone (e qualquer navegador) para organizar sua **rotina diária e
semanal**, no estilo dos apps **Lembretes / Notas** da Apple. É um **PWA**: roda 100%
offline, guarda tudo **no próprio aparelho** (nada vai para a internet, sem contas, sem
servidor) e pode ser adicionado à Tela de Início como se fosse um app nativo.

## Funcionalidades

- **Hoje** — tarefas recorrentes do dia com horário opcional, círculo de check colorido e
  barra de progresso. As marcações **resetam sozinhas todo dia** (marca hoje, amanhã voltam limpas).
- **Semana** — uma lista de itens para cada dia (Seg a Dom).
- **Notas** — bloco de notas de texto livre, igual às Notas do iPhone.
- **Progresso** — histórico dos últimos dias, % concluída, média e sequência (streak) de dias 100%.

Cada item pode receber uma cor (azul, vermelho, laranja, verde, roxo). Suporta **modo claro e escuro**
automaticamente.

## Como instalar no iPhone

O app precisa ser servido por HTTP (o modo offline não funciona abrindo o arquivo direto).
Escolha uma das opções:

### Opção A — servir do computador (mesma rede Wi-Fi)

1. No computador, dentro desta pasta, rode:
   ```bash
   python3 -m http.server 8000
   ```
2. Descubra o IP local do computador (ex.: `192.168.0.10`).
3. No **Safari do iPhone**, abra `http://192.168.0.10:8000`.
4. Toque em **Compartilhar** (ícone de caixa com seta) → **Adicionar à Tela de Início**.
5. Pronto! O ícone aparece na tela e o app abre em tela cheia, funcionando offline.

### Opção B — publicar grátis (GitHub Pages)

1. Faça push deste repositório para o GitHub.
2. Em **Settings → Pages**, publique a partir da branch desejada (pasta raiz `/`).
3. Abra a URL gerada no Safari do iPhone e faça **Adicionar à Tela de Início**.

## Estrutura

```
index.html            shell do app (as 4 telas)
css/styles.css        visual estilo Lembretes + modo escuro
js/store.js           dados: localStorage, reset diário, histórico
js/app.js             lógica das telas e eventos
manifest.webmanifest  metadados do PWA (nome, ícones, standalone)
service-worker.js     cache offline
icons/                ícones do app
tools/make_icons.py   gerador dos ícones (python puro, sem dependências)
```

## Desenvolvimento

- Regenerar os ícones: `python3 tools/make_icons.py`
- Rodar localmente: `python3 -m http.server 8000` e abrir `http://localhost:8000`
- Os dados ficam em `localStorage` sob a chave `rotina.v1`. Para começar do zero, limpe os
  dados do site no navegador.

> Privacidade: todos os dados ficam apenas no seu dispositivo. Não há sincronização em nuvem
> (por design). Trocar de aparelho ou limpar os dados do site apaga a rotina.

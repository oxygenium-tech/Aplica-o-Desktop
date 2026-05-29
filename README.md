# LeadFlow — Gestão Inteligente de Leads (Desktop)

Aplicativo desktop para corretores e equipes de seguros: extrai leads de qualquer texto com **IA**, categoriza automaticamente, sincroniza na **nuvem (Firebase)** e envia emails pelo **Gmail** no aniversário do cliente ou dias antes do vencimento da apólice.

![LeadFlow](https://img.shields.io/badge/Electron-Desktop-blue) ![React](https://img.shields.io/badge/React-19-61dafb) ![Firebase](https://img.shields.io/badge/Firebase-Cloud-orange)

## Funcionalidades

- **Extração com IA (OpenAI)** — Cole emails, WhatsApp, planilhas ou listas; a IA identifica nome, contato, datas, apólice e categoriza cada lead.
- **Categorização personalizada** — Regras configuráveis (quente, renovação, cliente, etc.).
- **Login Google / Gmail** — Autenticação Firebase + escopo Gmail para envio de emails.
- **Emails automáticos**
  - No **dia do aniversário** do cliente
  - **X dias antes** do vencimento da apólice (padrão: 15 dias)
- **Templates editáveis** com variáveis `{{nome}}`, `{{dataValidade}}`, etc.
- **Nuvem Firebase** — Firestore para leads; modo **demo local** sem configurar Firebase.
- **Cloud Functions** — Verificação diária na nuvem (complementar ao agendador do app).

## Requisitos

- Node.js 20+
- Conta [OpenAI](https://platform.openai.com/) (API key)
- Projeto [Firebase](https://console.firebase.google.com/) (opcional, para nuvem + login Google)
- [Google Cloud Console](https://console.cloud.google.com/) — OAuth + Gmail API habilitada

## Instalação rápida

```bash
cd "Aplicação Desktop"
npm install
copy .env.example .env
# Edite .env com suas chaves
npm run electron:dev
```

## Configuração

### 1. OpenAI

No `.env`:

```
VITE_OPENAI_API_KEY=sk-...
```

Ou em **Configurações** dentro do app.

### 2. Firebase + Login Google

1. Crie um projeto no [Firebase Console](https://console.firebase.google.com/).
2. Ative **Authentication → Google**.
3. Crie app Web e copie as credenciais para `.env`.
4. Ative **Firestore** e publique as regras:

```bash
firebase login
firebase use seu-projeto-id
firebase deploy --only firestore:rules,firestore:indexes
```

5. Em Authentication → Settings → **Authorized domains**, adicione `localhost`.

### 3. Gmail API (envio de emails)

1. No [Google Cloud Console](https://console.cloud.google.com/), no mesmo projeto do Firebase:
   - Ative **Gmail API**.
   - Em **OAuth consent screen**, adicione escopo `https://www.googleapis.com/auth/gmail.send`.
2. Em Firebase Authentication → Google → use o mesmo Client ID do projeto.
3. Faça login no app com **Entrar com Google** — o token Gmail é armazenado para envio.

### 4. Modo demo (sem Firebase)

Clique em **Continuar em modo demo** na tela de login. Leads ficam no `localStorage` do navegador/Electron.

## Scripts

| Comando | Descrição |
|---------|-----------|
| `npm run electron:dev` | App desktop em desenvolvimento |
| `npm run build` | Build de produção + instalador Windows |
| `npm run functions:deploy` | Publica Cloud Functions |

## Estrutura do projeto

```
├── electron/          # Processo principal Electron
├── src/
│   ├── pages/         # Dashboard, Extrair, Leads, Configurações
│   ├── services/      # IA, Gmail, leads, agendador
│   └── lib/           # Firebase, armazenamento local
├── functions/         # Firebase Cloud Functions
└── firestore.rules
```

## Fluxo de uso

1. Entre com **Google** (ou modo demo).
2. Em **Extrair com IA**, cole um texto e clique em **Extrair leads**.
3. Revise a pré-visualização e **Salvar**.
4. Em **Configurações**, ajuste regras, templates e dias antes do vencimento.
5. Mantenha o app aberto no horário configurado (ex.: 09:00) para envio automático, ou use **Enviar pendentes agora**.

## Segurança

- Não commite o arquivo `.env`.
- Chaves OpenAI e tokens Gmail são sensíveis; em produção considere um backend proxy.
- Regras Firestore limitam cada usuário aos próprios leads.

## Licença

MIT — uso livre para o seu projeto.

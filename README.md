<div align="center">

# 🤖 AI Hub

**Plataforma web completa de Inteligência Artificial com múltiplas ferramentas integradas.**  
Cada usuário usa sua própria chave da API Gemini — sem custo no servidor.

[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.111-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Google Gemini](https://img.shields.io/badge/Gemini-2.0_Flash-4285F4?style=for-the-badge&logo=google&logoColor=white)](https://aistudio.google.com)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://sqlite.org)
[![License MIT](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](LICENSE)

</div>

---

## 📸 Preview

> Interface moderna com tema claro e escuro, sidebar de histórico e 8 ferramentas de IA.

| Chat com IA | Ferramentas | Configuração |
|:-----------:|:-----------:|:------------:|
| ![chat](.github/screenshots/chat.png) | ![tools](.github/screenshots/tools.png) | ![settings](.github/screenshots/settings.png) |

---

## ✨ O que o projeto faz

O **AI Hub** centraliza 8 ferramentas de IA em uma única interface, alimentadas pelo **Google Gemini 2.0 Flash**. Cada usuário cria uma conta, faz login e configura sua própria chave da API — o servidor não guarda nenhuma chave global.

### 💬 Chat com IA
Conversa contextual com histórico completo. O modelo lembra de tudo que foi dito na sessão. Suporte a Markdown, blocos de código com botão de copiar, e chips de sugestão na tela de boas-vindas.

### 📂 Chat com Arquivo
Faça upload de um **PDF, TXT ou DOCX** e converse diretamente com o conteúdo do documento. O texto é extraído automaticamente e enviado como contexto para o modelo.

### 📝 Resumo Automático
Cole qualquer texto — artigo, documento, notícia — e receba um resumo claro, objetivo e bem estruturado em português.

### 🌍 Tradutor
Tradução para qualquer idioma mantendo o tom, a formatação e o contexto do texto original.

### ✍️ Gerador de Texto
Gera automaticamente:
- E-mails profissionais
- Artigos completos com introdução, desenvolvimento e conclusão
- Posts para LinkedIn com emojis e hashtags
- Descrições de produtos ou serviços

### 🔍 Explicador de Código
Analisa qualquer código e explica o que ele faz, como cada parte funciona e quais padrões e conceitos estão sendo usados.

### 🛠️ Corretor de Código
Identifica bugs, más práticas e problemas no código, entrega a versão corrigida e explica cada melhoria realizada.

### 💡 Gerador de Ideias
Gera N ideias criativas e detalhadas para qualquer tema, com nome, descrição e potencial de impacto para cada uma.

### 🎓 Assistente de Estudos
Três modos:
- **Explicar**: explica um tema de forma didática com exemplos
- **Questões**: gera questões de múltipla escolha com gabarito
- **Resumo de estudo**: cria um resumo formatado para memorização

### 🕘 Histórico de conversas
Todas as conversas ficam salvas. É possível retomar qualquer conversa, renomear, excluir individualmente ou apagar tudo de uma vez.

### 🌙 Tema claro / escuro
Alternância com um clique, preferência salva no navegador.

---

## 🛠️ Stack

| Camada | Tecnologias |
|--------|-------------|
| **Back-end** | Python 3.10+, FastAPI, SQLAlchemy 2.0 async, Pydantic v2 |
| **IA** | Google Gemini 2.0 Flash via API REST (httpx + tenacity) |
| **Banco** | SQLite (dev) — pronto para PostgreSQL em produção |
| **Auth** | JWT (python-jose), bcrypt (passlib) |
| **Front-end** | HTML5, CSS3 com variáveis, JavaScript ES6+ puro |
| **Arquivos** | PyPDF2, python-docx, aiofiles |

---

## 📁 Estrutura

```
ai-hub/
├── backend/
│   ├── main.py               # Ponto de entrada FastAPI
│   ├── config.py             # Settings com pydantic-settings
│   ├── database.py           # Engine async + sessão
│   ├── models/               # ORM: User, Conversation, Message, File
│   ├── routers/              # auth, chat, tools, history, files
│   ├── services/             # Lógica: gemini, chat, tools, auth, history, file
│   └── utils/                # security (JWT/hash), validators, file_parser
├── frontend/
│   ├── templates/            # index.html, login.html, register.html
│   └── static/
│       ├── css/              # main.css, chat.css, auth.css
│       └── js/               # api.js, chat.js, history.js, tools.js, upload.js, theme.js, auth.js
├── database/
│   └── aihub.db              # Gerado automaticamente
├── .env.example
├── requirements.txt
└── README.md
```

---

## 🚀 Rodando localmente

### Pré-requisitos
- Python 3.10+
- Uma chave gratuita do [Google AI Studio](https://aistudio.google.com/app/apikey)

### 1. Clone e instale

```bash
git clone https://github.com/guiindev/Chat-ia.git
cd Chat-ia
python -m venv .venv

# Windows
.venv\Scripts\activate

# Linux / macOS
source .venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure o `.env`

```bash
cp .env.example .env
```

Edite o `.env` — o único campo obrigatório é `SECRET_KEY`:

```env
SECRET_KEY=coloque_aqui_uma_string_aleatoria_longa
```

> `GEMINI_API_KEY` pode ficar vazio — cada usuário cadastra a própria chave dentro do app.

### 3. Inicie o servidor

```bash
python -m uvicorn backend.main:app --reload --host 0.0.0.0 --port 8000
```

Acesse: **http://localhost:8000**

### 4. Primeiro uso

1. Clique em **Criar conta**
2. Após o login, clique no seu avatar no canto inferior esquerdo
3. Cole sua chave do Gemini no campo **Chave API Gemini** → **Salvar**
4. Pronto — todas as ferramentas estarão disponíveis

---

## 🔑 Como obter a chave Gemini (gratuita)

1. Acesse [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey)
2. Faça login com sua conta Google
3. Clique em **Create API Key**
4. Copie a chave e cole nas configurações do AI Hub

---

## 📖 API

Com o servidor rodando:

- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

### Endpoints principais

| Método | Rota | Descrição |
|--------|------|-----------|
| `POST` | `/api/auth/register` | Criar conta |
| `POST` | `/api/auth/login` | Login (retorna JWT) |
| `GET` | `/api/auth/me` | Dados do usuário logado |
| `PATCH` | `/api/auth/api-key` | Salvar chave Gemini |
| `POST` | `/api/chat/message` | Enviar mensagem |
| `GET` | `/api/history` | Listar conversas |
| `PATCH` | `/api/history/{id}/rename` | Renomear conversa |
| `DELETE` | `/api/history/{id}` | Excluir conversa |
| `DELETE` | `/api/history` | Excluir tudo |
| `POST` | `/api/tools/summarize` | Resumo |
| `POST` | `/api/tools/translate` | Tradução |
| `POST` | `/api/tools/generate` | Gerador de texto |
| `POST` | `/api/tools/explain-code` | Explicar código |
| `POST` | `/api/tools/fix-code` | Corrigir código |
| `POST` | `/api/tools/ideas` | Gerar ideias |
| `POST` | `/api/tools/study/explain` | Estudos — explicar |
| `POST` | `/api/tools/study/questions` | Estudos — questões |
| `POST` | `/api/tools/study/summary` | Estudos — resumo |
| `POST` | `/api/tools/chat-with-file` | Chat com arquivo |
| `POST` | `/api/files/upload` | Upload de arquivo |

---

## 🌐 Deploy

### Railway (mais fácil)
1. Fork este repositório
2. Crie um projeto em [railway.app](https://railway.app) e conecte o fork
3. Adicione a variável `SECRET_KEY` no painel
4. Deploy automático a cada push

### Render
- Build: `pip install -r requirements.txt`
- Start: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`

---

## 📄 Licença

MIT — veja [LICENSE](LICENSE) para mais detalhes.

---

<div align="center">
  Feito com ❤️ — AI Hub © 2026
</div>

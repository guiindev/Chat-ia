from sqlalchemy.ext.asyncio import AsyncSession
from backend.services.gemini_service import generate_text
from backend.services.chat_service import create_conversation
from backend.models.message import Message
from backend.utils.validators import validate_text_input


PROMPTS = {
    "summarize": (
        "Gere um resumo claro, objetivo e bem estruturado do seguinte texto. "
        "Use tópicos quando necessário. Responda em português:\n\n{text}"
    ),
    "translate": (
        "Traduza o seguinte texto para {language}. "
        "Mantenha o tom, formatação e contexto original. Retorne apenas a tradução:\n\n{text}"
    ),
    "generate_email": (
        "Escreva um e-mail profissional com o seguinte contexto: {context}. "
        "O e-mail deve ter assunto, saudação, corpo e despedida. Responda em português."
    ),
    "generate_article": (
        "Escreva um artigo profissional e completo sobre: {topic}. "
        "Inclua introdução, desenvolvimento com subtópicos e conclusão. Responda em português."
    ),
    "generate_linkedin": (
        "Crie um post envolvente para o LinkedIn sobre: {topic}. "
        "Use linguagem profissional, emojis estratégicos e hashtags relevantes. Responda em português."
    ),
    "generate_description": (
        "Crie uma descrição profissional e atrativa para: {topic}. "
        "Seja conciso, persuasivo e destaque os pontos mais relevantes. Responda em português."
    ),
    "explain_code": (
        "Analise o código abaixo e forneça uma explicação detalhada de:\n"
        "1. O que o código faz (visão geral)\n"
        "2. Como cada parte funciona\n"
        "3. Padrões e conceitos utilizados\n\n"
        "Código:\n```\n{code}\n```\n\nResponda em português."
    ),
    "fix_code": (
        "Analise o código abaixo e:\n"
        "1. Identifique problemas, bugs e más práticas\n"
        "2. Forneça o código corrigido e melhorado\n"
        "3. Explique cada melhoria realizada\n\n"
        "Código:\n```\n{code}\n```\n\nResponda em português."
    ),
    "generate_ideas": (
        "Gere {count} ideias criativas, detalhadas e viáveis para: {topic}. "
        "Para cada ideia, inclua nome, descrição e potencial de impacto. Responda em português."
    ),
    "study_explain": (
        "Explique o seguinte conteúdo de forma didática, clara e completa: {topic}. "
        "Use exemplos práticos quando possível. Responda em português."
    ),
    "study_questions": (
        "Com base no seguinte conteúdo, gere {count} questões de múltipla escolha com gabarito:\n\n{content}\n\n"
        "Formato: Questão, alternativas (A-D) e resposta correta. Responda em português."
    ),
    "study_summary": (
        "Crie um resumo de estudos completo e bem organizado sobre:\n\n{content}\n\n"
        "Use títulos, subtítulos, bullet points e destaques para facilitar a memorização. Responda em português."
    ),
    "chat_with_file": (
        "O usuário fez upload de um documento com o seguinte conteúdo:\n\n"
        "--- INÍCIO DO DOCUMENTO ---\n{file_content}\n--- FIM DO DOCUMENTO ---\n\n"
        "Com base nesse documento, responda a seguinte pergunta:\n{question}"
    ),
}


async def _run_tool(
    db: AsyncSession,
    user_id: int,
    prompt: str,
    tool_name: str,
    api_key: str,
    conversation_id: int | None = None,
) -> dict:
    if conversation_id is None:
        conversation = await create_conversation(db, user_id, title=tool_name, tool=tool_name)
        conversation_id = conversation.id
    
    user_msg = Message(conversation_id=conversation_id, role="user", content=prompt)
    db.add(user_msg)
    await db.flush()

    response = await generate_text(prompt, api_key)

    ai_msg = Message(conversation_id=conversation_id, role="model", content=response)
    db.add(ai_msg)
    await db.flush()
    await db.refresh(ai_msg)

    return {
        "conversation_id": conversation_id,
        "result": response,
    }


async def summarize(db: AsyncSession, user_id: int, text: str, api_key: str) -> dict:
    text = validate_text_input(text)
    prompt = PROMPTS["summarize"].format(text=text)
    return await _run_tool(db, user_id, prompt, "Resumo", api_key)


async def translate(db: AsyncSession, user_id: int, text: str, language: str, api_key: str) -> dict:
    text = validate_text_input(text)
    language = language.strip() or "Inglês"
    prompt = PROMPTS["translate"].format(text=text, language=language)
    return await _run_tool(db, user_id, prompt, "Tradução", api_key)


async def generate_text_tool(db: AsyncSession, user_id: int, content_type: str, context: str, api_key: str) -> dict:
    context = validate_text_input(context)
    type_map = {
        "email": ("generate_email", "context"),
        "article": ("generate_article", "topic"),
        "linkedin": ("generate_linkedin", "topic"),
        "description": ("generate_description", "topic"),
    }
    key, param = type_map.get(content_type, ("generate_article", "topic"))
    prompt = PROMPTS[key].format(**{param: context})
    return await _run_tool(db, user_id, prompt, "Gerador de Texto", api_key)


async def explain_code(db: AsyncSession, user_id: int, code: str, api_key: str) -> dict:
    code = validate_text_input(code)
    prompt = PROMPTS["explain_code"].format(code=code)
    return await _run_tool(db, user_id, prompt, "Explicador de Código", api_key)


async def fix_code(db: AsyncSession, user_id: int, code: str, api_key: str) -> dict:
    code = validate_text_input(code)
    prompt = PROMPTS["fix_code"].format(code=code)
    return await _run_tool(db, user_id, prompt, "Corretor de Código", api_key)


async def generate_ideas(db: AsyncSession, user_id: int, topic: str, count: int = 5, api_key: str = "") -> dict:
    topic = validate_text_input(topic)
    count = max(1, min(count, 20))
    prompt = PROMPTS["generate_ideas"].format(topic=topic, count=count)
    return await _run_tool(db, user_id, prompt, "Gerador de Ideias", api_key)


async def study_explain(db: AsyncSession, user_id: int, topic: str, api_key: str) -> dict:
    topic = validate_text_input(topic)
    prompt = PROMPTS["study_explain"].format(topic=topic)
    return await _run_tool(db, user_id, prompt, "Assistente de Estudos", api_key)


async def study_questions(db: AsyncSession, user_id: int, content: str, count: int = 5, api_key: str = "") -> dict:
    content = validate_text_input(content)
    count = max(1, min(count, 20))
    prompt = PROMPTS["study_questions"].format(content=content, count=count)
    return await _run_tool(db, user_id, prompt, "Assistente de Estudos", api_key)


async def study_summary(db: AsyncSession, user_id: int, content: str, api_key: str) -> dict:
    content = validate_text_input(content)
    prompt = PROMPTS["study_summary"].format(content=content)
    return await _run_tool(db, user_id, prompt, "Assistente de Estudos", api_key)


async def chat_with_file(db: AsyncSession, user_id: int, file_content: str, question: str, api_key: str) -> dict:
    question = validate_text_input(question)
    prompt = PROMPTS["chat_with_file"].format(file_content=file_content, question=question)
    return await _run_tool(db, user_id, prompt, "Chat com Arquivo", api_key)

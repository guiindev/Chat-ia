from backend.services.gemini_service import generate_text, generate_chat_response
from backend.services.auth_service import register_user, authenticate_user, get_user_by_id
from backend.services.chat_service import create_conversation, send_message, get_conversation_messages
from backend.services.history_service import (
    list_conversations,
    get_conversation_with_messages,
    rename_conversation,
    delete_conversation,
    delete_all_conversations,
)
from backend.services.file_service import (
    save_uploaded_file,
    get_user_files,
    get_file_by_id,
    delete_file,
)
from backend.services.tools_service import (
    summarize,
    translate,
    generate_text_tool,
    explain_code,
    fix_code,
    generate_ideas,
    study_explain,
    study_questions,
    study_summary,
    chat_with_file,
)

__all__ = [
    "generate_text",
    "generate_chat_response",
    "register_user",
    "authenticate_user",
    "get_user_by_id",
    "create_conversation",
    "send_message",
    "get_conversation_messages",
    "list_conversations",
    "get_conversation_with_messages",
    "rename_conversation",
    "delete_conversation",
    "delete_all_conversations",
    "save_uploaded_file",
    "get_user_files",
    "get_file_by_id",
    "delete_file",
    "summarize",
    "translate",
    "generate_text_tool",
    "explain_code",
    "fix_code",
    "generate_ideas",
    "study_explain",
    "study_questions",
    "study_summary",
    "chat_with_file",
]

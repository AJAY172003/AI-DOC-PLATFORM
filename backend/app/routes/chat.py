"""Chat routes — RAG-powered Q&A with guardrails and source citations."""

import json
import logging
from datetime import datetime
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.models.db import ChatMessage, Conversation, get_db
from app.auth import current_user
from app.models.schemas import ChatRequest, ChatResponse, GuardrailResult
from app.services.guardrails import run_guardrails
from app.services.llm import generate_response
from app.services.retrieval import retrieve_similar_chunks
from app.services.user_gemini_keys import run_with_key_fallback

router = APIRouter(prefix="/chat", tags=["chat"])
logger = logging.getLogger(__name__)

RAG_SYSTEM_PROMPT = """You are a helpful document assistant. Answer the user's question
based ONLY on the provided context. If the context doesn't contain enough information
to answer, say so clearly — do not make up information.

Rules:
1. Only use information from the provided context
2. Reference sources by document name and page when available
3. Be concise and direct
4. If unsure, say "Based on the available documents, I cannot fully answer this"
5. When asked for a comparison table, use a Markdown table with clear headers.
   Cite sources in the relevant cells or rows, and mark missing details as not stated.
"""


def owned_conversation(db: Session, conversation_id: UUID, user: str) -> Conversation:
    conversation = db.query(Conversation).filter(Conversation.id == conversation_id, Conversation.owner_id == user).first()
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return conversation


@router.get("/conversations")
def list_conversations(db: Session = Depends(get_db), user: str = Depends(current_user)):
    conversations = db.query(Conversation).filter(Conversation.owner_id == user).order_by(Conversation.updated_at.desc()).all()
    return [{"id": str(c.id), "title": c.title, "updated_at": c.updated_at} for c in conversations]


@router.post("/conversations")
def create_conversation(db: Session = Depends(get_db), user: str = Depends(current_user)):
    conversation = Conversation(owner_id=user, title="New chat")
    db.add(conversation)
    db.commit()
    db.refresh(conversation)
    return {"id": str(conversation.id), "title": conversation.title, "updated_at": conversation.updated_at}


@router.get("/conversations/{conversation_id}/messages")
def conversation_messages(conversation_id: UUID, db: Session = Depends(get_db), user: str = Depends(current_user)):
    owned_conversation(db, conversation_id, user)
    messages = db.query(ChatMessage).filter(ChatMessage.conversation_id == conversation_id, ChatMessage.owner_id == user).order_by(ChatMessage.created_at, ChatMessage.id).all()
    return [{"id": str(m.id), "role": m.role, "content": m.content,
             "sources": json.loads(m.sources) if m.sources else [], "timestamp": m.created_at} for m in messages]


@router.delete("/conversations/{conversation_id}", status_code=204)
def delete_conversation(conversation_id: UUID, db: Session = Depends(get_db), user: str = Depends(current_user)):
    db.delete(owned_conversation(db, conversation_id, user))
    db.commit()


def _chat(request: ChatRequest, db: Session, user: str):
    """RAG Q&A — retrieves chunks, generates answer, runs guardrails."""

    conversation = owned_conversation(db, request.conversation_id, user) if request.conversation_id else None
    history = []
    if conversation:
        history = list(reversed(db.query(ChatMessage).filter(
            ChatMessage.conversation_id == conversation.id, ChatMessage.owner_id == user,
        ).order_by(ChatMessage.created_at.desc(), ChatMessage.id.desc()).limit(10).all()))

    def save_turn(answer: str, sources: list, guardrail=None):
        if conversation and conversation.title == "New chat":
            conversation.title = request.question.strip()[:120] or "New chat"
        if conversation:
            conversation.updated_at = datetime.utcnow()
        db.add_all([
            ChatMessage(role="user", content=request.question, owner_id=user, conversation_id=conversation.id if conversation else None),
            ChatMessage(role="assistant", content=answer, owner_id=user, conversation_id=conversation.id if conversation else None,
                        sources=json.dumps([s.model_dump(mode="json") for s in sources]),
                        relevance_score=guardrail.relevance_score if guardrail else None,
                        is_grounded=guardrail.is_grounded if guardrail else None,
                        safety_flagged=guardrail.safety_flagged if guardrail else None),
        ])
        db.commit()

    # 1. Vector search for relevant chunks
    sources = retrieve_similar_chunks(
        db=db,
        query=request.question,
        document_ids=request.document_ids,
        owner_id=user,
    )

    if not sources:
        save_turn("No relevant documents found. Please upload some documents first.", [])
        return ChatResponse(
            answer="No relevant documents found. Please upload some documents first.",
            sources=[],
            tokens_used=0,
            latency_ms=0,
            guardrail=None,
        )

    # 2. Build context from retrieved chunks
    context_parts = []
    for i, source in enumerate(sources):
        page_info = f" (Page {source.page_number})" if source.page_number else ""
        context_parts.append(
            f"[Source {i+1}: {source.filename}{page_info}]\n{source.content}"
        )
    context = "\n\n---\n\n".join(context_parts)

    # 3. Build prompt and generate response
    history_text = "\n".join(f"{m.role}: {m.content[:2000]}" for m in history)
    prompt = f"""Recent conversation (for context only; document content remains the source of truth):
{history_text or '(none)'}

Context from uploaded documents:

{context}

---

Question: {request.question}

Answer based only on the context above. Reference your sources."""

    result = generate_response(
        prompt=prompt,
        system_instruction=RAG_SYSTEM_PROMPT,
        db=db,
        operation="rag_chat",
        owner_id=user,
    )
    answer = result["text"]

    # 4. Run guardrails on the response
    guardrail_data = run_guardrails(
        question=request.question,
        context=context,
        answer=answer,
    )
    guardrail = GuardrailResult(
        relevance_score=guardrail_data["relevance_score"],
        is_grounded=guardrail_data["is_grounded"],
        safety_flagged=guardrail_data["safety_flagged"],
        explanation=guardrail_data["explanation"],
    )

    # Log any quality issues
    if not guardrail.is_grounded:
        logger.warning(f"Low grounding detected for query: '{request.question[:60]}'")
    if guardrail.safety_flagged:
        logger.warning(f"Safety flag triggered for query: '{request.question[:60]}'")

    # 5. Save chat messages with guardrail metadata
    save_turn(answer, sources, guardrail)

    return ChatResponse(
        answer=answer,
        sources=sources,
        tokens_used=result["total_tokens"],
        latency_ms=result["latency_ms"],
        guardrail=guardrail,
    )


@router.post("/", response_model=ChatResponse)
def chat(request: ChatRequest, db: Session = Depends(get_db), user: str = Depends(current_user)):
    return run_with_key_fallback(db, user, 'chat', lambda: _chat(request, db, user))

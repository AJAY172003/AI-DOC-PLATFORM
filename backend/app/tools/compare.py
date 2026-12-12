"""Agent tool: compare two documents or two topics side by side."""

from langchain.tools import tool
from sqlalchemy.orm import Session


def make_compare_tool(db: Session, document_ids: list[str] | None = None, owner_id: str | None = None):
    """Factory that returns a compare tool bound to a db session."""

    @tool
    def compare_documents(comparison_query: str) -> str:
        """
        Compare two documents or two topics/sections across documents.
        Use this when the user asks to compare, contrast, or find differences
        between documents, sections, or concepts.
        Input: describe what to compare, e.g. 'compare doc1.pdf and doc2.pdf on pricing'
               or 'compare the conclusions of both reports'.
        Output: a structured comparison table and analysis.
        """
        from app.models.db import Document
        from app.services.llm import generate_response
        from app.services.retrieval import retrieve_similar_chunks
        from uuid import UUID

        # Get available documents
        query = db.query(Document).filter(Document.status == "ready", Document.owner_id == owner_id)
        if document_ids:
            doc_uuids = [UUID(d) for d in document_ids]
            query = query.filter(Document.id.in_(doc_uuids))

        docs = query.limit(5).all()

        if len(docs) < 1:
            return "Need at least one document to compare. Please upload documents first."

        # Retrieve relevant chunks for the comparison query
        doc_uuids_for_retrieval = [UUID(d) for d in document_ids] if document_ids else None
        chunks = retrieve_similar_chunks(
            db=db,
            query=comparison_query,
            document_ids=doc_uuids_for_retrieval,
            top_k=8,
            owner_id=owner_id,
        )

        if not chunks:
            return "No relevant content found to compare."

        # Group chunks by document
        chunks_by_doc: dict[str, list] = {}
        for chunk in chunks:
            key = chunk.filename
            if key not in chunks_by_doc:
                chunks_by_doc[key] = []
            page = f" (Page {chunk.page_number})" if chunk.page_number else ""
            chunks_by_doc[key].append(f"[Source: {chunk.filename}{page}]\n{chunk.content}")

        # Build context per document
        doc_contexts = []
        for filename, contents in chunks_by_doc.items():
            doc_contexts.append(f"### {filename}\n" + "\n".join(contents[:4]))

        combined = "\n\n".join(doc_contexts)

        prompt = f"""You are a document analyst. Compare the following content from different documents.

Comparison request: {comparison_query}

Documents:
{combined[:8000]}

Provide a structured comparison:
1. **Side-by-Side Comparison** (use a Markdown table when requested, with clear headers)
2. **Key Similarities**
3. **Key Differences**
4. **Analysis** (which is better/stronger and why, if applicable)
Use only the supplied content, cite document names and pages where available, and mark missing details as not stated.
"""
        result = generate_response(prompt, operation="compare")
        return result["text"]

    return compare_documents

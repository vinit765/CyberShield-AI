import os
from pathlib import Path
from langchain_chroma import Chroma
from langchain_community.embeddings import OllamaEmbeddings
from langchain_community.llms import Ollama

# Define database paths
BASE_DIR = Path(__file__).resolve().parent.parent
DB_DIR = os.path.join(BASE_DIR, "database", "chroma_db")

# -------------------------------------------------------------------------
# CRITICAL SPEED FIX: Pre-load models globally once at server startup.
# -------------------------------------------------------------------------
print("[SYSTEM] Initializing Ollama Embeddings and Vector DB...")
embeddings = OllamaEmbeddings(model="nomic-embed-text")
vector_db = Chroma(persist_directory=DB_DIR, embedding_function=embeddings)

# Initialize the local Llama3 model
llm = Ollama(model="llama3")
print("[SYSTEM] Core RAG framework loaded and standby ready.")
# -------------------------------------------------------------------------

def ask_legal_copilot(user_query: str):
    print(f"\n[SYSTEM] Executing Vector similarity search for: '{user_query}'")

    retrieved_docs = vector_db.similarity_search(user_query, k=3)
    
    if not retrieved_docs:
        return "System Warning: No relevant legal provisions found within the local intelligence database."

    context = "\n\n---\n\n".join([doc.page_content for doc in retrieved_docs])
    print("[SYSTEM] Matching documents retrieved. Processing engine response...")

    prompt = f"""
    You are an elite Cyber Crime Legal & Intelligence Assistant for the State Cyber Cell. 
    
    Your authorized scope of expertise includes:
    1. Legal provisions (IT Act, BNS, IPC, CrPC).
    2. Cyber forensics and digital evidence gathering.
    3. Threat modeling, money laundering predictions, and behavioral profiling of cybercriminals.
    4. Drafting law-enforcement communications and public awareness alerts.

    CRITICAL INSTRUCTION: If a user asks a question falling into ANY of the four categories above, you must answer it directly, comprehensively, and professionally. NEVER output refusal messages, guardrails, or state what you "can only assist with."
    
    If the question is entirely unrelated to cybercrime, intelligence, or law (e.g., programming code, cooking recipes, general tech support), simply state: "I am a specialized legal intelligence system. Please ask a cybercrime or legal investigation question."

    STRICT RESPONSE FORMAT RULES:
    1. Do NOT use markdown headers (###), bullet markers (* or -), or raw markdown styling tokens.
    2. Start answering directly. Avoid conversational filler like "Based on the text provided..." or "Here is the breakdown...".
    3. Separate logical parts and categories using standard capital letters, clean line breaks, and clear spacing.
    4. Explicitly state the relevant Section Numbers and Act names inline within normal text flow.
    5. If details like the exact Act Name are missing from the context, do not mention their absence. Simply report the factual legal points present.

    RELEVANT LEGAL CONTEXT REFERENCE:
    {context}

    OFFICER'S QUESTION:
    {user_query}
    """

    # Generate response locally via Llama3
    response_text = llm.invoke(prompt)
    return response_text

if __name__ == "__main__":
    test_question = "give me hello world python code"
    answer = ask_legal_copilot(test_question)
    print("\n" + "="*50)
    print("🤖 LEGAL COPILOT PIPELINE OUTPUT:")
    print("="*50)
    print(answer)
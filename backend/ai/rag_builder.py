import os
from pathlib import Path
from langchain_community.document_loaders import PyPDFDirectoryLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain_community.embeddings import OllamaEmbeddings
from langchain_community.vectorstores import Chroma

# Define paths
BASE_DIR = Path(__file__).resolve().parent.parent
DOCS_DIR = os.path.join(BASE_DIR, "data", "legal_docs")
DB_DIR = os.path.join(BASE_DIR, "database", "chroma_db")

def build_legal_vector_db():
    print("[SYSTEM] Starting Legal Document Ingestion...")

    if not os.path.exists(DOCS_DIR) or not os.listdir(DOCS_DIR):
        print(f"[ERROR] No PDFs found in {DOCS_DIR}. Please add them first.")
        return

    print(f"Loading PDFs from {DOCS_DIR}...")
    loader = PyPDFDirectoryLoader(DOCS_DIR)
    documents = loader.load()
    print(f"Loaded {len(documents)} pages of legal text.")

    text_splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=150,
        separators=["\n\nCHAPTER", "\n\nSection", "\n\n", "\n", " ", ""]
    )
    
    print("Chunking documents...")
    chunks = text_splitter.split_documents(documents)
    print(f"Created {len(chunks)} legal chunks.")

    # Swapped to local Ollama Embeddings
    print("Loading Ollama embedding model (nomic-embed-text)...")
    embeddings = OllamaEmbeddings(model="nomic-embed-text")

    print("Building ChromaDB Vector Store...")
    vector_db = Chroma.from_documents(
        documents=chunks,
        embedding=embeddings,
        persist_directory=DB_DIR
    )
    
    print(f"[SUCCESS] Legal Vector Database built successfully at {DB_DIR}!")

if __name__ == "__main__":
    build_legal_vector_db()
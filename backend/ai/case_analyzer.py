import json
import ollama
from pydantic import BaseModel

# Define the exact data structure we want the AI to return to the frontend
class CaseAnalysis(BaseModel):
    extracted_entities: dict
    missing_critical_data: list[str]
    suggested_charges: list[str]
    formal_fir_draft: str

def analyze_field_notes(raw_notes: str) -> dict:
    print("[SYSTEM] Running AI Case Analyzer via Local Ollama...")
    
    prompt = f"""
    You are an AI investigative assistant for Indian Cyber Police.
    Analyze the following raw field notes or victim statement.
    
    1. Extract key entities (suspect names, phone numbers, IPs, UPI IDs, bank accounts, amounts lost).
    2. Suggest likely Bharatiya Nyaya Sanhita (BNS) or Information Technology (IT) Act sections that apply to this crime.
    3. Draft a formal, professional First Information Report (FIR) narrative based on the notes.
    4. CRITICAL: If the victim failed to provide the Date/Time of incident, the Victim's Bank Account, or the Transaction ID, you MUST list them in the missing_critical_data array.
    
    Output STRICTLY as a JSON object matching this schema. Do not include markdown blocks or extra text:
    {{
        "extracted_entities": {{
            "suspects": ["list of suspects or 'None'"], 
            "financials": ["list of UPI/Banks/Amounts or 'None'"], 
            "digital_evidence": ["list of IPs/Links/Phones or 'None'"]
        }},
        "missing_critical_data": ["List exactly what is missing to file a complete FIR, e.g., 'Date of Incident', 'Victim Account Number'"],
        "suggested_charges": ["Section X: Description", "Section Y: Description"],
        "formal_fir_draft": "The formal legal narrative. If data is missing, use placeholders like [DATE MISSING]."
    }}

    RAW NOTES:
    "{raw_notes}"
    """

    try:
        # Request strict JSON output from local Llama3
        response = ollama.chat(model='llama3', messages=[
            {'role': 'user', 'content': prompt}
        ], format='json')
        
        # Parse the JSON string into a Python dictionary
        data = json.loads(response['message']['content'])
        return data
        
    except json.JSONDecodeError:
        return {"error": "Failed to parse AI output into JSON."}
    except Exception as e:
        return {"error": f"Local inference failed: {str(e)}"}
import os
import pyperclip
import pyautogui
import requests
import time

model = None

def get_model():
    global model
    if model is None:
        from faster_whisper import WhisperModel
        print("Loading Whisper model (small)...")
        model = WhisperModel("small", device="cpu", compute_type="int8")
        print("Whisper model loaded!")
    return model

OLLAMA_URL = "http://localhost:11434/api/generate"
# Choose whatever model you have locally.
OLLAMA_MODEL = "dolphin3:8b" 

def transcribe_audio(file_path: str) -> str:
    """Uses Faster-Whisper to transcribe the audio file."""
    print(f"Transcribing {file_path}...")
    m = get_model()
    segments, info = m.transcribe(file_path, beam_size=5)
    
    text = ""
    for segment in segments:
        text += segment.text + " "
        
    return text.strip()

def polish_text(raw_text: str) -> str:
    """Uses local Ollama to fix grammar and remove filler words."""
    if not raw_text:
        return ""
        
    print(f"Polishing text with Ollama ({OLLAMA_MODEL})...")
    
    prompt = f"""
    You are an expert transcription editor. Your job is to take the raw speech-to-text input, fix any grammatical errors, 
    add proper punctuation, and remove all filler words (like "um", "uh", "like", "you know").
    Do NOT change the original meaning of the sentence. 
    Do NOT add any conversational filler. 
    OUTPUT ONLY THE POLISHED TEXT, NOTHING ELSE.
    
    Raw text: {raw_text}
    """
    
    try:
        response = requests.post(OLLAMA_URL, json={
            "model": OLLAMA_MODEL,
            "prompt": prompt,
            "stream": False
        })
        
        if response.status_code == 200:
            return response.json().get("response", "").strip()
        else:
            print(f"Error from Ollama: {response.status_code} - {response.text}")
            return raw_text # Fallback to raw text
    except Exception as e:
        print(f"Failed to connect to Ollama: {e}")
        return raw_text # Fallback to raw text

def inject_text(text: str):
    """Types the text into the active window by pasting from clipboard."""
    if not text:
        return
        
    print(f"Injecting text: {text}")
    
    # Save current clipboard
    old_clipboard = pyperclip.paste()
    
    # Set new text to clipboard
    pyperclip.copy(text)
    
    # Allow a tiny bit of time for OS to release the meta keys if they were held
    time.sleep(0.5) 
    
    # Simulate Cmd+V (Paste on macOS)
    pyautogui.hotkey('command', 'v')
    
    # Optional: We could restore the old clipboard here, but it's often safer 
    # to just leave the new text in the clipboard in case the paste failed.
    # time.sleep(0.5)
    # pyperclip.copy(old_clipboard)

def process_audio(file_path: str, auto_inject: bool = True):
    """The main orchestrator."""
    if not os.path.exists(file_path):
        raise FileNotFoundError(f"Audio file not found: {file_path}")
        
    # 1. Transcribe
    start_time = time.time()
    raw_text = transcribe_audio(file_path)
    print(f"Transcription took {time.time() - start_time:.2f}s")
    
    # 2. Polish
    start_time = time.time()
    polished_text = polish_text(raw_text)
    print(f"Polishing took {time.time() - start_time:.2f}s")
    
    # 3. Inject or Copy to Clipboard
    if auto_inject:
        inject_text(polished_text)
    else:
        print(f"Copying to clipboard: {polished_text}")
        pyperclip.copy(polished_text)
    
    # Cleanup temporary file
    try:
        os.remove(file_path)
    except:
        pass
        
    return polished_text

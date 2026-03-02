<div align="center">
  <h1>DictoNode</h1>
  <p><strong>Insanely Fast, 100% Local, Privacy-First AI Dictation for macOS.</strong></p>
  <p><i>The open-source alternative to expensive cloud Dictation Apps</i></p>

  <p>
    <a href="https://github.com/andreasbecherer/DictoNode/releases/latest"><img alt="macOS" src="https://img.shields.io/badge/macOS-000000?style=for-the-badge&logo=apple&logoColor=white"/></a>
    <a href="https://ollama.com/"><img alt="Powered by Ollama" src="https://img.shields.io/badge/Powered_by-Ollama-white?style=for-the-badge&logo=ollama&logoColor=black"/></a>
    <a href="https://github.com/SYSTRAN/faster-whisper"><img alt="Faster Whisper" src="https://img.shields.io/badge/Speech2Text-Faster--Whisper-blue?style=for-the-badge"/></a>
  </p>
</div>

<br/>

**DictoNode** is a blazing-fast, entirely private dictation tool that sits in your Mac menu bar. Press a global hotkey, speak your mind, and DictoNode instantly transcribes, polishes (fixes grammar and removes "umm"s), and automatically pastes the perfect text into whatever app you have open. 

No subscriptions. No cloud processing. No data harvesting. Just you and your local silicon.

## 🚀 Features

* ⚡️ **Sub-Second Latency:** Powered by `faster-whisper` running directly on your CPU/M-Series silicon.
* 🧠 **LLM-Powered Polishing:** Automatically cleans up grammar, adds punctuation, and removes filler words using your local `Ollama` models (default: `dolphin3:8b`).
* ⌨️ **Universal Injection:** Pastes your polished text directly into any active window (Chrome, VS Code, Notes, Slack, etc.) just like a native keyboard. 
* 🔒 **100% Private:** Your voice never leaves your machine. Ever.
* 💎 **Luxurious UI:** A beautiful, native-feeling transparent glassmorphic overlay that tracks the active monitor and never steals keyboard focus.
* 🧲 **Global Hotkey:** Trigger it from anywhere using `Cmd + Option + R`. 

## 📦 Installation (The Easy Way)

1. Go to the [Releases](https://github.com/andreasbecherer/DictoNode/releases) tab.
2. Download the latest `DictoNode-x.x.x-arm64.dmg`.
3. Open the `.dmg` and drag DictoNode to your Applications folder.
4. **Prerequisite:** Make sure you have [Ollama](https://ollama.com/) installed on your machine and run `ollama pull dolphin3:8b` in your terminal.

## 🛠️ Development (Building from Source)

Want to hack on DictoNode? It's built with an Electron frontend and a FastAPI/PyInstaller backend.

**Prerequisites:**
* Node.js & npm
* Python 3.10+
* Ollama (running locally)

```bash
# Clone the repo
git clone https://github.com/andreasbecherer/DictoNode.git
cd DictoNode

# 1. Setup Python Backend
cd Engine
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# 2. Setup Electron Frontend
cd ../UI
npm install

# Run locally in dev mode
npm start
```

## 🏗️ Architecture

DictoNode avoids the nightmare of configuring `pyaudio` C-bindings on macOS by delegating the microphone capture to Electron's Web Audio API. 

1. **Electron (`UI/main.js`)** intercepts the global hotkey and records a `.webm` audio buffer. 
2. It sends this buffer via a local HTTP POST to the bundled **FastAPI server (`Engine/server.py`)**. 
3. The server runs it through **Faster-Whisper** for STT, pipes it to **Ollama** for NLP polishing, and injects the final string using `pyautogui`.

## 🤝 Contributing

Contributions are what make the open-source community such an amazing place to learn, inspire, and create. Any contributions you make are **greatly appreciated**.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## ⚖️ License

Distributed under the MIT License. See `LICENSE` for more information.

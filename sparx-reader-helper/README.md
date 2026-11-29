# KD Sparx Reader Helper

A ChromeOS-friendly Manifest V3 side-panel extension for Sparx Reader.

## Install
1. Open the repository folder `sparx-reader-helper` in GitHub and download the folder, or download the repository ZIP and extract it.
2. Open Chrome at `chrome://extensions`.
3. Enable Developer mode.
4. Click **Load unpacked** and select the `sparx-reader-helper` folder.
5. Open a Sparx Reader task at `https://reader.sparx-learning.com/`.
6. Click the extension icon to open the side panel.

## Features
- Adjustable reading scroll speed.
- Automatically pauses when the “Stop reading here” marker appears.
- Captures readable passage text and keeps it for the current browser session.
- English word lookup using the Free Dictionary API.
- Optional local Ollama text-model explanations for comprehension questions, including negation and cause/effect checks.

## Ollama
Start Ollama on the Chromebook and install a text model, for example:
```bash
ollama pull llama3.2
```
Set the model and Ollama URL in the side panel. If the browser reports CORS/origin blocking, configure Ollama's `OLLAMA_ORIGINS` to allow this extension's origin and restart Ollama.

## Limitations
- The helper explains evidence and reasoning; it does not click “I have read up to here”, select quiz answers, or submit quizzes.
- It controls scrolling only on Sparx Reader pages.
- It captures text available through the page DOM. If Sparx changes its layout or renders text in a canvas/image, the capture logic may need adjustment.
- Dictionary lookup requires internet access.
- Ollama runs locally; the passage and question are sent to the local Ollama server.

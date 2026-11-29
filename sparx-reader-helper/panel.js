const $ = (id) => document.getElementById(id);
let savedPassage = "";

async function activeSparxTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id || !tab.url?.startsWith("https://reader.sparx-learning.com/")) {
    throw new Error("Open a Sparx Reader task first.");
  }
  return tab;
}

async function sendToPage(message) {
  const tab = await activeSparxTab();
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
  return chrome.tabs.sendMessage(tab.id, message);
}

function setStatus(text) { $("status").textContent = text; }

$("speed").addEventListener("input", () => {
  $("speedValue").textContent = Number($("speed").value).toFixed(1);
});

$("start").addEventListener("click", async () => {
  try {
    await sendToPage({ type: "kd-start-scroll", speed: Number($("speed").value) });
    setStatus("Scrolling");
  } catch (error) { setStatus(error.message); }
});

$("pause").addEventListener("click", async () => {
  try {
    await sendToPage({ type: "kd-pause-scroll" });
    setStatus("Paused");
  } catch (error) { setStatus(error.message); }
});

$("capture").addEventListener("click", async () => {
  try {
    const result = await sendToPage({ type: "kd-capture-passage" });
    if (!result.ok) throw new Error(result.error || "Could not capture passage.");
    savedPassage = result.text || "";
    await chrome.storage.session.set({ kdPassage: savedPassage });
    $("passage").textContent = savedPassage || "No page text was found.";
    $("charCount").textContent = savedPassage.length + " characters saved for this session.";
    setStatus("Passage captured");
  } catch (error) { setStatus(error.message); }
});

$("clear").addEventListener("click", async () => {
  savedPassage = "";
  await chrome.storage.session.remove("kdPassage");
  $("passage").textContent = "No passage captured yet.";
  $("charCount").textContent = "0 characters saved for this session.";
});

$("lookup").addEventListener("click", async () => {
  const word = $("word").value.trim();
  if (!word) return;
  $("definition").textContent = "Looking up…";
  try {
    const response = await fetch("https://api.dictionaryapi.dev/api/v2/entries/en/" + encodeURIComponent(word));
    if (!response.ok) throw new Error("No dictionary entry found.");
    const data = await response.json();
    $("definition").textContent = data[0].meanings.map(meaning =>
      meaning.partOfSpeech + ": " + meaning.definitions.map(item => item.definition).join("; ")
    ).join(String.fromCharCode(10));
  } catch (error) { $("definition").textContent = error.message; }
});

$("save").addEventListener("click", async () => {
  await chrome.storage.local.set({ kdModel: $("model").value.trim(), kdOllamaUrl: $("ollamaUrl").value.trim() });
  setStatus("Settings saved");
});

$("explain").addEventListener("click", async () => {
  const question = $("question").value.trim();
  if (!question) return;
  const stored = await chrome.storage.session.get("kdPassage");
  savedPassage = savedPassage || stored.kdPassage || "";
  if (!savedPassage) {
    $("explanation").textContent = "Capture the passage first.";
    return;
  }
  $("explanation").textContent = "Analysing passage evidence…";
  try {
    const settings = await chrome.storage.local.get(["kdModel", "kdOllamaUrl"]);
    const model = settings.kdModel || "llama3.2";
    let base = (settings.kdOllamaUrl || "http://localhost:11434").trim();
    while (base.endsWith("/")) base = base.slice(0, -1);
    const prompt = [
      "Help the student understand this comprehension question using only the supplied passage.",
      "Identify exact supporting sentences and relevant names, actions, objects and relationships.",
      "Check negation (not, never, didn't), cause and effect (because, so), pronouns and paraphrases.",
      "Explain why each option is supported or contradicted. Do not select, click or submit an answer.",
      "",
      "PASSAGE:",
      savedPassage,
      "",
      "QUESTION AND OPTIONS:",
      question
    ].join(String.fromCharCode(10));
    const response = await fetch(base + "/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, stream: false, messages: [{ role: "user", content: prompt }] })
    });
    if (!response.ok) throw new Error("Ollama returned HTTP " + response.status + ". Check Ollama is running and the model is installed.");
    const data = await response.json();
    $("explanation").textContent = data.message?.content || "The model returned an empty response.";
  } catch (error) {
    $("explanation").textContent = error.message + " If this is a CORS error, allow this extension origin in Ollama's OLLAMA_ORIGINS setting and restart Ollama.";
  }
});

chrome.runtime.onMessage.addListener(message => {
  if (message.type === "kd-scroll-paused") setStatus(message.reason);
});

(async () => {
  const settings = await chrome.storage.local.get(["kdModel", "kdOllamaUrl"]);
  if (settings.kdModel) $("model").value = settings.kdModel;
  if (settings.kdOllamaUrl) $("ollamaUrl").value = settings.kdOllamaUrl;
  const session = await chrome.storage.session.get("kdPassage");
  if (session.kdPassage) {
    savedPassage = session.kdPassage;
    $("passage").textContent = savedPassage;
    $("charCount").textContent = savedPassage.length + " characters saved for this session.";
  }
})();
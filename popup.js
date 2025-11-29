const $ = (id) => document.getElementById(id);

const textEl = $("text");
const resultEl = $("result");
const statusEl = $("status");
const classifyBtn = $("classify");
const clearBtn = $("clear");

const LOCAL_API = "http://localhost:3000/api/classify";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function classify() {
  const text = textEl.value.trim();

  resultEl.textContent = "";
  resultEl.className = "";
  statusEl.textContent = "";

  if (!text) {
    showError("Please enter some text to analyze.");
    return;
  }

  const maxTries = 3;
  let attempt = 0;
  let lastErr = "";

  // Disable button and show loading state
  classifyBtn.disabled = true;
  classifyBtn.textContent = "Analyzing...";
  statusEl.textContent = "🔄 Classifying with local model...";

  while (attempt < maxTries) {
    try {
      const resp = await fetch(LOCAL_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });

      // ❌ Non-OK responses
      if (!resp.ok) {
        const errText = await resp.text().catch(() => "");
        showError(
          `Server Error (${resp.status}): ${errText || resp.statusText}`
        );
        resetButton();
        return;
      }

      // ✅ Success
      const data = await resp.json();
      let arr = Array.isArray(data) ? data : [];
      if (Array.isArray(arr[0])) arr = arr[0];

      const friendly = arr
        .map((x) => {
          let label = x.label;
          if (label === "LABEL_0") label = "real";
          if (label === "LABEL_1") label = "fake";
          return { label, score: x.score };
        })
        .sort((a, b) => b.score - a.score);

      if (!friendly.length) {
        showError(
          `Unexpected response format:\n${JSON.stringify(data, null, 2)}`
        );
        resetButton();
        return;
      }

      displayResults(friendly);
      statusEl.textContent = "✅ Analysis complete";
      resetButton();
      return;
    } catch (e) {
      lastErr = e?.message || String(e);
      if (/Failed to fetch/i.test(lastErr)) {
        showError(
          "⚠️ Cannot connect to server\n\n" +
            "Make sure your Node.js server is running:\n" +
            "cd hf-proxy && node server.js"
        );
        resetButton();
        return;
      }
      attempt++;
      statusEl.textContent = `⚠️ Network error (retry ${attempt}/${maxTries})...`;
      await sleep(1000 * attempt);
    }
  }

  showError(
    `Connection failed after ${maxTries} attempts:\n${
      lastErr || "Unknown error"
    }`
  );
  resetButton();
}

function displayResults(results) {
  const top = results[0];
  const isReal = top.label.toLowerCase() === "real";

  resultEl.className = `show ${isReal ? "real" : "fake"}`;

  const icon = isReal ? "✅" : "❌";
  const predictionText = isReal ? "REAL NEWS" : "FAKE NEWS";

  let html = `<div class="prediction">
    <span class="prediction-icon">${icon}</span>
    <span>${predictionText}</span>
  </div>`;

  html += '<div class="scores">';
  results.forEach((item) => {
    const percentage = (item.score * 100).toFixed(1);
    const label = item.label.toUpperCase();
    html += `
      <div style="margin-bottom: 8px;">
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span><strong>${label}</strong></span>
          <span>${percentage}%</span>
        </div>
        <div class="score-bar">
          <div class="score-fill" style="width: ${percentage}%"></div>
        </div>
      </div>
    `;
  });
  html += "</div>";

  resultEl.innerHTML = html;
}

function showError(message) {
  resultEl.textContent = message;
  resultEl.className = "show";
  statusEl.textContent = "";
}

function resetButton() {
  classifyBtn.disabled = false;
  classifyBtn.textContent = "🔍 Analyze";
}

// 🔘 Button actions
classifyBtn.addEventListener("click", classify);

clearBtn.addEventListener("click", () => {
  textEl.value = "";
  resultEl.textContent = "";
  resultEl.className = "";
  statusEl.textContent = "";
});

// Enter key to classify
textEl.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
    classify();
  }
});

// 💾 Remember last-used text
(async () => {
  const stored = await chrome.storage.local.get(["lastText"]);
  if (stored.lastText) textEl.value = stored.lastText;

  textEl.addEventListener("input", () => {
    chrome.storage.local.set({ lastText: textEl.value });
  });
})();

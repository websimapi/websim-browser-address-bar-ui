document.addEventListener("DOMContentLoaded", () => {
  const addressInput = document.getElementById("address-input");
  const loader = document.getElementById("loader");
  const llmRender = document.getElementById("llm-render");
  const refreshBtn = document.querySelector(".refresh-btn");
  const panelToggleBtn = document.querySelector(".panel-toggle-btn");
  const sidePanel = document.getElementById("side-panel");
  const promptHistoryUL = document.getElementById("prompt-history");

  if (!addressInput) {
    console.error('Element with id "address-input" not found.');
    return;
  }
  if (!loader) {
    console.error('Element with id "loader" not found.');
    return;
  }
  if (!llmRender) {
    console.error('Element with id "llm-render" not found.');
    return;
  }
  if (!refreshBtn) {
    console.error('Element with class "refresh-btn" not found.');
    return;
  }
  if (!panelToggleBtn) {
    console.error('Element with class "panel-toggle-btn" not found.');
    return;
  }
  if (!sidePanel) {
    console.error('Element with id "side-panel" not found.');
    return;
  }
  if (!promptHistoryUL) {
    console.error('Element with id "prompt-history" not found.');
    return;
  }

  // Keep history of versions with response data
  let versionHistory = [];
  let currentVersion = 0; // Increase with each prompt submission

  panelToggleBtn.addEventListener("click", () => {
    sidePanel.classList.toggle("open");
  });

  function addToPromptHistory(version, promptText) {
    const li = document.createElement("li");
    li.textContent = `v${version}: ${promptText}`;
    li.title = "Click to view this version";
    li.addEventListener("click", () => {
      // Render the stored response when clicking a history item.
      const stored = versionHistory.find(v => v.version === version);
      if (stored) {
        renderLLMResponse(stored.response);
      }
    });
    promptHistoryUL.appendChild(li);
  }

  function triggerLoad() {
    const inputText = addressInput.value.trim();
    if (!inputText) {
      alert("Please enter some text in the address bar.");
      return;
    }
    
    // Build current context from latest version if exists.
    let currentContext = "";
    if (versionHistory.length > 0) {
      // Provide the last response as context for LLM.
      currentContext = JSON.stringify(versionHistory[versionHistory.length - 1].response, null, 2);
    }

    // Clear the address bar.
    addressInput.value = "";
    llmRender.innerHTML = "";
    loader.classList.remove("hidden");

    currentVersion++;
    const prompt = `
You are given a request to generate web content based on the following input: "${inputText}".
You are also provided with the current page context as JSON below. Use it to maintain consistency and versioning.
Current Context:
${currentContext}

Please respond with a valid JSON having exactly three keys: "html", "css", and "js". 
Each key should contain a string with valid code for that component, to be rendered together as a webpage.
Make sure the HTML, CSS, and JS are coherent when combined.

interface LLMSynthResponse {
  html: string;
  css: string;
  js: string;
}

Respond in JSON format.
    `;

    // Add prompt to history immediately.
    addToPromptHistory(currentVersion, inputText);

    fetch('/api/ai_completion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        data: inputText
      })
    })
      .then(response => response.json())
      .then(data => {
        const safeResponse = {
          html: typeof data.html === 'string' ? data.html : '',
          css: typeof data.css === 'string' ? data.css : '',
          js: typeof data.js === 'string' ? data.js : ''
        };
        // Save the version with its response.
        versionHistory.push({
          version: currentVersion,
          prompt: inputText,
          response: safeResponse
        });
        renderLLMResponse(safeResponse);
      })
      .catch(error => {
        console.error("Error fetching AI response:", error);
        alert("Error fetching content from LLM.");
      })
      .finally(() => {
        loader.classList.add("hidden");
      });
  }

  addressInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      triggerLoad();
    }
  });

  refreshBtn.addEventListener("click", () => {
    triggerLoad();
  });

  function renderLLMResponse(response) {
    llmRender.innerHTML = "";
    const shadowContainer = document.createElement("div");
    shadowContainer.classList.add("llm-shadow-container");
    
    let shadowRoot;
    try {
      shadowRoot = shadowContainer.attachShadow({ mode: "closed" });
    } catch (error) {
      console.error("Error attaching shadow DOM:", error);
      return;
    }
    
    const contentContainer = document.createElement("div");
    contentContainer.classList.add("llm-content");

    const htmlContainer = document.createElement("div");
    htmlContainer.innerHTML = response.html || "";
    contentContainer.appendChild(htmlContainer);

    const styleEl = document.createElement("style");
    styleEl.textContent = response.css || "";
    contentContainer.appendChild(styleEl);

    const scriptEl = document.createElement("script");
    scriptEl.type = "module";
    scriptEl.textContent = `
      (function(){
        try {
          ${response.js || ""}
        } catch (error) {
          console.error("Error in injected script:", error);
        }
      })();
    `;
    contentContainer.appendChild(scriptEl);

    shadowRoot.appendChild(contentContainer);
    llmRender.appendChild(shadowContainer);
  }
});
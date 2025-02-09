document.addEventListener("DOMContentLoaded", () => {
  const addressInput = document.getElementById("address-input");
  const loader = document.getElementById("loader");
  const llmRender = document.getElementById("llm-render");
  const refreshBtn = document.querySelector(".refresh-btn");

  // Verify that all required elements exist before binding events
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

  // Function to trigger content load based on input text
  function triggerLoad() {
    const inputText = addressInput.value.trim();
    if (!inputText) {
      alert("Please enter some text in the address bar.");
      return;
    }
    // Clear the address bar visually
    addressInput.value = "";
    // Clear any existing LLM content
    llmRender.innerHTML = "";
    // Show loader
    loader.classList.remove("hidden");

    // Prepare prompt for the LLM
    const prompt = `
You are given a request to generate web content based on the following input: "${inputText}".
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

    // Call the language model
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
        // Validate and ensure that properties exist and are strings
        const safeResponse = {
          html: typeof data.html === 'string' ? data.html : '',
          css: typeof data.css === 'string' ? data.css : '',
          js: typeof data.js === 'string' ? data.js : ''
        };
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

  // Bind Enter key to trigger loading the content
  addressInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      triggerLoad();
    }
  });

  // Bind refresh button click to trigger loading (acts like Enter key submission)
  refreshBtn.addEventListener("click", () => {
    triggerLoad();
  });

  function renderLLMResponse(response) {
    // Clear previous LLM response if any
    llmRender.innerHTML = "";

    // Create a container for the shadow DOM
    const shadowContainer = document.createElement("div");
    shadowContainer.classList.add("llm-shadow-container");
    
    // Attach Shadow DOM in closed mode to contain LLM content
    let shadowRoot;
    try {
      shadowRoot = shadowContainer.attachShadow({ mode: "closed" });
    } catch (error) {
      console.error("Error attaching shadow DOM:", error);
      return;
    }

    // Create a base container inside the shadow root
    const contentContainer = document.createElement("div");
    contentContainer.classList.add("llm-content");

    // Inject the HTML content safely
    const htmlContainer = document.createElement("div");
    htmlContainer.innerHTML = response.html || "";
    contentContainer.appendChild(htmlContainer);

    // Append CSS as a style element scoped within the shadow DOM
    const styleEl = document.createElement("style");
    styleEl.textContent = response.css || "";
    contentContainer.appendChild(styleEl);

    // Append JS by creating a new script element.
    // Wrap in a function to avoid leaking variables, and execute inside the shadow DOM context.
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
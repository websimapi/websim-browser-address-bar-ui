document.addEventListener("DOMContentLoaded", () => {
  const simulateLoadBtn = document.getElementById("simulateLoad");
  const loader = document.getElementById("loader");
  const addressInput = document.getElementById("address-input");

  simulateLoadBtn.addEventListener("click", () => {
    loader.classList.remove("hidden");
    // Simulate a loading delay of 2 seconds
    setTimeout(() => {
      loader.classList.add("hidden");
      alert(`Loaded: ${addressInput.value}`);
    }, 2000);
  });

  // Optional: Add interaction to simulate updating URL
  addressInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      simulateLoadBtn.click();
    }
  });
});
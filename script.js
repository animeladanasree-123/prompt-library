
const DB_NAME = "PromptlyLibraryDB";
const STORE_NAME = "prompts";

let db;
let prompts = [];
let activeView = "all";
let activeCategory = "All";
let toastTimer;

// Get HTML elements
const $ = (id) => document.getElementById(id);

// DATABASE INTEGRATION - IndexedDB

function openDatabase() {
  return new Promise((resolve, reject) => {
    if (!("indexedDB" in window)) {
      reject(new Error("IndexedDB is not supported."));
      return;
    }

    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = (event) => {
      const database = event.target.result;

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(
          STORE_NAME,
          { keyPath: "id" }
        );

        store.createIndex("category", "category", {
          unique: false
        });

        store.createIndex("createdAt", "createdAt", {
          unique: false
        });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Database request handler

function databaseRequest(mode, action) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, mode);
    const store = transaction.objectStore(STORE_NAME);
    const request = action(store);

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// Get all prompts

async function getAllPrompts() {
  return (
    await databaseRequest("readonly", store => store.getAll())
  ).sort((a, b) => b.createdAt - a.createdAt);
}

// Save prompt

async function savePromptToDatabase(prompt) {
  await databaseRequest(
    "readwrite",
    store => store.put(prompt)
  );
}

// Delete prompt

async function deletePromptFromDatabase(id) {
  await databaseRequest(
    "readwrite",
    store => store.delete(id)
  );
}

// SECURITY - Escape HTML

function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// Format date

function formatDate(timestamp) {
  return new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(timestamp));
}

// Notification message

function showToast(message) {
  const toast = $("toast");

  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2300);
}

// DISPLAY PROMPTS

function render() {

  const search = $("searchInput").value.trim().toLowerCase();
  const sort = $("sortSelect").value;

  let visible = [...prompts];

  // Favorites filter

  if (activeView === "favorites") {
    visible = visible.filter(prompt => prompt.favorite);
  }

  // Category filter

  if (activeCategory !== "All") {
    visible = visible.filter(
      prompt => prompt.category === activeCategory
    );
  }

  // Search functionality

  if (search) {
    visible = visible.filter(prompt =>
      `${prompt.title} ${prompt.description} ${prompt.text} ${prompt.category}`
        .toLowerCase()
        .includes(search)
    );
  }

  // Sorting functionality

  if (sort === "oldest") {
    visible.sort((a, b) => a.createdAt - b.createdAt);
  }

  if (sort === "title") {
    visible.sort((a, b) =>
      a.title.localeCompare(b.title)
    );
  }

  if (sort === "newest") {
    visible.sort((a, b) => b.createdAt - a.createdAt);
  }

  // Update statistics

  $("totalStat").textContent = prompts.length;

  $("favoriteStat").textContent =
    prompts.filter(prompt => prompt.favorite).length;

  $("allCount").textContent = prompts.length;

  $("categoryStat").textContent =
    new Set(prompts.map(prompt => prompt.category)).size;

  // Update headings

  $("listHeading").textContent =
    activeView === "favorites"
      ? "Favorite prompts"
      : activeCategory !== "All"
      ? `${activeCategory} prompts`
      : "All prompts";

  const heading =
    activeView === "favorites"
      ? "Your favorite prompts"
      : activeCategory !== "All"
      ? `${escapeHTML(activeCategory)} prompts`
      : "Your prompt library";

  $("pageTitle").innerHTML = `${heading}<span>.</span>`;

  $("breadcrumbCurrent").textContent =
    activeView === "favorites"
      ? "Favorites"
      : activeCategory === "All"
      ? "All prompts"
      : activeCategory;

  $("resultSummary").textContent =
    `${visible.length} ${visible.length === 1 ? "prompt" : "prompts"} found`;

  // Display prompt cards

  $("promptGrid").innerHTML = visible.map(prompt => `

    <article class="prompt-card">

      <div class="card-top">

        <span class="category-pill ${prompt.category.toLowerCase()}">
          ${escapeHTML(prompt.category)}
        </span>

        <div class="card-actions">

          <button
            class="icon-button favorite-button ${prompt.favorite ? "is-favorite" : ""}"
            data-action="favorite"
            data-id="${prompt.id}"
            title="Toggle favorite"
          >
            ${prompt.favorite ? "♥" : "♡"}
          </button>

          <button
            class="icon-button"
            data-action="edit"
            data-id="${prompt.id}"
            title="Edit prompt"
          >
            ✎
          </button>

          <button
            class="icon-button"
            data-action="delete"
            data-id="${prompt.id}"
            title="Delete prompt"
          >
            ⌫
          </button>

        </div>

      </div>

      <h3>${escapeHTML(prompt.title)}</h3>

      <p class="description">
        ${escapeHTML(prompt.description || "No description added.")}
      </p>

      <div class="prompt-preview">
        ${escapeHTML(prompt.text)}
      </div>

      <div class="card-footer">

        <span class="card-date">
          ${formatDate(prompt.updatedAt || prompt.createdAt)}
        </span>

        <button
          class="copy-button"
          data-action="copy"
          data-id="${prompt.id}"
        >
          Copy prompt ↗
        </button>

      </div>

    </article>

  `).join("");

  // Empty state

  $("emptyState").hidden = visible.length !== 0;
  $("promptGrid").hidden = visible.length === 0;

}

// OPEN ADD / EDIT MODAL

function openModal(prompt = null) {

  $("promptForm").reset();

  $("promptId").value = prompt?.id || "";
  $("promptTitle").value = prompt?.title || "";
  $("promptCategory").value = prompt?.category || "Writing";
  $("promptDescription").value = prompt?.description || "";
  $("promptText").value = prompt?.text || "";

  $("modalTitle").textContent =
    prompt ? "Edit prompt" : "Create a prompt";

  $("savePromptBtn").textContent =
    prompt ? "Save changes" : "Save prompt";

  $("modalBackdrop").hidden = false;

  $("promptTitle").focus();
}

// CLOSE MODAL

function closeModal() {
  $("modalBackdrop").hidden = true;
}

// ADD AND UPDATE PROMPTS

async function handleFormSubmit(event) {

  event.preventDefault();

  const id = $("promptId").value || crypto.randomUUID();

  const existing = prompts.find(
    prompt => prompt.id === id
  );

  const now = Date.now();

  const prompt = {

    id: id,

    title: $("promptTitle").value.trim(),

    category: $("promptCategory").value,

    description: $("promptDescription").value.trim(),

    text: $("promptText").value.trim(),

    favorite: existing?.favorite || false,

    createdAt: existing?.createdAt || now,

    updatedAt: now

  };

  if (!prompt.title || !prompt.text) {
    showToast("Please enter a title and prompt text.");
    return;
  }

  try {

    await savePromptToDatabase(prompt);

    prompts = await getAllPrompts();

    closeModal();

    render();

    showToast(
      existing
        ? "Prompt updated successfully."
        : "Prompt saved successfully."
    );

  } catch (error) {

    console.error(error);

    showToast("Could not save the prompt. Please try again.");

  }
}

// EDIT, DELETE, COPY AND FAVORITE

async function handleGridClick(event) {

  const button = event.target.closest("button[data-action]");

  if (!button) return;

  const { action, id } = button.dataset;

  const prompt = prompts.find(
    item => item.id === id
  );

  if (!prompt) return;

  try {

    // Copy prompt

    if (action === "copy") {

      await navigator.clipboard.writeText(prompt.text);

      showToast("Prompt copied to clipboard.");

    }

    // Edit prompt

    else if (action === "edit") {

      openModal(prompt);

    }

    // Delete prompt

    else if (action === "delete") {

      if (!window.confirm(`Delete "${prompt.title}"? This cannot be undone.`)) {
        return;
      }

      await deletePromptFromDatabase(id);

      prompts = await getAllPrompts();

      render();

      showToast("Prompt deleted.");

    }

    // Add to favorites

    else if (action === "favorite") {

      prompt.favorite = !prompt.favorite;

      prompt.updatedAt = Date.now();

      await savePromptToDatabase(prompt);

      prompts = await getAllPrompts();

      render();

      showToast(
        prompt.favorite
          ? "Added to favorites."
          : "Removed from favorites."
      );

    }

  } catch (error) {

    console.error(error);

    showToast(
      action === "copy"
        ? "Clipboard access was blocked by your browser."
        : "Something went wrong."
    );

  }
}

// NAVIGATION - ALL PROMPTS / FAVORITES

function setView(view) {

  activeView = view;
  activeCategory = "All";

  document.querySelectorAll("[data-view]").forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.view === view
    );

  });

  document.querySelectorAll("[data-category]").forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.category === "All"
    );

  });

  render();

}

// CATEGORY FILTER

function setCategory(category) {

  activeView = "all";
  activeCategory = category;

  document.querySelectorAll("[data-view]").forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.view === "all"
    );

  });

  document.querySelectorAll("[data-category]").forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.category === category
    );

  });

  render();

}

// INITIALIZE APPLICATION

async function initialize() {

  try {

    db = await openDatabase();

    prompts = await getAllPrompts();

    render();

  } catch (error) {

    console.error(error);

    showToast(
      "Database could not be opened. Try a current browser."
    );

  }

  // Open modal

  $("addPromptBtn").addEventListener("click", () => openModal());

  $("emptyAddBtn").addEventListener("click", () => openModal());

  // Close modal

  $("closeModalBtn").addEventListener("click", closeModal);

  $("cancelModalBtn").addEventListener("click", closeModal);

  $("modalBackdrop").addEventListener("click", event => {

    if (event.target === $("modalBackdrop")) {
      closeModal();
    }

  });

  // Form submission

  $("promptForm").addEventListener(
    "submit",
    handleFormSubmit
  );

  // Prompt card actions

  $("promptGrid").addEventListener(
    "click",
    handleGridClick
  );

  // Search

  $("searchInput").addEventListener("input", render);

  // Sorting

  $("sortSelect").addEventListener("change", render);

  // Navigation

  document.querySelectorAll("[data-view]").forEach(button => {

    button.addEventListener("click", () => {
      setView(button.dataset.view);
    });

  });

  // Categories

  document.querySelectorAll("[data-category]").forEach(button => {

    button.addEventListener("click", () => {
      setCategory(button.dataset.category);
    });

  });

  // Keyboard shortcuts

  document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
      closeModal();
    }

    if (
      (event.ctrlKey || event.metaKey) &&
      event.key.toLowerCase() === "k"
    ) {

      event.preventDefault();

      $("searchInput").focus();

    }

  });

}

// Start application

document.addEventListener(
  "DOMContentLoaded",
  initialize
);

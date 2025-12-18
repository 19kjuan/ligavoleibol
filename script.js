const HEADING_SELECTOR = "main h1, main h2, main h3, main h4";
const SITE_PAGES = [
  { title: "Home", url: "index.html" },
  { title: "Ediciones anteriores", url: "ediciones-anteriores.html" },
  { title: "Escuela", url: "escuela.html" },
  { title: "Torneos", url: "torneos.html" },
  { title: "Comunicaciones", url: "comunicaciones.html" },
  { title: "Documentos", url: "documentos.html" },
  { title: "Uniforme", url: "uniforme.html" },
];
let searchIndexPromise = null;

// Año dinámico en el footer
const yearSpan = document.getElementById("year");
if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

// Menú móvil
const navToggle = document.querySelector(".nav-toggle");
const navList = document.querySelector(".nav-list");

if (navToggle && navList) {
  navToggle.addEventListener("click", () => {
    navList.classList.toggle("open");
  });

  // Cerrar menú móvil al hacer clic en un enlace
  const navLinks = navList.querySelectorAll("a");
  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      if (navList.classList.contains("open")) {
        navList.classList.remove("open");
      }
    });
  });
}

// Anclas para encabezados
prepareHeadingAnchors(document);

// Búsqueda global
const searchForms = document.querySelectorAll(".search-form");
if (searchForms.length) {
  initGlobalSearch(searchForms);
}

function initGlobalSearch(forms) {
  const overlay = createSearchOverlay();
  const overlayTitle = overlay.querySelector(".search-overlay-title");
  const emptyState = overlay.querySelector(".search-overlay-empty");
  const resultsList = overlay.querySelector(".search-overlay-results");
  const closeTargets = overlay.querySelectorAll("[data-close-search]");
  const closeButton = overlay.querySelector(".search-overlay-close");
  let lastFocusedElement = null;

  forms.forEach((form) => {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const input = form.querySelector("input[name='q']");
      const query = input ? input.value.trim() : "";
      if (input) {
        input.blur();
      }
      handleSearch(query);
    });
  });

  closeTargets.forEach((target) => {
    target.addEventListener("click", () => closeOverlay());
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && overlay.classList.contains("visible")) {
      closeOverlay();
    }
  });

  async function handleSearch(query) {
    openOverlay();
    updateOverlayTitle(query);
    if (!query) {
      renderEmpty("Ingresa un término para buscar.");
      return;
    }

    renderEmpty("Buscando resultados...");
    try {
      const results = await searchSite(query);
      if (!results.length) {
        renderEmpty(`No se encontraron resultados para “${query}”.`);
        return;
      }
      renderResults(results);
    } catch (error) {
      console.error("Error al realizar la búsqueda", error);
      renderEmpty("No se pudo completar la búsqueda. Intenta nuevamente.");
    }
  }

  function openOverlay() {
    lastFocusedElement = document.activeElement;
    overlay.classList.add("visible");
    overlay.setAttribute("aria-hidden", "false");
    document.body.classList.add("search-open");
    if (closeButton) {
      closeButton.focus();
    }
  }

  function closeOverlay() {
    overlay.classList.remove("visible");
    overlay.setAttribute("aria-hidden", "true");
    document.body.classList.remove("search-open");
    resultsList.innerHTML = "";
    emptyState.hidden = false;
    emptyState.textContent = "Ingresa un término para buscar.";
    updateOverlayTitle("");
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
  }

  function updateOverlayTitle(query) {
    if (overlayTitle) {
      overlayTitle.textContent = query
        ? `Resultados para “${query}”`
        : "Búsqueda";
    }
  }

  function renderEmpty(message) {
    emptyState.hidden = false;
    emptyState.textContent = message;
    resultsList.innerHTML = "";
  }

  function renderResults(results) {
    emptyState.hidden = true;
    resultsList.innerHTML = "";

    results.forEach((entry) => {
      const item = document.createElement("li");
      item.className = "search-overlay-result";

      const link = document.createElement("a");
      link.href = entry.url;
      link.addEventListener("click", () => {
        overlay.classList.remove("visible");
        overlay.setAttribute("aria-hidden", "true");
        document.body.classList.remove("search-open");
      });

      const sectionLabel = document.createElement("span");
      sectionLabel.className = "result-section";
      sectionLabel.textContent = entry.pageTitle;

      const title = document.createElement("span");
      title.className = "result-title";
      title.textContent = entry.heading;

      const snippet = document.createElement("span");
      snippet.className = "result-snippet";
      snippet.textContent = entry.snippet;

      link.appendChild(sectionLabel);
      link.appendChild(title);
      link.appendChild(snippet);
      item.appendChild(link);
      resultsList.appendChild(item);
    });
  }
}

function createSearchOverlay() {
  const overlay = document.createElement("div");
  overlay.className = "search-overlay";
  overlay.setAttribute("aria-hidden", "true");
  overlay.innerHTML = `
    <div class="search-overlay-backdrop" data-close-search></div>
    <div class="search-overlay-panel" role="dialog" aria-modal="true" aria-label="Resultados de búsqueda">
      <div class="search-overlay-header">
        <div>
          <p class="search-overlay-label">Barra de búsqueda</p>
          <h2 class="search-overlay-title">Búsqueda</h2>
        </div>
        <button type="button" class="search-overlay-close" aria-label="Cerrar resultados" data-close-search>×</button>
      </div>
      <div class="search-overlay-body">
        <p class="search-overlay-empty" role="status">Ingresa un término para buscar.</p>
        <ul class="search-overlay-results" role="list"></ul>
      </div>
    </div>
  `;
  document.body.appendChild(overlay);
  return overlay;
}

function prepareHeadingAnchors(rootDoc) {
  const slugCounts = {};
  rootDoc.querySelectorAll(HEADING_SELECTOR).forEach((heading, index) => {
    if (heading.id) {
      slugCounts[heading.id] = true;
      return;
    }

    const baseSlug =
      slugify(heading.textContent) || `seccion-${index + 1}-${heading.tagName.toLowerCase()}`;
    let candidate = baseSlug;
    let counter = 2;

    while (slugCounts[candidate] || rootDoc.getElementById(candidate)) {
      candidate = `${baseSlug}-${counter++}`;
    }

    heading.id = candidate;
    slugCounts[candidate] = true;
  });
}

function getCurrentPageFile() {
  const path = window.location.pathname;
  const lastSegment = path.substring(path.lastIndexOf("/") + 1);
  return lastSegment || "index.html";
}

async function searchSite(query) {
  const normalizedQuery = normalizeText(query);
  const index = await buildSearchIndex();

  return index
    .map((entry) => {
      if (entry.searchBlob.includes(normalizedQuery)) {
        return {
          ...entry,
          relevance: entry.weight,
        };
      }
      return null;
    })
    .filter(Boolean)
    .sort((a, b) => b.relevance - a.relevance)
    .slice(0, 12);
}

function buildSearchIndex() {
  if (searchIndexPromise) {
    return searchIndexPromise;
  }

  const currentPageFile = getCurrentPageFile();
  const currentConfig =
    SITE_PAGES.find((page) => page.url === currentPageFile) || {
      title: document.title || "Página actual",
      url: currentPageFile,
    };

  const localEntries = extractEntries(document, currentConfig);
  const remotePages = SITE_PAGES.filter((page) => page.url !== currentPageFile);

  searchIndexPromise = Promise.all(remotePages.map(fetchPageEntries))
    .then((remoteEntries) => [...localEntries, ...remoteEntries.flat()])
    .catch(() => localEntries);

  return searchIndexPromise;
}

async function fetchPageEntries(page) {
  try {
    const response = await fetch(page.url, { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`No se pudo cargar ${page.url}`);
    }
    const text = await response.text();
    const parser = new DOMParser();
    const doc = parser.parseFromString(text, "text/html");
    return extractEntries(doc, page);
  } catch (error) {
    console.warn("Error al indexar página", page.url, error);
    return [];
  }
}

function extractEntries(rootDoc, page) {
  prepareHeadingAnchors(rootDoc);
  const entries = [];
  const headings = rootDoc.querySelectorAll(HEADING_SELECTOR);

  headings.forEach((heading) => {
    if (!heading.id) {
      return;
    }

    const snippet = buildSnippet(heading);
    entries.push({
      pageTitle: page.title,
      url: `${page.url}#${heading.id}`,
      heading: heading.textContent.trim(),
      snippet,
      weight: getHeadingWeight(heading.tagName),
      searchBlob: normalizeText(`${heading.textContent} ${snippet}`),
    });
  });

  if (!entries.length) {
    const main = rootDoc.querySelector("main");
    if (main) {
      const text = main.textContent.replace(/\s+/g, " ").trim();
      if (text) {
        entries.push({
          pageTitle: page.title,
          url: page.url,
          heading: page.title,
          snippet: text.slice(0, 160),
          weight: 1,
          searchBlob: normalizeText(text),
        });
      }
    }
  }

  return entries;
}

function buildSnippet(heading) {
  const maxLength = 200;
  let snippetText = "";
  let node = heading.nextElementSibling;

  while (node && snippetText.length < maxLength) {
    const text = node.textContent.replace(/\s+/g, " ").trim();
    if (text) {
      snippetText += `${text} `;
    }
    node = node.nextElementSibling;
  }

  if (!snippetText.trim() && heading.parentElement) {
    snippetText = heading.parentElement.textContent.replace(/\s+/g, " ").trim();
  }

  snippetText = snippetText.trim();
  if (snippetText.length > maxLength) {
    return `${snippetText.slice(0, maxLength - 1)}…`;
  }

  return snippetText || heading.textContent.trim();
}

function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeText(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getHeadingWeight(tagName) {
  switch (tagName.toUpperCase()) {
    case "H1":
      return 4;
    case "H2":
      return 3;
    case "H3":
      return 2;
    default:
      return 1;
  }
}


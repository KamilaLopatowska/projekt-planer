import { loadFromSession, setUserAndLoadData, getState, subscribe, dispatch } from "./store.js";
import { login, register, logout } from "./auth.js";

async function loadThemes() {
  const res = await fetch("./data/themes.json");
  if (!res.ok) throw new Error("Nie udało się wczytać themes.json");
  return res.json();
}

function applyTheme(themeId, themes) {
  const theme = themes.find(t => t.id === themeId) || themes[0];
  for (const [k, v] of Object.entries(theme.vars)) {
    document.documentElement.style.setProperty(k, v);
  }
}

function toast(msg = "Zapisano ✨") {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"), 1200);
}

function renderWidgets() {
  const grid = document.getElementById("widgetsGrid");
  if (!grid) return;

  const { data } = getState();
  grid.innerHTML = "";

  for (const w of data.widgets) {
    const col = document.createElement("div");
    col.className = "widget-col";
    col.dataset.widgetId = w.id;
    col.draggable = true;

    const card = document.createElement("planner-card");
    card.setAttribute("title", w.name);
    card.setAttribute("widget-id", w.id);
    card.setAttribute("widget-type", w.type);

    const body = document.createElement("div");
    body.slot = "body";

    if (w.type === "calendar") {
      const el = document.createElement("calendar-widget");
      el.setAttribute("widget-id", w.id);
      body.appendChild(el);
    } else if (w.type === "list") {
      const el = document.createElement("list-widget");
      el.setAttribute("widget-id", w.id);
      body.appendChild(el);
    } else if (w.type === "table") {
      const el = document.createElement("table-widget");
      el.setAttribute("widget-id", w.id);
      body.appendChild(el);
    } else {
      body.textContent = "Nieznany widget.";
    }

    card.appendChild(body);
    col.appendChild(card);
    grid.appendChild(col);
  }

  enableDragDrop(grid);
}

function enableDragDrop(grid) {
  let dragId = null;

  grid.querySelectorAll("[data-widget-id]").forEach(node => {
    node.addEventListener("dragstart", (e) => {
      dragId = node.dataset.widgetId;
      node.classList.add("dragging");
      e.dataTransfer.effectAllowed = "move";
    });

    node.addEventListener("dragend", () => {
      node.classList.remove("dragging");
      grid.querySelectorAll(".drop-target").forEach(x => x.classList.remove("drop-target"));
      dragId = null;
    });

    node.addEventListener("dragover", (e) => {
      e.preventDefault();
      node.classList.add("drop-target");
      e.dataTransfer.dropEffect = "move";
    });

    node.addEventListener("dragleave", () => {
      node.classList.remove("drop-target");
    });

    node.addEventListener("drop", (e) => {
      e.preventDefault();
      node.classList.remove("drop-target");
      const toId = node.dataset.widgetId;

      if (dragId && toId && dragId !== toId) {
        dispatch({ type: "REORDER_WIDGETS", fromId: dragId, toId });
        toast("Przestawiono ✨");
      }
    });
  });
}

function wireAuthHandlers(appEl) {
  const form = appEl.querySelector("#authForm");
  if (!form) return;

  let chosenMode = "login";
  const buttons = form.querySelectorAll('button[name="mode"]');
  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      chosenMode = btn.value;
    });
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const fd = new FormData(form);
    const username = String(fd.get("username") || "").trim();
    const password = String(fd.get("password") || "");

    const mode = e.submitter?.value || chosenMode || "login";

    try {
      const user = mode === "register"
        ? await register(username, password)
        : await login(username, password);

      setUserAndLoadData(user);
    } catch (err) {
      console.error(err);
      alert(err?.message || "Błąd logowania/rejestracji.");
    }
  });
}

async function wireDashboardHandlers(appEl, themes) {
  const { user, data } = getState();

  const hello = appEl.querySelector("#helloPill");
  if (hello) hello.textContent = `Zalogowano jako: ${user.username}`;

  const themeSel = appEl.querySelector("#themeSelect");
  if (themeSel) {
    themeSel.innerHTML = themes.map(t => `<option value="${t.id}">${t.name}</option>`).join("");
    themeSel.value = data.theme;
    applyTheme(data.theme, themes);

    themeSel.addEventListener("change", () => {
      dispatch({ type: "SET_THEME", themeId: themeSel.value });
      applyTheme(themeSel.value, themes);
      toast("Zmieniono motyw ✨");
    });
  }

  const logoutBtn = appEl.querySelector("#logoutBtn");
  logoutBtn?.addEventListener("click", () => {
    logout();
    location.reload();
  });

  const addWidgetBtn = appEl.querySelector("#addWidgetBtn");
  addWidgetBtn?.addEventListener("click", () => openAddWidgetModal());

  renderWidgets();

  appEl.addEventListener("planner:deleteWidget", (e) => {
    const widgetId = e.detail?.widgetId;
    if (!widgetId) return;
    dispatch({ type: "DELETE_WIDGET", widgetId });
    toast("Usunięto ✨");
  });

  function openAddWidgetModal() {
    const modal = document.getElementById("globalModal");
    if (!modal) return;

    modal.open({
      title: "Dodaj widget ✿",
      contentHTML: `
        <form id="addWidgetForm" class="form">
          <div class="field">
            <label>Nazwa</label>
            <input name="name" required placeholder="np. Nauka, Zakupy, Plan..." />
          </div>
          <div class="field">
            <label>Typ</label>
            <select name="type" class="pill" required>
              <option value="calendar">Kalendarz (miesiąc)</option>
              <option value="list">Lista</option>
              <option value="table">Tabela</option>
            </select>
          </div>
          <button class="btn" type="submit">Dodaj</button>
        </form>
      `
    });

    const form = modal.shadowRoot.querySelector("#addWidgetForm");
    form?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const name = String(fd.get("name") || "Nowy widget");
      const type = String(fd.get("type") || "list");

      const widget = makeWidget(type, name);
      dispatch({ type: "ADD_WIDGET", widget });
      modal.close();
      toast("Dodano ✨");
    }, { once: true });
  }

  function makeWidget(type, name) {
    const id = `w_${crypto.randomUUID()}`;
    if (type === "calendar") return { id, type, name, monthOffset: 0, events: {} };
    if (type === "list") return { id, type, name, items: [] };
    return { id, type, name, columns: ["Kolumna 1", "Kolumna 2"], rows: [["", ""]] };
  }
}

async function boot() {
  const app = document.getElementById("app");
  if (!app) return;

  const themesPayload = await loadThemes();
  const themes = themesPayload.themes;

  loadFromSession();

  const rerender = async () => {
    const { renderApp } = await import("./router.js");
    const { user } = getState();

    app.innerHTML = "";
    renderApp(app);

    if (!user) {
      wireAuthHandlers(app);
    } else {
      await wireDashboardHandlers(app, themes);
    }
  };

  subscribe(() => rerender());
  await rerender();
}

boot().catch(err => {
  console.error(err);
  alert("Błąd uruchomienia aplikacji.");
});

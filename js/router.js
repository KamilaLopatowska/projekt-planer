import { getState } from "./store.js";

export function renderApp(container) {
  const { user } = getState();
  if (!user) {
    container.innerHTML = "";
    container.appendChild(buildAuthView());
  } else {
    container.innerHTML = "";
    container.appendChild(buildDashboardView());
  }
}

function buildAuthView() {
  const wrap = document.createElement("div");
  wrap.className = "auth-wrap";
  wrap.innerHTML = `
    <div class="auth card">
      <div class="brand">
        <span class="badge">✿ Cute Planner</span>
        <span class="muted">— logowanie lokalne</span>
      </div>
      <div class="muted">Zaloguj się lub załóż konto. Dane zapisują się w localStorage.</div>

      <form class="form" id="authForm">
        <div class="field">
          <label>Login</label>
          <input required name="username" autocomplete="username" placeholder="np. ania" />
        </div>
        <div class="field">
          <label>Hasło</label>
          <input required name="password" type="password" autocomplete="current-password" placeholder="••••••••" />
        </div>

        <div class="split">
          <button class="btn" type="submit" name="mode" value="login">Zaloguj</button>
          <button class="btn secondary" type="submit" name="mode" value="register">Załóż konto</button>
        </div>
      </form>
    </div>
  `;
  return wrap;
}

function buildDashboardView() {
  const root = document.createElement("div");
  root.className = "container";
  root.innerHTML = `
    <div class="topbar">
      <div class="brand">
        <span class="badge">✿ Cute Planner</span>
        <span class="pill" id="helloPill"></span>
      </div>

      <div class="actions">
        <select class="pill" id="themeSelect" aria-label="Motyw"></select>
        <button class="btn" id="addWidgetBtn">+ Dodaj widget</button>
        <button class="btn danger" id="logoutBtn">Wyloguj</button>
      </div>
    </div>

    <div class="grid" id="widgetsGrid"></div>

    <cute-modal id="globalModal"></cute-modal>
    <div class="toast" id="toast">Zapisano ✨</div>
  `;
  return root;
}

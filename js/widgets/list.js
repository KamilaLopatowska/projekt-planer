import { getState, dispatch } from "../store.js";

const tpl = document.createElement("template");
tpl.innerHTML = `
  <style>
    .row{ display:flex; gap:8px; margin-bottom: 10px; }
    input{
      flex:1;
      padding: 12px 12px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.85);
      outline: none;
    }
    input:focus{
      border-color: rgba(255,119,183,0.5);
      box-shadow: 0 0 0 4px rgba(255,119,183,0.16);
    }
    .btn{
      border: 0;
      border-radius: 999px;
      padding: 10px 14px;
      cursor:pointer;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
      color:white;
      font-weight: 900;
    }
    .list{ display:grid; gap: 8px; }
    .item{
      display:flex;
      align-items:center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 14px;
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.7);
    }
    .left{ display:flex; align-items:center; gap:10px; }
    .txt{ font-weight: 800; }
    .done .txt{ text-decoration: line-through; opacity:.6; }
    .del{
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.7);
      border-radius: 999px;
      padding: 6px 10px;
      cursor:pointer;
      font-weight: 900;
    }
  </style>

  <form class="row" id="form">
    <input id="inp" name="text" placeholder="Dodaj zadanie..." required />
    <button class="btn" type="submit">+ Dodaj</button>
  </form>

  <div class="list" id="list"></div>
`;

export class ListWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(tpl.content.cloneNode(true));
  }

  connectedCallback() {
    this.shadowRoot.getElementById("form").addEventListener("submit", (e) => {
      e.preventDefault();
      const inp = this.shadowRoot.getElementById("inp");
      const text = inp.value.trim();
      if (!text) return;

      const w = this.widget;
      dispatch({
        type: "LIST_ADD_ITEM",
        widgetId: w.id,
        item: { id: `i_${crypto.randomUUID()}`, text, done: false }
      });

      inp.value = "";
      this.render();
    });

    // delegacja zdarzeń
    this.shadowRoot.getElementById("list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;

      const action = btn.getAttribute("data-action");
      const itemId = btn.getAttribute("data-id");
      const w = this.widget;

      if (action === "toggle") {
        dispatch({ type: "LIST_TOGGLE_ITEM", widgetId: w.id, itemId });
        this.render();
      }
      if (action === "delete") {
        dispatch({ type: "LIST_DELETE_ITEM", widgetId: w.id, itemId });
        this.render();
      }
    });

    this.render();
  }

  get widgetId() {
    return this.getAttribute("widget-id");
  }

  get widget() {
    const { data } = getState();
    return data.widgets.find(w => w.id === this.widgetId);
  }

  render() {
    const w = this.widget;
    if (!w) return;

    const list = this.shadowRoot.getElementById("list");
    list.innerHTML = "";

    if (!w.items.length) {
      list.innerHTML = `<div style="opacity:.65;font-weight:900;">Brak zadań ✿</div>`;
      return;
    }

    for (const it of w.items) {
      const row = document.createElement("div");
      row.className = `item ${it.done ? "done" : ""}`;
      row.innerHTML = `
        <div class="left">
          <button class="del" data-action="toggle" data-id="${it.id}">${it.done ? "↩" : "✓"}</button>
          <div class="txt">${escapeHtml(it.text)}</div>
        </div>
        <button class="del" data-action="delete" data-id="${it.id}">Usuń</button>
      `;
      list.appendChild(row);
    }
  }
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

customElements.define("list-widget", ListWidget);

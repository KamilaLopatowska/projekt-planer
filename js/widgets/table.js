import { getState, dispatch } from "../store.js";

const tpl = document.createElement("template");
tpl.innerHTML = `
  <style>
    .bar{
      display:flex;
      align-items:center;
      justify-content: space-between;
      gap:10px;
      margin-bottom: 10px;
      flex-wrap: wrap;
    }
    .btn{
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.7);
      border-radius: 999px;
      padding: 8px 10px;
      cursor:pointer;
      font-weight: 900;
    }
    table{
      width:100%;
      border-collapse: separate;
      border-spacing: 0;
      overflow: hidden;
      border: 1px solid var(--line);
      border-radius: 14px;
      background: rgba(255,255,255,0.65);
    }
    th, td{
      border-bottom: 1px solid var(--line);
      border-right: 1px solid var(--line);
      padding: 10px;
      vertical-align: top;
      font-weight: 800;
    }
    th:last-child, td:last-child{ border-right: 0; }
    tr:last-child td{ border-bottom: 0; }

    th{
      background: rgba(255,255,255,0.7);
      font-weight: 900;
      font-size: 13px;
      opacity: .92;
    }

    th[contenteditable="true"]{
      outline: none;
      cursor: text;
    }
    th[contenteditable="true"]:focus{
      box-shadow: inset 0 0 0 3px rgba(255,119,183,0.16);
      border-radius: 10px;
      background: rgba(255,255,255,0.85);
    }

    td{
      background: rgba(255,255,255,0.58);
    }
    td[contenteditable="true"]{
      outline: none;
    }
    td[contenteditable="true"]:focus{
      box-shadow: inset 0 0 0 3px rgba(122,108,255,0.18);
      border-radius: 8px;
    }

    .hint{ opacity:.65; font-weight: 900; font-size: 12px; }
    .btns{ display:flex; gap:8px; flex-wrap: wrap; }

    .scrollX{
  overflow-x: auto;
  overflow-y: hidden;
  padding-bottom: 8px; /* miejsce na scroll */
  border-radius: 16px;
}

/* opcjonalnie: wygładzenie przewijania */
.scrollX{
  scroll-behavior: smooth;
}

/* cute scrollbar (Chrome/Edge) */
.scrollX::-webkit-scrollbar{
  height: 12px;
}
.scrollX::-webkit-scrollbar-track{
  background: rgba(255,255,255,0.55);
  border: 1px solid var(--line);
  border-radius: 999px;
}
.scrollX::-webkit-scrollbar-thumb{
  background: linear-gradient(135deg, var(--accent), var(--accent2));
  border-radius: 999px;
  border: 2px solid rgba(255,255,255,0.6);
}

/* Firefox */
.scrollX{
  scrollbar-width: thin;
  scrollbar-color: var(--accent) rgba(255,255,255,0.55);
}

  </style>

  <div class="bar">
    <div class="btns">
      <button class="btn" id="addCol" type="button">+ Kolumna</button>
      <button class="btn" id="addRow" type="button">+ Wiersz</button>
    </div>
  </div>

  <div class="scrollX">
  <div id="wrap"></div>
</div>

`;

export class TableWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(tpl.content.cloneNode(true));
  }

  connectedCallback() {
    // + Kolumna 
    this.shadowRoot.getElementById("addCol").addEventListener("click", () => {
      const w = this.widget;
      if (!w) return;
      dispatch({ type: "TABLE_ADD_COL", widgetId: w.id });
      this.render();
    });

    // + Wiersz
    this.shadowRoot.getElementById("addRow").addEventListener("click", () => {
      const w = this.widget;
      if (!w) return;
      dispatch({ type: "TABLE_ADD_ROW", widgetId: w.id });
      this.render();
    });

    this.render();
  }

  get widgetId() {
    return this.getAttribute("widget-id");
  }

  get widget() {
    const { data } = getState();
    if (!data) return null;
    return data.widgets.find(w => w.id === this.widgetId);
  }

  render() {
    const w = this.widget;
    if (!w) return;

    const wrap = this.shadowRoot.getElementById("wrap");
    wrap.innerHTML = "";

    const table = document.createElement("table");

    // HEAD
    const thead = document.createElement("thead");
    const trh = document.createElement("tr");

    w.columns.forEach((c, colIndex) => {
      const th = document.createElement("th");
      th.contentEditable = "true";
      th.textContent = c;

      th.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          th.blur();
        }
      });

      th.addEventListener("blur", () => {
        const newName = (th.textContent || "").trim() || `Kolumna ${colIndex + 1}`;
        dispatch({ type: "TABLE_SET_COL_NAME", widgetId: w.id, colIndex, name: newName });
        th.textContent = newName;
      });

      trh.appendChild(th);
    });

    thead.appendChild(trh);

    // BODY
    const tbody = document.createElement("tbody");

    w.rows.forEach((row, r) => {
      const tr = document.createElement("tr");

      const safeRow = Array.from({ length: w.columns.length }, (_, i) => row[i] ?? "");

      safeRow.forEach((cell, c) => {
        const td = document.createElement("td");
        td.contentEditable = "true";
        td.textContent = cell ?? "";

        td.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            td.blur();
          }
        });

        td.addEventListener("blur", () => {
          dispatch({
            type: "TABLE_SET_CELL",
            widgetId: w.id,
            rowIndex: r,
            colIndex: c,
            value: td.textContent
          });
        });

        tr.appendChild(td);
      });

      tbody.appendChild(tr);
    });

    table.appendChild(thead);
    table.appendChild(tbody);
    wrap.appendChild(table);
  }
}

customElements.define("table-widget", TableWidget);


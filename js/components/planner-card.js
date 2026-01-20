const tpl = document.createElement("template");
tpl.innerHTML = `
  <style>
    :host{ display:block; }
    .wrap{
      border-radius: var(--radius);
      background: rgba(255,255,255,0.78);
      border: 1px solid var(--line);
      box-shadow: var(--shadow);
      overflow: hidden;
    }
    header{
      display:flex;
      align-items:center;
      justify-content: space-between;
      gap: 10px;
      padding: 12px 12px 10px;
      border-bottom: 1px solid var(--line);
      background: rgba(255,255,255,0.65);
    }
    .title{
      font-weight: 900;
      letter-spacing: 0.2px;
      display:flex;
      align-items:center;
      gap: 10px;
    }
    .type{
      font-size: 12px;
      font-weight: 900;
      opacity: .75;
      padding: 4px 10px;
      border-radius: 999px;
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.7);
    }
    .btn{
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.7);
      border-radius: 999px;
      padding: 7px 10px;
      cursor: pointer;
      font-weight: 900;
    }
    .btn:hover{ filter: brightness(1.03); }
    main{ padding: 12px; }
  </style>

  <div class="wrap">
    <header>
      <div class="title">
        <span id="t"></span>
        <span class="type" id="ty"></span>
      </div>
      <div style="display:flex; gap:8px; align-items:center;">
  <button class="btn" id="drag" title="Przeciągnij">☰</button>
  <button class="btn" id="del">Usuń</button>
</div>

    </header>
    <main>
      <slot name="body"></slot>
    </main>
  </div>
`;

export class PlannerCard extends HTMLElement {
  static get observedAttributes() { return ["title","widget-id","widget-type"]; }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(tpl.content.cloneNode(true));
  }

  connectedCallback() {
  this.shadowRoot.getElementById("del").addEventListener("click", () => {
    const widgetId = this.getAttribute("widget-id");
    this.dispatchEvent(new CustomEvent("planner:deleteWidget", {
      bubbles: true,
      detail: { widgetId }
    }));
  });
  this.#render();

  const dragBtn = this.shadowRoot.getElementById("drag");
  dragBtn.setAttribute("draggable", "true");

  dragBtn.addEventListener("dragstart", (e) => {
    const widgetId = this.getAttribute("widget-id");
    e.dataTransfer.setData("text/plain", widgetId);
    e.dataTransfer.effectAllowed = "move";
    this.dispatchEvent(new CustomEvent("planner:dragstart", {
      bubbles: true,
      detail: { widgetId }
    }));
  });

  dragBtn.addEventListener("dragend", () => {
    const widgetId = this.getAttribute("widget-id");
    this.dispatchEvent(new CustomEvent("planner:dragend", {
      bubbles: true,
      detail: { widgetId }
    }));
  });

  this.#render();
}


  attributeChangedCallback() {
    this.#render();
  }

  #render() {
    const t = this.shadowRoot.getElementById("t");
    const ty = this.shadowRoot.getElementById("ty");
    if (t) t.textContent = this.getAttribute("title") || "Widget";
    if (ty) ty.textContent = this.getAttribute("widget-type") || "";
  }
}

customElements.define("planner-card", PlannerCard);

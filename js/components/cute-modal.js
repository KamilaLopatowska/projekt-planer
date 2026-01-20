const tpl = document.createElement("template");
tpl.innerHTML = `
  <style>
    :host{ position: fixed; inset: 0; display:none; z-index: 50; }
    :host([open]){ display:block; }
    .backdrop{
      position:absolute; inset:0;
      background: rgba(20, 10, 20, 0.35);
      backdrop-filter: blur(8px);
      animation: fadeIn .16s ease;
    }
    .panel{
      position:absolute;
      left:50%; top: 14%;
      transform: translateX(-50%);
      width: min(560px, calc(100% - 28px));
      border-radius: var(--radius);
      background: rgba(255,255,255,0.88);
      border: 1px solid var(--line);
      box-shadow: var(--shadow);
      overflow:hidden;
      animation: popIn .16s ease;
    }
    header{
      display:flex; align-items:center; justify-content: space-between;
      padding: 12px 14px;
      border-bottom: 1px solid var(--line);
      font-weight: 900;
    }
    .x{
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.65);
      border-radius: 999px;
      padding: 6px 10px;
      cursor:pointer;
      font-weight: 900;
    }
    .body{ padding: 14px; }
    @keyframes fadeIn{ from{opacity:0} to{opacity:1} }
    @keyframes popIn{
      from{ opacity:0; transform: translateX(-50%) translateY(-6px) scale(0.98); }
      to{ opacity:1; transform: translateX(-50%) translateY(0px) scale(1); }
    }
  </style>

  <div class="backdrop" id="bg"></div>
  <div class="panel" role="dialog" aria-modal="true">
    <header>
      <div id="title">Modal</div>
      <button class="x" id="close">Zamknij</button>
    </header>
    <div class="body" id="body"></div>
  </div>
`;

export class CuteModal extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(tpl.content.cloneNode(true));
  }

  connectedCallback() {
    this.shadowRoot.getElementById("close").addEventListener("click", () => this.close());
    this.shadowRoot.getElementById("bg").addEventListener("click", () => this.close());
    window.addEventListener("keydown", (e) => {
      if (this.hasAttribute("open") && e.key === "Escape") this.close();
    });
  }

  open({ title, contentHTML }) {
    this.setAttribute("open", "");
    this.shadowRoot.getElementById("title").textContent = title || "✿";
    this.shadowRoot.getElementById("body").innerHTML = contentHTML || "";
  }

  close() {
    this.removeAttribute("open");
    this.shadowRoot.getElementById("body").innerHTML = "";
  }
}

customElements.define("cute-modal", CuteModal);

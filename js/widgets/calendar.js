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
    }
    .btn{
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.7);
      border-radius: 999px;
      padding: 8px 10px;
      cursor: pointer;
      font-weight: 900;
    }
    .month{
      font-weight: 900;
      letter-spacing: .2px;
    }
    .grid{
      display:grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 8px;
    }
    .dow{
      font-size: 12px;
      font-weight: 900;
      opacity: .7;
      text-align:center;
      padding: 4px 0;
    }
    .cell{
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.65);
      border-radius: 14px;
      padding: 8px;
      min-height: 76px;
      cursor:pointer;
      transition: transform .12s ease, filter .12s ease;
      position: relative;
    }
    .cell:hover{ transform: translateY(-1px); filter: brightness(1.02); }
    .daynum{
      font-weight: 900;
      font-size: 12px;
      opacity: .75;
    }
    .dots{
      display:flex; gap:4px; flex-wrap: wrap;
      margin-top: 6px;
    }
    .dot{
      width: 9px; height: 9px;
      border-radius: 999px;
      background: linear-gradient(135deg, var(--accent), var(--accent2));
    }
    .muted{
      opacity: .45;
    }
    .todayBadge{
      position:absolute;
      right: 8px;
      top: 8px;
      font-size: 11px;
      font-weight: 900;
      padding: 2px 8px;
      border-radius: 999px;
      border: 1px solid rgba(255,119,183,0.35);
      background: rgba(255,119,183,0.12);
    }
    .events{
      margin-top: 10px;
      display:grid;
      gap: 8px;
    }
    .event{
      border: 1px solid var(--line);
      border-radius: 14px;
      padding: 10px;
      background: rgba(255,255,255,0.7);
      display:flex;
      align-items:center;
      justify-content: space-between;
      gap: 10px;
    }
    .event strong{ font-weight: 900; }
    .event .time{ font-size: 12px; opacity: .7; font-weight: 900; }
    .event .del{
      border: 1px solid var(--line);
      background: rgba(255,255,255,0.7);
      border-radius: 999px;
      padding: 6px 10px;
      cursor:pointer;
      font-weight: 900;
    }
  </style>

  <div class="bar">
    <div style="display:flex; gap:8px; align-items:center;">
      <button class="btn" id="prev">←</button>
      <div class="month" id="monthLabel"></div>
      <button class="btn" id="next">→</button>
    </div>
    <button class="btn" id="today">Dzisiaj</button>
  </div>

  <div class="grid" id="dow"></div>
  <div class="grid" id="grid"></div>

  <div class="events" id="events"></div>
`;

function isoDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const day = String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function endOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth()+1, 0);
}

export class CalendarWidget extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.shadowRoot.appendChild(tpl.content.cloneNode(true));
    this.selectedDateISO = null;
  }

  connectedCallback() {
    this.shadowRoot.getElementById("prev").addEventListener("click", () => this.changeMonth(-1));
    this.shadowRoot.getElementById("next").addEventListener("click", () => this.changeMonth(1));
    this.shadowRoot.getElementById("today").addEventListener("click", () => this.goToday());
    this.render();
  }

  get widgetId() {
    return this.getAttribute("widget-id");
  }

  get widget() {
    const { data } = getState();
    return data.widgets.find(w => w.id === this.widgetId);
  }

  changeMonth(delta) {
    const w = this.widget;
    if (!w) return;
    dispatch({ type: "CAL_SET_MONTH_OFFSET", widgetId: w.id, monthOffset: (w.monthOffset || 0) + delta });
    this.selectedDateISO = null;
    this.render();
  }

  goToday() {
    const w = this.widget;
    if (!w) return;
    dispatch({ type: "CAL_SET_MONTH_OFFSET", widgetId: w.id, monthOffset: 0 });
    this.selectedDateISO = isoDate(new Date());
    this.render();
  }

  render() {
    const w = this.widget;
    if (!w) return;

    const now = new Date();
    const base = new Date(now.getFullYear(), now.getMonth(), 1);
    base.setMonth(base.getMonth() + (w.monthOffset || 0));

    const monthLabel = this.shadowRoot.getElementById("monthLabel");
    const fmt = new Intl.DateTimeFormat("pl-PL", { month: "long", year: "numeric" });
    monthLabel.textContent = fmt.format(base);

    const dow = this.shadowRoot.getElementById("dow");
    dow.innerHTML = ["Pn","Wt","Śr","Cz","Pt","Sb","Nd"].map(x => `<div class="dow">${x}</div>`).join("");

    const grid = this.shadowRoot.getElementById("grid");
    grid.innerHTML = "";

    const start = startOfMonth(base);
    const end = endOfMonth(base);

    // PL: poniedziałek jako 1. dzień tygodnia
    const startDay = (start.getDay() + 6) % 7; 
    const totalDays = end.getDate();

    for (let i=0; i<startDay; i++) {
      const ghost = document.createElement("div");
      ghost.className = "cell muted";
      ghost.innerHTML = `<div class="daynum"> </div>`;
      grid.appendChild(ghost);
    }

    const today = isoDate(new Date());

    for (let day=1; day<=totalDays; day++) {
      const d = new Date(base.getFullYear(), base.getMonth(), day);
      const dISO = isoDate(d);
      const evCount = (w.events?.[dISO]?.length) || 0;

      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.date = dISO;

      const dots = evCount > 0 ? `<div class="dots">${"<span class='dot'></span>".repeat(Math.min(evCount, 8))}</div>` : "";
      const isToday = dISO === today;

      cell.innerHTML = `
        <div class="daynum">${day}</div>
        ${isToday ? `<div class="todayBadge">dziś</div>` : ""}
        ${dots}
      `;

      cell.addEventListener("click", () => {
  this.selectedDateISO = dISO;
  this.renderEventsPanel(); // pokaż wydarzenia pod kalendarzem
});


      grid.appendChild(cell);
    }

    this.renderEventsPanel();
  }

  renderEventsPanel() {
    const w = this.widget;
    const box = this.shadowRoot.getElementById("events");
    if (!w || !box) return;

    const chosen = this.selectedDateISO;
    if (!chosen) {
      box.innerHTML = `<div class="muted">Kliknij dzień, aby zobaczyć / dodać wydarzenia ✨</div>`;
      return;
    }

    const list = w.events?.[chosen] || [];
    const title = `<div class="badge">📅 ${chosen}</div>`;

    const items = list.length ? list.map(e => `
      <div class="event">
        <div>
          <strong>${escapeHtml(e.title)}</strong>
          <div class="time">${e.time ? escapeHtml(e.time) : ""}</div>
        </div>
        <button class="del" data-del="${e.id}">Usuń</button>
      </div>
    `).join("") : `<div class="muted">Brak wydarzeń.</div>`;

    box.innerHTML = `
      ${title}
      ${items}
      <button class="btn" id="addEventBtn" style="justify-self:start;">+ Dodaj wydarzenie</button>
    `;

    box.querySelectorAll("[data-del]").forEach(btn => {
      btn.addEventListener("click", () => {
        const eventId = btn.getAttribute("data-del");
        dispatch({ type: "CAL_DELETE_EVENT", widgetId: w.id, dateISO: chosen, eventId });
        this.render();
      });
    });

    box.querySelector("#addEventBtn")?.addEventListener("click", () => this.openDayModal(chosen));
  }

  openDayModal(dateISO) {
    const modal = document.getElementById("globalModal");
    const w = this.widget;
    if (!modal || !w) return;

    this.selectedDateISO = dateISO;
    modal.open({
      title: `Dodaj wydarzenie ✿ (${dateISO})`,
      contentHTML: `
        <form id="eventForm" class="form">
          <div class="field">
            <label>Tytuł</label>
            <input name="title" required placeholder="np. kolokwium, spotkanie, nauka..." />
          </div>
          <div class="field">
            <label>Godzina (opcjonalnie)</label>
            <input name="time" placeholder="np. 16:30" />
          </div>
          <button class="btn" type="submit">Zapisz</button>
        </form>
      `
    });

    const form = modal.shadowRoot.querySelector("#eventForm");
    form?.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const fd = new FormData(form);
      const title = String(fd.get("title") || "").trim();
      const time = String(fd.get("time") || "").trim();

      dispatch({
        type: "CAL_ADD_EVENT",
        widgetId: w.id,
        dateISO,
        event: { id: `e_${crypto.randomUUID()}`, title, time }
      });

      modal.close();
      this.render();
    }, { once: true });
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

customElements.define("calendar-widget", CalendarWidget);

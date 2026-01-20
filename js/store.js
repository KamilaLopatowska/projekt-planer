import { getSession, getUsers, getUserData, setUserData } from "./storage.js";

function todayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const day = String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}

function defaultData() {
  return {
    theme: "strawberry",
    widgets: [
      {
        id: `w_${crypto.randomUUID()}`,
        type: "calendar",
        name: "Mój kalendarz",
        monthOffset: 0,
        events: {
          [todayISO()]: [{ id: `e_${crypto.randomUUID()}`, title: "Zacznij projekt ✿", time: "16:00" }]
        }
      },
      {
        id: `w_${crypto.randomUUID()}`,
        type: "list",
        name: "Zadania",
        items: [
          { id: `i_${crypto.randomUUID()}`, text: "Zrobić layout (cute)", done: false },
          { id: `i_${crypto.randomUUID()}`, text: "Dodać zapis do localStorage", done: true }
        ]
      },
      {
        id: `w_${crypto.randomUUID()}`,
        type: "table",
        name: "Tracker",
        columns: ["Nawyk", "Pn", "Wt", "Śr", "Cz", "Pt", "Sb", "Nd"],
        rows: [["Woda", "✅", "✅", "✅", "❌", "✅", "✅", "✅"]]
      }
    ]
  };
}

let state = { user: null, data: null };
const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit() {
  for (const fn of listeners) fn(state);
}

export function loadFromSession() {
  const session = getSession();
  const { currentUserId } = session || {};
  if (!currentUserId) return false;

  const users = getUsers();
  const user = users.find(u => u.id === currentUserId);
  if (!user) return false;

  const data = getUserData(user.id) || defaultData();
  state = { user, data };
  setUserData(user.id, state.data);
  emit();
  return true;
}

export function setUserAndLoadData(user) {
  const data = getUserData(user.id) || defaultData();
  state = { user, data };
  setUserData(user.id, state.data);
  emit();
}

export function save() {
  if (!state.user) return;
  setUserData(state.user.id, state.data);
}

export function dispatch(action) {
  const s = structuredClone(state);

  switch(action.type) {
    case "SET_THEME":
      s.data.theme = action.themeId;
      break;

    case "ADD_WIDGET":
      s.data.widgets.push(action.widget);
      break;

    case "DELETE_WIDGET":
      s.data.widgets = s.data.widgets.filter(w => w.id !== action.widgetId);
      break;

    case "REORDER_WIDGETS": {
      const { fromId, toId } = action;
      const arr = s.data.widgets;
      const fromIndex = arr.findIndex(w => w.id === fromId);
      const toIndex = arr.findIndex(w => w.id === toId);
      if (fromIndex >= 0 && toIndex >= 0 && fromIndex !== toIndex) {
        const [moved] = arr.splice(fromIndex, 1);
        arr.splice(toIndex, 0, moved);
      }
      break;
    }

    // Calendar
    case "CAL_SET_MONTH_OFFSET": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w) w.monthOffset = action.monthOffset;
      break;
    }

    case "CAL_ADD_EVENT": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w) {
        if (!w.events[action.dateISO]) w.events[action.dateISO] = [];
        w.events[action.dateISO].push(action.event);
      }
      break;
    }

    case "CAL_DELETE_EVENT": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w && w.events[action.dateISO]) {
        w.events[action.dateISO] = w.events[action.dateISO].filter(e => e.id !== action.eventId);
      }
      break;
    }

    // List
    case "LIST_ADD_ITEM": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w) w.items.push(action.item);
      break;
    }

    case "LIST_TOGGLE_ITEM": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w) {
        const it = w.items.find(i => i.id === action.itemId);
        if (it) it.done = !it.done;
      }
      break;
    }

    case "LIST_DELETE_ITEM": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w) w.items = w.items.filter(i => i.id !== action.itemId);
      break;
    }

    // Table

    case "TABLE_ADD_COL": {
  const w = s.data.widgets.find(x => x.id === action.widgetId);
  if (w) {
    const name = `Kolumna ${w.columns.length + 1}`;
    w.columns.push(name);
    w.rows = w.rows.map(row => [...row, ""]);
  }
  break;
}

case "TABLE_SET_COL_NAME": {
  const w = s.data.widgets.find(x => x.id === action.widgetId);
  if (w && w.columns[action.colIndex] !== undefined) {
    w.columns[action.colIndex] = action.name;
  }
  break;
}

    case "TABLE_ADD_ROW": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w) {
        const row = Array.from({ length: w.columns.length }, () => "");
        w.rows.push(row);
      }
      break;
    }

    case "TABLE_SET_CELL": {
      const w = s.data.widgets.find(x => x.id === action.widgetId);
      if (w) {
        if (!w.rows[action.rowIndex]) return;
        w.rows[action.rowIndex][action.colIndex] = action.value;
      }
      break;
    }

    default:
      break;
  }

  state = s;
  save();
  emit();
}

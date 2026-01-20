const USERS_KEY = "planner_users";
const SESSION_KEY = "planner_session";

export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function writeJSON(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

export function getUsers() {
  return readJSON(USERS_KEY, []);
}

export function setUsers(users) {
  writeJSON(USERS_KEY, users);
}

export function getSession() {
  return readJSON(SESSION_KEY, { currentUserId: null });
}

export function setSession(currentUserId) {
  writeJSON(SESSION_KEY, { currentUserId });
}

export function clearSession() {
  writeJSON(SESSION_KEY, { currentUserId: null });
}

export function dataKey(userId) {
  return `planner_data_${userId}`;
}

export function getUserData(userId) {
  return readJSON(dataKey(userId), null);
}

export function setUserData(userId, data) {
  writeJSON(dataKey(userId), data);
}

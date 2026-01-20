import { getUsers, setUsers, setSession, clearSession } from "./storage.js";

function makeId(prefix="u") {
  return `${prefix}_${crypto.randomUUID()}`;
}

export async function register(username, password) {
  const users = getUsers();

  const exists = users.some(u => u.username.toLowerCase() === username.toLowerCase());
  if (exists) throw new Error("Taki użytkownik już istnieje.");

  const user = { id: makeId("u"), username, password };
  users.push(user);

  setUsers(users);
  setSession(user.id);

  return user;
}

export async function login(username, password) {
  const users = getUsers();

  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase());
  if (!user) throw new Error("Nie znaleziono użytkownika.");

  if (password !== user.password) throw new Error("Złe hasło.");

  setSession(user.id);
  return user;
}

export function logout() {
  clearSession();
}

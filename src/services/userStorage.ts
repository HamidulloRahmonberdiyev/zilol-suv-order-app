import type { User } from "../types/domain";

const STORAGE_KEY = "tozasuv.user.v1";

export function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    if (!parsed?.name || !parsed?.phone) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveUser(user: User) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

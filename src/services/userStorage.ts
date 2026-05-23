import type { User } from "../types/domain";

const STORAGE_KEY = "tozasuv.user.v1";

type StoredUser = Partial<User> & {
  name?: string;
  phone?: string;
  homeAddress?: string;
};

function normalizeUser(parsed: StoredUser): User | null {
  if (!parsed?.phone) return null;

  if (parsed.firstName?.trim()) {
    return {
      firstName: parsed.firstName.trim(),
      lastName: (parsed.lastName ?? "").trim(),
      phone: parsed.phone.trim(),
      homeAddress: (parsed.homeAddress ?? "").trim(),
    };
  }

  const legacyName = parsed.name?.trim();
  if (!legacyName) return null;

  const [first, ...rest] = legacyName.split(/\s+/);
  return {
    firstName: first || "",
    lastName: rest.join(" ") || "",
    phone: parsed.phone.trim(),
    homeAddress: (parsed.homeAddress ?? "").trim(),
  };
}

export function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredUser;
    const user = normalizeUser(parsed);
    if (!user?.firstName || !user.phone) return null;
    return user;
  } catch {
    return null;
  }
}

export function saveUser(user: User) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
}

export function clearUser() {
  localStorage.removeItem(STORAGE_KEY);
}

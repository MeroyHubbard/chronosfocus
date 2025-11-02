export interface GenericStringStorage {
  get(key: string): string | null;
  set(key: string, value: string): void;
  remove(key: string): void;
}

export class GenericStringInMemoryStorage implements GenericStringStorage {
  private _storage: Map<string, string> = new Map();

  get(key: string): string | null {
    return this._storage.get(key) ?? null;
  }

  set(key: string, value: string): void {
    this._storage.set(key, value);
  }

  remove(key: string): void {
    this._storage.delete(key);
  }
}

export class GenericStringLocalStorage implements GenericStringStorage {
  get(key: string): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(key);
  }

  set(key: string, value: string): void {
    if (typeof window === "undefined") return;
    localStorage.setItem(key, value);
  }

  remove(key: string): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(key);
  }
}





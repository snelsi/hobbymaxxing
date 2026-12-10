"use client";

import { useSyncExternalStore } from "react";

import {
  empty,
  restore,
  storageKey,
  type Preferences,
} from "./stored-preferences";

const initial = { state: empty, ready: false, storageError: false };
let snapshot = initial;
let raw: string | null = null;
const listeners = new Set<() => void>();

function publish(state: Preferences, storageError = false) {
  snapshot = { state, ready: true, storageError };
  for (const notify of listeners) notify();
}

function read() {
  const value = window.localStorage.getItem(storageKey);
  if (!snapshot.ready || value !== raw) {
    raw = value;
    return restore(value);
  }
  return snapshot.state;
}

function sync() {
  if (snapshot.storageError) return;
  try {
    const state = read();
    if (!snapshot.ready || state !== snapshot.state) publish(state);
  } catch {
    publish(snapshot.state, true);
  }
}

function onStorage(event: StorageEvent) {
  if (snapshot.storageError || (event.key !== storageKey && event.key !== null))
    return;
  try {
    if (event.storageArea === window.localStorage) sync();
  } catch {
    publish(snapshot.state, true);
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  if (listeners.size === 1) {
    window.addEventListener("storage", onStorage);
    sync();
  }
  return () => {
    listeners.delete(notify);
    if (!listeners.size) window.removeEventListener("storage", onStorage);
  };
}

function commit(change: (state: Preferences) => Preferences) {
  sync();
  const next = change(snapshot.state);
  if (next === snapshot.state) return;
  if (snapshot.storageError) {
    publish(next, true);
    return;
  }
  try {
    const value = JSON.stringify(next);
    window.localStorage.setItem(storageKey, value);
    raw = value;
    publish(next);
  } catch {
    publish(next, true);
  }
}

async function update(change: (state: Preferences) => Preferences) {
  // Each tab must read the latest snapshot while it owns the write lock.
  try {
    if (!snapshot.storageError && navigator.locks) {
      await navigator.locks.request(storageKey, () => commit(change));
      return;
    }
  } catch (error) {
    if (!(error instanceof DOMException && error.name === "SecurityError"))
      throw error;
  }
  commit(change);
}

function bookmark(id: string) {
  update((state) => {
    const savedAt = { ...state.savedAt };
    if (id in savedAt) delete savedAt[id];
    else savedAt[id] = Date.now();
    return { ...state, savedAt };
  });
}

export function usePreferences() {
  return {
    ...useSyncExternalStore(
      subscribe,
      () => snapshot,
      () => initial,
    ),
    update,
    bookmark,
  };
}

export function usePreferenceMark(id: string, liked: boolean) {
  const on = useSyncExternalStore(
    subscribe,
    () => {
      if (!snapshot.ready) return undefined;
      const { state } = snapshot;
      return liked ? state.ratings[id]?.value === 1 : id in state.savedAt;
    },
    () => undefined,
  );
  return { on: on ?? false, ready: on !== undefined, bookmark, update };
}

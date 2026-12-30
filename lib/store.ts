import { useSyncExternalStore } from "react";
import {
  DEFAULT_SCALE,
  validateScale,
  type Course,
  type Grade,
  type Semester,
} from "./gpa";

export const newId = () => Math.random().toString(36).slice(2);

export const newCourse = (id = newId()): Course => ({
  id,
  name: "",
  sks: 2,
  grade: "",
});

export const newSemester = (id = newId()): Semester => ({
  id,
  courses: [0, 1, 2].map((i) => newCourse(`${id}-${i}`)),
});

/** State yang tersimpan di localStorage dan sinkron antar tab. */
function createStore<T>(
  key: string,
  initial: T,
  isValid: (value: unknown) => boolean,
) {
  let value = initial;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    loaded = true;
    value = initial;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(key) ?? "null");
      if (isValid(saved)) value = saved as T;
    } catch {
      // Penyimpanan diblokir atau rusak: pakai nilai awal.
    }
  };
  const get = () => {
    if (!loaded) load();
    return value;
  };
  const set = (next: T | ((current: T) => T)) => {
    value = next instanceof Function ? next(get()) : next;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Penyimpanan diblokir atau penuh: data tetap ada selama tab terbuka.
    }
    listeners.forEach((notify) => notify());
  };
  const subscribe = (notify: () => void) => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return;
      load();
      notify();
    };
    listeners.add(notify);
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(notify);
      window.removeEventListener("storage", onStorage);
    };
  };

  return { set, get, getInitial: () => initial, subscribe };
}

// Hook harus di level modul dan bernama `useXxx`. React Compiler salah
// mengoptimalkan hook yang dibuat di dalam createStore.
function useStore<T>(store: {
  get: () => T;
  getInitial: () => T;
  subscribe: (notify: () => void) => () => void;
}) {
  return useSyncExternalStore(store.subscribe, store.get, store.getInitial);
}

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null;

const isCourse = (v: unknown) =>
  isObject(v) &&
  typeof v.id === "string" &&
  typeof v.name === "string" &&
  typeof v.sks === "number" &&
  typeof v.grade === "string";

const isSemester = (v: unknown) =>
  isObject(v) &&
  typeof v.id === "string" &&
  Array.isArray(v.courses) &&
  v.courses.every(isCourse);

const isGrade = (v: unknown) =>
  isObject(v) &&
  typeof v.letter === "string" &&
  typeof v.min === "number" &&
  typeof v.weight === "number";

const semesterStore = createStore<Semester[]>(
  "ipk:semesters",
  [newSemester("semester-1")],
  (v) => Array.isArray(v) && v.every(isSemester),
);

const scaleStore = createStore<Grade[]>(
  "ipk:scale",
  DEFAULT_SCALE,
  (v) =>
    Array.isArray(v) && v.every(isGrade) && validateScale(v as Grade[]) === null,
);

export const setSemesters = semesterStore.set;
export const setScale = scaleStore.set;
export const useSemesters = () => useStore(semesterStore);
export const useScale = () => useStore(scaleStore);

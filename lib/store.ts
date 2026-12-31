import { useSyncExternalStore } from "react";
import {
  DEFAULT_SCALE,
  validateScale,
  type Course,
  type Grade,
  type Semester,
} from "./gpa.ts";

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
    loaded = true;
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
  typeof v.grade === "string" &&
  (v.parts === undefined ||
    (isObject(v.parts) &&
      Object.values(v.parts).every((p) => typeof p === "string")));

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

const isSemesters = (v: unknown): v is Semester[] =>
  Array.isArray(v) && v.every(isSemester);

const isScale = (v: unknown): v is Grade[] =>
  Array.isArray(v) && v.every(isGrade) && validateScale(v as Grade[]) === null;

const semesterStore = createStore<Semester[]>(
  "ipk:semesters",
  [newSemester("semester-1")],
  isSemesters,
);

const scaleStore = createStore<Grade[]>("ipk:scale", DEFAULT_SCALE, isScale);

const targetStore = createStore<string>(
  "ipk:target",
  "",
  (v) => typeof v === "string",
);

export const setSemesters = semesterStore.set;

/** Hapus semester. Mengembalikan fungsi untuk mengurungkannya. */
export function removeSemester(id: string) {
  const index = semesterStore.get().findIndex((s) => s.id === id);
  const removed = semesterStore.get()[index];
  setSemesters((all) => all.filter((s) => s.id !== id));
  // Disisipkan ke data terbaru supaya isian setelah penghapusan tidak hilang.
  return () => setSemesters((all) => all.toSpliced(index, 0, removed));
}

/** Hapus mata kuliah. Mengembalikan fungsi untuk mengurungkannya. */
export function removeCourse(semesterId: string, id: string) {
  const edit = (change: (courses: Course[]) => Course[]) =>
    setSemesters((all) =>
      all.map((s) =>
        s.id === semesterId ? { ...s, courses: change(s.courses) } : s,
      ),
    );
  const courses =
    semesterStore.get().find((s) => s.id === semesterId)?.courses ?? [];
  const index = courses.findIndex((c) => c.id === id);
  edit((all) => all.filter((c) => c.id !== id));
  return () => edit((all) => all.toSpliced(index, 0, courses[index]));
}

export const setScale = scaleStore.set;
export const setTarget = targetStore.set;
export const useSemesters = () => useStore(semesterStore);
export const useScale = () => useStore(scaleStore);
export const useTarget = () => useStore(targetStore);

export type Backup = { semesters: Semester[]; scale: Grade[] };

export const serializeBackup = (backup: Backup) =>
  JSON.stringify({ app: "ipk-undip", version: 1, ...backup }, null, 2);

/** Null bila teks bukan file cadangan yang utuh. */
export function parseBackup(text: string): Backup | null {
  try {
    const data: unknown = JSON.parse(text);
    if (!isObject(data) || data.app !== "ipk-undip" || data.version !== 1)
      return null;
    const { semesters, scale } = data;
    return isSemesters(semesters) && isScale(scale) ? { semesters, scale } : null;
  } catch {
    return null;
  }
}

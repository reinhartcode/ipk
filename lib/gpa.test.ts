import assert from "node:assert/strict";
import { test } from "node:test";
import {
  COMPONENTS,
  cumulativeGpa,
  DEFAULT_SCALE as S,
  formatGpa,
  moveItem,
  planTarget,
  resolveGrade,
  semesterGpa,
  setPart,
  validateScale,
  weighParts,
  type Course,
  type Parts,
  type Semester,
} from "./gpa.ts";
import {
  parseBackup,
  removeCourse,
  removeSemester,
  serializeBackup,
  setSemesters,
} from "./store.ts";

const semester = (id: string, rows: [string, number, string][]): Semester => ({
  id,
  courses: rows.map(([name, sks, grade], i) => ({
    id: `${id}-${i}`,
    name,
    sks,
    grade,
  })),
});

// Pola SKS dan nilai dari contoh KHS SIAP Undip.
const s1 = semester("1", [
  ["a1", 1, "A"], ["a2", 2, "AB"], ["a3", 2, "AB"], ["a4", 2, "A"],
  ["a5", 2, "AB"], ["a6", 2, "B"], ["a7", 2, "A"], ["a8", 2, "A"],
  ["a9", 2, "AB"], ["a10", 2, "AB"], ["a11", 1, "AB"],
]);
const s2 = semester("2", [
  ["b1", 2, "AB"], ["b2", 2, "B"], ["b3", 2, "A"], ["b4", 2, "BC"],
  ["b5", 2, "AB"], ["b6", 2, "B"], ["b7", 1, "A"], ["b8", 2, "A"],
  ["b9", 2, "A"], ["b10", 2, "AB"],
]);
const s3 = semester("3", [["c1", 2, ""], ["c2", 2, ""]]);

test("matches the SIAP transcript", () => {
  const a = semesterGpa(s1.courses, S);
  assert.deepEqual([a.points, a.sks, formatGpa(a.gpa)], [72.5, 20, "3,63"]);
  const b = semesterGpa(s2.courses, S);
  assert.deepEqual([b.points, b.sks, formatGpa(b.gpa)], [66, 19, "3,47"]);
  assert.equal(formatGpa(semesterGpa(s3.courses, S).gpa), "0,00");
  const all = cumulativeGpa([s1, s2, s3], S);
  assert.deepEqual([all.points, all.sks, formatGpa(all.gpa)], [138.5, 39, "3,55"]);
});

test("retaken course counts once with its best grade", () => {
  const retake = [
    semester("1", [["Fisika", 2, "D"], ["", 2, "A"]]),
    semester("2", [[" fisika ", 2, "A"], ["", 2, "A"]]),
    semester("3", [["Fisika", 2, "C"]]),
  ];
  const r = cumulativeGpa(retake, S);
  assert.deepEqual([r.sks, r.gpa], [6, 4]);
});

test("resolves letters and score boundaries", () => {
  const cases: [string, string | undefined][] = [
    ["ab", "AB"], ["100", "A"], ["85", "A"], ["84,99", "AB"], ["80", "AB"],
    ["79.99", "B"], ["75", "B"], ["70", "BC"], ["60", "C"], ["40", "D"],
    ["39,99", "E"], ["0", "E"], ["", undefined], ["101", undefined],
    ["-1", undefined], ["F", undefined],
  ];
  for (const [input, want] of cases)
    assert.equal(resolveGrade(input, S)?.letter, want, input);
});

const parts = (...values: string[]): Parts =>
  Object.fromEntries(values.map((v, i) => [COMPONENTS[i].key, v]));

test("weighs grade components like SIAP", () => {
  assert.equal(COMPONENTS.reduce((n, c) => n + c.weight, 0), 100);
  assert.deepEqual(weighParts(parts("80", "90", "70", "80", "60", "90")), { filled: 100, score: 80 });
  // 71,225 dan 78,875 dibulatkan ke atas.
  assert.equal(weighParts(parts("84", "66", "89", "87", "85", "22,5")).score, 71.23);
  assert.equal(weighParts(parts("84,5", "83", "80.5", "84", "78", "59")).score, 78.88);
  assert.deepEqual(weighParts(parts("0", "0", "0", "0", "0", "0")), { filled: 100, score: 0 });
  assert.deepEqual(weighParts(parts("80", "", "90", "120", "x")), { filled: 35, score: 82.86 });
  assert.deepEqual(weighParts(), { filled: 0, score: null });
});

test("complete components set the grade, incomplete ones keep a direct grade", () => {
  const start: Course = { id: "a", name: "A", sks: 2, grade: "B" };
  const five = { ...start, parts: parts("84", "66", "89", "87", "85") };
  assert.equal(setPart(start, "quiz", "87").grade, "B");
  const full = setPart(five, "final", "22,5");
  assert.equal(full.grade, "71,23");
  assert.equal(setPart(full, "final", "").grade, "");
  assert.equal(setPart({ ...full, grade: "A" }, "final", "").grade, "A");
});

test("moves an item and stops at the edges", () => {
  const items = ["a", "b", "c"];
  assert.deepEqual(moveItem(items, 1, -1), ["b", "a", "c"]);
  assert.deepEqual(moveItem(items, 1, 1), ["a", "c", "b"]);
  assert.deepEqual(moveItem(items, 0, -1), items);
  assert.deepEqual(moveItem(items, 2, 1), items);
});

test("validates a custom scale", () => {
  assert.equal(validateScale(S), null);
  assert.ok(validateScale([]));
  assert.ok(validateScale(S.slice(0, -1)));
  assert.ok(validateScale([...S, S[0]]));
  assert.ok(validateScale(S.map((g) => ({ ...g, weight: 2 }))));
  assert.ok(validateScale(S.map((g) => ({ ...g, min: NaN }))));
});

test("plans the average needed for a target GPA", () => {
  const next = semester("3", [["c1", 20, ""], ["c2", 1, ""], ["", 2, ""]]);
  const need = (target: number) => planTarget([s1, s2, next], S, target)!;
  assert.equal(need(3.6).sks, 21);
  assert.equal(formatGpa(need(3.6).needed!), "3,69");
  assert.equal(formatGpa(need(3.7).needed!), "3,98");
  assert.equal(need(1).needed, 0);
  // Maksimum 3,7083 tampil sebagai 3,71, jadi 3,71 masih tercapai.
  assert.equal(formatGpa(need(3.7).max), "3,71");
  assert.equal(need(3.71).needed, 4);
  assert.equal(need(3.72).needed, null);
  assert.equal(planTarget([s1, s2], S, 3.6), null);
});

test("a retake in progress replaces the old grade in the plan", () => {
  const plan = planTarget(
    [
      semester("1", [["Fisika", 2, "D"], ["Kimia", 2, "A"]]),
      semester("2", [["fisika", 2, ""]]),
    ],
    S,
    3.5,
  );
  assert.deepEqual(plan, { sks: 2, needed: 3, max: 4 });
});

test("backup round-trips and rejects damaged files", () => {
  const backup = { semesters: [s1, s3], scale: S };
  const text = serializeBackup(backup);
  assert.deepEqual(parseBackup(text), backup);
  const withParts = (value: unknown) =>
    ({ ...backup, semesters: [{ id: "x", courses: [{ ...s1.courses[0], parts: value }] }] }) as typeof backup;
  const detailed = withParts({ quiz: "80" });
  assert.deepEqual(parseBackup(serializeBackup(detailed)), detailed);
  assert.equal(parseBackup(serializeBackup(withParts({ quiz: 80 }))), null);
  for (const bad of [
    "", "null", "[]", "{}", text.slice(0, -5),
    text.replace("ipk-undip", "lain"),
    text.replace('"sks": 1', '"sks": "1"'),
    serializeBackup({ ...backup, scale: [] }),
  ])
    assert.equal(parseBackup(bad), null);
});

test("undo restores the deleted item and keeps later edits", () => {
  let now: Semester[] = [];
  const read = () => {
    setSemesters((all) => (now = all));
    return now;
  };
  setSemesters([s1, s2, s3]);

  const undoCourse = removeCourse("2", "2-1");
  assert.equal(read()[1].courses.length, 9);
  setSemesters((all) => all.map((s) => (s.id === "3" ? { ...s, courses: [] } : s)));
  undoCourse();
  assert.deepEqual(read(), [s1, s2, { ...s3, courses: [] }]);

  const undoSemester = removeSemester("1");
  assert.deepEqual(read().map((s) => s.id), ["2", "3"]);
  undoSemester();
  assert.deepEqual(read().map((s) => s.id), ["1", "2", "3"]);
});

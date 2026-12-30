import assert from "node:assert/strict";
import { test } from "node:test";
import {
  cumulativeGpa,
  DEFAULT_SCALE as S,
  formatGpa,
  moveItem,
  resolveGrade,
  semesterGpa,
  validateScale,
  type Semester,
} from "./gpa.ts";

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

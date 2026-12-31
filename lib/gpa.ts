export type Grade = { letter: string; min: number; weight: number };
/** Komponen nilai di SIAP beserta bobotnya dalam persen. */
export const COMPONENTS = [
  { key: "participation", label: "Aktivitas partisipatif", weight: 25 },
  { key: "project", label: "Hasil proyek", weight: 25 },
  { key: "assignment", label: "Tugas", weight: 10 },
  { key: "quiz", label: "Quiz", weight: 10 },
  { key: "midterm", label: "UTS", weight: 15 },
  { key: "final", label: "UAS", weight: 15 },
] as const;
export type Parts = Partial<Record<(typeof COMPONENTS)[number]["key"], string>>;

export type Course = {
  id: string;
  name: string;
  sks: number;
  grade: string;
  /** Isian rincian nilai apa adanya. Tidak ada di data lama. */
  parts?: Parts;
};
export type Semester = { id: string; courses: Course[] };

/** Indeks nilai Undip. `min` adalah batas bawah nilai angka (inklusif). */
export const DEFAULT_SCALE: Grade[] = [
  { letter: "A", min: 85, weight: 4 },
  { letter: "AB", min: 80, weight: 3.5 },
  { letter: "B", min: 75, weight: 3 },
  { letter: "BC", min: 70, weight: 2.5 },
  { letter: "C", min: 60, weight: 2 },
  { letter: "D", min: 40, weight: 1 },
  { letter: "E", min: 0, weight: 0 },
];

/** Menerima koma maupun titik desimal. Mengembalikan NaN bila bukan angka. */
export function parseNumber(text: string): number {
  const t = text.trim().replace(",", ".");
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

/** Kosong dianggap valid karena rincian boleh diisi sebagian. */
export const isValidPart = (text = "") =>
  !text.trim() || parseNumber(text) <= 100;

/** Rata-rata berbobot dari rincian yang terisi. `filled` 100 berarti nilai akhir. */
export function weighParts(parts: Parts = {}) {
  let filled = 0;
  let sum = 0;
  for (const { key, weight } of COMPONENTS) {
    const score = parseNumber(parts[key] ?? "");
    if (!(score <= 100)) continue;
    filled += weight;
    sum += score * weight;
  }
  // Dua desimal, setengah ke atas seperti SIAP: 71,225 menjadi 71,23.
  const score = filled ? Math.round((sum / filled) * 100 + 1e-9) / 100 : null;
  return { filled, score };
}

/** Nilai akhir dari rincian yang lengkap, atau null. */
export function finalScore(parts?: Parts): string | null {
  const { filled, score } = weighParts(parts);
  return filled === 100 && score !== null
    ? String(score).replace(".", ",")
    : null;
}

/** Ubah satu rincian. Nilai yang diisi langsung tidak hilang selama rincian belum lengkap. */
export function setPart(
  course: Course,
  key: keyof Parts,
  value: string,
): Course {
  const parts = { ...course.parts, [key]: value };
  const before = finalScore(course.parts);
  // Nilai hasil rincian lama tidak berlaku lagi bila rinciannya jadi tidak lengkap.
  const kept = before !== null && course.grade === before ? "" : course.grade;
  return { ...course, parts, grade: finalScore(parts) ?? kept };
}

/** Apakah isian nilai berupa angka, bukan nilai huruf. */
export const isScore = (input: string) => /^[\d.,]/.test(input);

/** Tukar posisi dua item bersebelahan; di ujung daftar tidak berubah. */
export function moveItem<T>(items: T[], index: number, step: -1 | 1): T[] {
  const target = index + step;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

/** Menerima nilai huruf ("ab") atau angka ("82,5"); null bila tidak dikenali. */
export function resolveGrade(input: string, scale: Grade[]): Grade | null {
  const text = input.trim().toUpperCase();
  const byLetter = scale.find((g) => g.letter === text);
  if (byLetter) return byLetter;
  const score = parseNumber(text);
  if (Number.isNaN(score) || score > 100) return null;
  return (
    [...scale].sort((a, b) => b.min - a.min).find((g) => score >= g.min) ?? null
  );
}

export type Summary = { sks: number; points: number; gpa: number };

function summarize(items: { sks: number; weight: number }[]): Summary {
  const sks = items.reduce((n, i) => n + i.sks, 0);
  const points = items.reduce((n, i) => n + i.sks * i.weight, 0);
  return { sks, points, gpa: sks ? points / sks : 0 };
}

/** Mata kuliah tanpa nilai yang valid tidak ikut dihitung, seperti di KHS. */
function graded(courses: Course[], scale: Grade[]) {
  return courses.flatMap((c) => {
    const grade = resolveGrade(c.grade, scale);
    return grade && c.sks > 0
      ? [{ name: c.name, sks: c.sks, weight: grade.weight }]
      : [];
  });
}

export const semesterGpa = (courses: Course[], scale: Grade[]) =>
  summarize(graded(courses, scale));

const nameKey = (name: string) =>
  name.trim().toLowerCase().replace(/\s+/g, " ");

/** Mata kuliah yang diulang (nama sama) hanya dihitung sekali, nilai terbaik. */
function bestCourses(semesters: Semester[], scale: Grade[]) {
  const best = new Map<string, { sks: number; weight: number }>();
  graded(semesters.flatMap((s) => s.courses), scale).forEach((c, i) => {
    const key = nameKey(c.name) || `#${i}`;
    const previous = best.get(key);
    if (!previous || c.weight > previous.weight) best.set(key, c);
  });
  return best;
}

export const cumulativeGpa = (semesters: Semester[], scale: Grade[]) =>
  summarize([...bestCourses(semesters, scale).values()]);

export type TargetPlan = {
  /** SKS mata kuliah bernama yang belum dinilai. */
  sks: number;
  /** Rata-rata bobot minimal di SKS itu; null bila target tidak tercapai. */
  needed: number | null;
  /** IPK tertinggi yang masih mungkin. */
  max: number;
};

/** Null bila tidak ada mata kuliah yang menunggu nilai. */
export function planTarget(
  semesters: Semester[],
  scale: Grade[],
  target: number,
): TargetPlan | null {
  const best = bestCourses(semesters, scale);
  const pending = new Map<string, number>();
  for (const c of semesters.flatMap((s) => s.courses)) {
    const key = nameKey(c.name);
    if (key && c.sks > 0 && !resolveGrade(c.grade, scale))
      pending.set(key, c.sks);
  }
  if (!pending.size) return null;
  // Mata kuliah yang sedang diulang: nilai lamanya dianggap akan tergantikan.
  for (const key of pending.keys()) best.delete(key);

  const { sks: doneSks, points } = summarize([...best.values()]);
  const sks = [...pending.values()].reduce((n, v) => n + v, 0);
  const top = Math.max(...scale.map((g) => g.weight));
  const max = (points + top * sks) / (doneSks + sks);
  const needed = (target * (doneSks + sks) - points) / sks;
  // Dibandingkan setelah dibulatkan, karena IPK dibaca dengan dua desimal.
  const reachable = Math.round((max + Number.EPSILON) * 100) / 100 >= target;
  return {
    sks,
    max,
    needed: reachable ? Math.min(Math.max(needed, 0), top) : null,
  };
}

/** Pembulatan setengah ke atas, 3,625 menjadi 3,63 seperti di SIAP. */
export const formatGpa = (n: number) =>
  (Math.round((n + Number.EPSILON) * 100) / 100).toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export const formatNumber = (n: number) =>
  n.toLocaleString("id-ID", { maximumFractionDigits: 2 });

/** Mengembalikan pesan kesalahan, atau null bila indeks nilai valid. */
export function validateScale(scale: Grade[]): string | null {
  if (!scale.length) return "Tambahkan minimal satu nilai huruf.";
  if (scale.some((g) => !/^[A-Z][A-Z+-]*$/.test(g.letter)))
    return "Nilai huruf hanya boleh berisi huruf, + atau -.";
  if (new Set(scale.map((g) => g.letter)).size !== scale.length)
    return "Ada nilai huruf yang sama. Setiap nilai huruf harus berbeda.";
  if (scale.some((g) => !(g.min >= 0 && g.min <= 100)))
    return "Batas bawah harus berupa angka 0 sampai 100.";
  if (scale.some((g) => !(g.weight >= 0 && g.weight <= 4)))
    return "Bobot harus berupa angka 0 sampai 4.";
  const sorted = [...scale].sort((a, b) => b.min - a.min);
  if (sorted.some((g, i) => i > 0 && g.min === sorted[i - 1].min))
    return "Ada batas bawah yang sama. Setiap nilai harus punya batas berbeda.";
  if (sorted.some((g, i) => i > 0 && g.weight >= sorted[i - 1].weight))
    return "Bobot harus menurun mengikuti batas bawahnya.";
  if (sorted.at(-1)!.min !== 0)
    return "Nilai terendah harus punya batas bawah 0.";
  return null;
}

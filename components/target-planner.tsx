"use client";

import { Input } from "@/components/ui/input";
import {
  formatGpa,
  formatNumber,
  parseNumber,
  planTarget,
  type Grade,
  type Semester,
} from "@/lib/gpa";
import { setTarget, useTarget } from "@/lib/store";

function describe(text: string, semesters: Semester[], scale: Grade[]) {
  const target = parseNumber(text);
  const top = Math.max(...scale.map((g) => g.weight));
  if (text && !(target <= top))
    return `Isi target dari 0 sampai ${formatNumber(top)}.`;

  const plan = planTarget(semesters, scale, text ? target : 0);
  if (!plan)
    return "Belum ada mata kuliah yang menunggu nilai. Tambahkan nama dan SKS mata kuliah berikutnya, lalu kosongkan nilainya.";
  const pending = `${formatNumber(plan.sks)} SKS yang belum dinilai`;
  if (!text) return `Isi target untuk menghitung nilai minimal di ${pending}.`;
  if (plan.needed === null)
    return `Target ini tidak bisa dicapai dengan ${pending}. IPK tertinggi yang mungkin adalah ${formatGpa(plan.max)}.`;
  if (plan.needed === 0)
    return `Target ini pasti tercapai, berapa pun nilai di ${pending}.`;
  return (
    <>
      Anda perlu rata-rata minimal{" "}
      <strong className="text-lg font-semibold text-foreground tabular-nums">
        {formatGpa(plan.needed)}
      </strong>{" "}
      di {pending}. IPK tertinggi yang mungkin adalah {formatGpa(plan.max)}.
    </>
  );
}

export function TargetPlanner({
  semesters,
  scale,
}: {
  semesters: Semester[];
  scale: Grade[];
}) {
  const target = useTarget();
  return (
    <section aria-labelledby="target-title" className="border-t pt-6">
      <h2 id="target-title" className="text-xl font-semibold">
        <label htmlFor="target">Target IPK</label>
      </h2>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Input
          id="target"
          className="w-24"
          inputMode="decimal"
          placeholder="3,60"
          value={target}
          maxLength={5}
          aria-describedby="target-result"
          onChange={(e) => setTarget(e.target.value.replace(/[^\d.,]/g, ""))}
        />
        <p
          id="target-result"
          role="status"
          className="max-w-prose min-w-0 flex-1 basis-60 text-muted-foreground"
        >
          {describe(target, semesters, scale)}
        </p>
      </div>
    </section>
  );
}

"use client";

import { Plus } from "lucide-react";
import { SemesterTable } from "@/components/semester-table";
import { Button } from "@/components/ui/button";
import {
  cumulativeGpa,
  formatGpa,
  formatNumber,
  semesterGpa,
  type Semester,
} from "@/lib/gpa";
import { newSemester, setSemesters, useScale, useSemesters } from "@/lib/store";

export function Calculator() {
  const semesters = useSemesters();
  const scale = useScale();
  const total = cumulativeGpa(semesters, scale);

  const update = (next: Semester) =>
    setSemesters((all) => all.map((s) => (s.id === next.id ? next : s)));
  const remove = (id: string) =>
    setSemesters((all) => all.filter((s) => s.id !== id));

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_17rem] lg:gap-10">
      <aside
        aria-label="Hasil perhitungan"
        className="sticky top-0 z-10 -mx-4 bg-panel px-4 py-3 text-panel-foreground sm:mx-0 sm:rounded-lg sm:px-6 lg:order-last lg:top-6 lg:py-6"
      >
        <div className="flex items-center justify-between gap-4 lg:block">
          <h2 className="text-sm lg:text-base">
            IP Kumulatif
            <span className="block opacity-80 lg:hidden">
              {formatNumber(total.points)} / {formatNumber(total.sks)} SKS
            </span>
          </h2>
          <output className="block text-4xl font-semibold tracking-tight tabular-nums lg:mt-1 lg:text-7xl">
            {formatGpa(total.gpa)}
          </output>
        </div>
        <div className="hidden lg:block">
          <p className="mt-3 text-sm tabular-nums opacity-80">
            {formatNumber(total.points)} / {formatNumber(total.sks)} SKS
          </p>
          <dl className="mt-6 space-y-2 border-t border-current/25 pt-4 text-sm">
            {semesters.map((s, i) => (
              <div key={s.id} className="flex justify-between">
                <dt>Semester {i + 1}</dt>
                <dd className="font-medium tabular-nums">
                  {formatGpa(semesterGpa(s.courses, scale).gpa)}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>

      <div className="min-w-0 space-y-10">
        {semesters.map((s, i) => (
          <SemesterTable
            key={s.id}
            number={i + 1}
            semester={s}
            scale={scale}
            onChange={update}
            onRemove={() => remove(s.id)}
          />
        ))}
        <Button
          size="lg"
          onClick={() => setSemesters((all) => [...all, newSemester()])}
        >
          <Plus /> Tambah semester
        </Button>
        <p className="max-w-prose text-sm text-muted-foreground">
          Mata kuliah tanpa nilai belum dihitung. Jika Anda mengulang mata
          kuliah, tulis nama yang sama dan IPK memakai nilai terbaiknya. Data
          hanya tersimpan di browser ini.
        </p>
      </div>
    </div>
  );
}

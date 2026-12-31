"use client";

import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { useState, type MouseEvent } from "react";
import { ConfirmDelete, toastUndo } from "@/components/confirm-delete";
import { DownloadButton } from "@/components/download-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  COMPONENTS,
  finalScore,
  formatGpa,
  formatNumber,
  isScore,
  isValidPart,
  moveItem,
  resolveGrade,
  semesterGpa,
  setPart,
  weighParts,
  type Course,
  type Grade,
  type Semester,
} from "@/lib/gpa";
import type { NumberedSemester } from "@/lib/pdf";
import { newCourse, removeCourse, removeSemester } from "@/lib/store";

type Props = {
  number: number;
  semester: Semester;
  scale: Grade[];
  /** Baris yang sudah diisi; kosong bila belum ada yang bisa diunduh. */
  filled?: NumberedSemester;
  onChange: (semester: Semester) => void;
};

export function SemesterTable({
  number,
  semester,
  scale,
  filled,
  onChange,
}: Props) {
  const { courses } = semester;
  const result = semesterGpa(courses, scale);
  const title = `Semester ${number}`;
  const setCourses = (next: Course[]) => onChange({ ...semester, courses: next });

  return (
    <section aria-label={title}>
      <div className="mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground tabular-nums">
            Jumlah SKS {formatNumber(courses.reduce((n, c) => n + c.sks, 0))}
          </p>
        </div>
        <ConfirmDelete
          trigger={
            <Button variant="ghost" size="sm" aria-label={`Hapus ${title}`}>
              <Trash2 /> Hapus
            </Button>
          }
          title={`Hapus ${title}?`}
          description={`${courses.length} mata kuliah di semester ini ikut terhapus.`}
          action="Hapus semester"
          onConfirm={() =>
            toastUndo(`${title} dihapus.`, removeSemester(semester.id))
          }
        />
      </div>

      <Table>
        <TableHeader className="max-md:sr-only">
          <TableRow className="bg-panel hover:bg-panel [&_th]:text-panel-foreground">
            <TableHead className="w-8">No</TableHead>
            <TableHead>Mata kuliah</TableHead>
            <TableHead className="w-18">SKS</TableHead>
            <TableHead className="w-22">Nilai angka</TableHead>
            <TableHead className="w-24">Nilai huruf</TableHead>
            <TableHead className="w-16 text-right max-lg:hidden">Bobot</TableHead>
            <TableHead className="w-24 text-right max-lg:hidden">SKS × Bobot</TableHead>
            <TableHead className="w-36">
              <span className="sr-only">Rincian, urutan, dan hapus</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {courses.map((course, i) => (
            <CourseRow
              key={course.id}
              number={i + 1}
              course={course}
              scale={scale}
              isLast={i === courses.length - 1}
              onMove={(step) => setCourses(moveItem(courses, i, step))}
              onChange={(next) =>
                setCourses(courses.map((c) => (c.id === next.id ? next : c)))
              }
              onRemove={() =>
                toastUndo(
                  `${course.name.trim() || `Mata kuliah ${i + 1}`} dihapus.`,
                  removeCourse(semester.id, course.id),
                )
              }
            />
          ))}
        </TableBody>
        <TableFooter className="tabular-nums">
          <TableRow>
            <TableCell colSpan={8} className="whitespace-normal">
              <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <span>
                  IP Semester{" "}
                  <span className="font-normal text-muted-foreground">
                    {formatNumber(result.points)} / {formatNumber(result.sks)} SKS
                    yang sudah dinilai
                  </span>
                </span>
                <span className="text-lg font-semibold">
                  {formatGpa(result.gpa)}
                </span>
              </div>
            </TableCell>
          </TableRow>
        </TableFooter>
      </Table>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button
          variant="outline"
          onClick={() => setCourses([...courses, newCourse()])}
        >
          <Plus /> Tambah mata kuliah
        </Button>
        <DownloadButton
          variant="ghost"
          semesters={filled ? [filled] : []}
          scale={scale}
        >
          Unduh {title}
        </DownloadButton>
      </div>
    </section>
  );
}

/** Judul kolom disembunyikan di layar kecil; input sudah punya aria-label. */
const MobileLabel = ({ children }: { children: string }) => (
  <span aria-hidden className="mb-1 block text-xs text-muted-foreground md:hidden">
    {children}
  </span>
);

function CourseRow({
  number,
  course,
  scale,
  isLast,
  onMove,
  onChange,
  onRemove,
}: {
  number: number;
  course: Course;
  scale: Grade[];
  isLast: boolean;
  onMove: (step: -1 | 1) => void;
  onChange: (course: Course) => void;
  onRemove: () => void;
}) {
  const grade = resolveGrade(course.grade, scale);
  // `grade` menyimpan apa yang diisi pengguna: nilai angka atau nilai huruf.
  const hasScore = isScore(course.grade);
  const invalid = course.grade !== "" && !grade;
  const label = course.name.trim() || `mata kuliah ${number}`;
  // Baris kosong tidak perlu dikonfirmasi karena tidak ada isian yang hilang.
  const isBlank =
    !course.name.trim() &&
    !course.grade &&
    !Object.values(course.parts ?? {}).some(Boolean);
  const errorId = `${course.id}-error`;
  const [open, setOpen] = useState(false);
  const detailId = `${course.id}-detail`;

  const move = (step: -1 | 1) => (e: MouseEvent<HTMLElement>) => {
    const button = e.currentTarget;
    onMove(step);
    // Fokus lepas saat barisnya dipindah; kembalikan agar bisa ditekan lagi.
    requestAnimationFrame(() => button.focus());
  };

  return (
    <>
      <TableRow className="max-md:grid max-md:grid-cols-[1fr_1fr_1.3fr] max-md:py-2">
        <TableCell className="text-muted-foreground tabular-nums max-md:-order-1 max-md:self-center max-md:py-0">
          {number}
        </TableCell>
        <TableCell className="whitespace-normal max-md:col-span-full">
          <Input
            value={course.name}
            placeholder="Nama mata kuliah"
            aria-label={`Nama mata kuliah ${number}`}
            onChange={(e) => onChange({ ...course, name: e.target.value })}
          />
          {invalid && (
            <p id={errorId} className="mt-1 text-sm text-destructive">
              {hasScore
                ? "Isi nilai angka dari 0 sampai 100."
                : `Nilai ${course.grade} tidak ada di indeks nilai. Pilih ulang.`}
            </p>
          )}
        </TableCell>
        <TableCell>
          <MobileLabel>SKS</MobileLabel>
          <Input
            inputMode="numeric"
            value={course.sks || ""}
            placeholder="SKS"
            aria-label={`SKS ${label}`}
            onChange={(e) =>
              onChange({
                ...course,
                sks: Number(e.target.value.replace(/\D/g, "").slice(0, 2)),
              })
            }
          />
        </TableCell>
        <TableCell>
          <MobileLabel>Nilai angka</MobileLabel>
          <Input
            inputMode="decimal"
            value={hasScore ? course.grade : ""}
            placeholder="0–100"
            aria-label={`Nilai angka ${label}`}
            aria-invalid={invalid && hasScore}
            aria-describedby={invalid ? errorId : undefined}
            onChange={(e) =>
              onChange({
                ...course,
                grade: e.target.value.replace(/[^\d.,]/g, ""),
              })
            }
          />
        </TableCell>
        <TableCell>
          <MobileLabel>Nilai huruf</MobileLabel>
          <NativeSelect
            className="w-full"
            value={grade?.letter ?? ""}
            aria-label={`Nilai huruf ${label}`}
            aria-invalid={invalid && !hasScore}
            aria-describedby={invalid ? errorId : undefined}
            onChange={(e) => onChange({ ...course, grade: e.target.value })}
          >
            <NativeSelectOption value="">Pilih</NativeSelectOption>
            {scale.map((g) => (
              <NativeSelectOption key={g.letter} value={g.letter}>
                {g.letter}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </TableCell>
        <TableCell className="text-right tabular-nums max-lg:hidden">
          {grade && formatNumber(grade.weight)}
        </TableCell>
        <TableCell className="text-right tabular-nums max-lg:hidden">
          {grade && formatNumber(grade.weight * course.sks)}
        </TableCell>
        <TableCell className="text-right max-md:-order-1 max-md:col-span-2 max-md:py-0">
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Rincian nilai ${label}`}
            title="Rincian nilai"
            aria-expanded={open}
            aria-controls={open ? detailId : undefined}
            onClick={() => setOpen(!open)}
          >
            <ChevronDown className={open ? "rotate-180" : undefined} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Naikkan ${label}`}
            disabled={number === 1}
            onClick={move(-1)}
          >
            <ArrowUp />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Turunkan ${label}`}
            disabled={isLast}
            onClick={move(1)}
          >
            <ArrowDown />
          </Button>
          {isBlank ? (
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Hapus ${label}`}
              onClick={onRemove}
            >
              <Trash2 />
            </Button>
          ) : (
            <ConfirmDelete
              trigger={
                <Button variant="ghost" size="icon" aria-label={`Hapus ${label}`}>
                  <Trash2 />
                </Button>
              }
              title={`Hapus ${label}?`}
              description="SKS dan nilainya ikut terhapus dari perhitungan IPK."
              action="Hapus mata kuliah"
              onConfirm={onRemove}
            />
          )}
        </TableCell>
      </TableRow>
      {open && (
        <TableRow id={detailId} className="max-md:block">
          <TableCell colSpan={8} className="whitespace-normal max-md:block">
            <PartsEditor course={course} label={label} onChange={onChange} />
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

function describeParts(course: Course) {
  const values = COMPONENTS.map(({ key }) => course.parts?.[key]);
  if (!values.every(isValidPart)) return "Isi rincian dari 0 sampai 100.";
  const { filled, score } = weighParts(course.parts);
  if (score === null)
    return "Isi semua rincian agar nilai akhirnya dihitung otomatis.";
  if (filled < 100)
    return `Rata-rata sementara ${formatNumber(score)} dari rincian ${filled}%. Nilai akhir dihitung setelah semua terisi.`;
  return course.grade === finalScore(course.parts)
    ? `Nilai akhir ${formatNumber(score)}.`
    : `Hasil rincian ${formatNumber(score)}, tetapi yang dipakai nilai yang Anda isi langsung.`;
}

function PartsEditor({
  course,
  label,
  onChange,
}: {
  course: Course;
  label: string;
  onChange: (course: Course) => void;
}) {
  const statusId = `${course.id}-parts`;
  return (
    <fieldset className="pb-2">
      <legend className="sr-only">Rincian nilai {label}</legend>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {COMPONENTS.map(({ key, label: name, weight }) => (
          <label key={key} className="grid content-end gap-1 text-sm">
            <span>
              {name} <span className="text-muted-foreground">{weight}%</span>
            </span>
            <Input
              inputMode="decimal"
              value={course.parts?.[key] ?? ""}
              placeholder="0–100"
              maxLength={6}
              aria-invalid={!isValidPart(course.parts?.[key])}
              aria-describedby={statusId}
              onChange={(e) =>
                onChange(
                  setPart(course, key, e.target.value.replace(/[^\d.,]/g, "")),
                )
              }
            />
          </label>
        ))}
      </div>
      <p id={statusId} role="status" className="mt-3 text-sm text-muted-foreground">
        {describeParts(course)}
      </p>
    </fieldset>
  );
}

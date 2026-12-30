"use client";

import { Plus, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
  formatGpa,
  formatNumber,
  resolveGrade,
  semesterGpa,
  type Course,
  type Grade,
  type Semester,
} from "@/lib/gpa";
import { newCourse } from "@/lib/store";

type Props = {
  number: number;
  semester: Semester;
  scale: Grade[];
  onChange: (semester: Semester) => void;
  onRemove: () => void;
};

export function SemesterTable({
  number,
  semester,
  scale,
  onChange,
  onRemove,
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
        <AlertDialog>
          <AlertDialogTrigger
            render={
              <Button variant="ghost" size="sm" aria-label={`Hapus ${title}`} />
            }
          >
            <Trash2 /> Hapus
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus {title}?</AlertDialogTitle>
              <AlertDialogDescription>
                {courses.length} mata kuliah di semester ini ikut terhapus dan
                tidak bisa dikembalikan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={onRemove}>
                Hapus semester
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <Table>
        <TableHeader className="max-sm:sr-only">
          <TableRow className="bg-panel hover:bg-panel [&_th]:text-panel-foreground">
            <TableHead className="w-8">No</TableHead>
            <TableHead>Mata kuliah</TableHead>
            <TableHead className="w-18">SKS</TableHead>
            <TableHead className="w-22">Nilai angka</TableHead>
            <TableHead className="w-24">Nilai huruf</TableHead>
            <TableHead className="w-16 text-right">Bobot</TableHead>
            <TableHead className="w-24 text-right">SKS × Bobot</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">Hapus</span>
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
              onChange={(next) =>
                setCourses(courses.map((c) => (c.id === next.id ? next : c)))
              }
              onRemove={() =>
                setCourses(courses.filter((c) => c.id !== course.id))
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

      <Button
        variant="outline"
        className="mt-3"
        onClick={() => setCourses([...courses, newCourse()])}
      >
        <Plus /> Tambah mata kuliah
      </Button>
    </section>
  );
}

/** Judul kolom disembunyikan di layar kecil; input sudah punya aria-label. */
const MobileLabel = ({ children }: { children: string }) => (
  <span aria-hidden className="mb-1 block text-xs text-muted-foreground sm:hidden">
    {children}
  </span>
);

function CourseRow({
  number,
  course,
  scale,
  onChange,
  onRemove,
}: {
  number: number;
  course: Course;
  scale: Grade[];
  onChange: (course: Course) => void;
  onRemove: () => void;
}) {
  const grade = resolveGrade(course.grade, scale);
  // `grade` menyimpan apa yang diisi pengguna: nilai angka atau nilai huruf.
  const isScore = /^[\d.,]/.test(course.grade);
  const invalid = course.grade !== "" && !grade;
  const label = course.name.trim() || `mata kuliah ${number}`;
  const errorId = `${course.id}-error`;

  return (
    <TableRow className="max-sm:grid max-sm:grid-cols-[1fr_1fr_1.3fr_auto] max-sm:py-2">
      <TableCell className="text-muted-foreground tabular-nums max-sm:hidden">
        {number}
      </TableCell>
      <TableCell className="whitespace-normal max-sm:col-span-full">
        <Input
          value={course.name}
          placeholder="Nama mata kuliah"
          aria-label={`Nama mata kuliah ${number}`}
          onChange={(e) => onChange({ ...course, name: e.target.value })}
        />
        {invalid && (
          <p id={errorId} className="mt-1 text-sm text-destructive">
            {isScore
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
          value={isScore ? course.grade : ""}
          placeholder="0–100"
          aria-label={`Nilai angka ${label}`}
          aria-invalid={invalid && isScore}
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
          aria-invalid={invalid && !isScore}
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
      <TableCell className="text-right tabular-nums max-sm:hidden">
        {grade && formatNumber(grade.weight)}
      </TableCell>
      <TableCell className="text-right tabular-nums max-sm:hidden">
        {grade && formatNumber(grade.weight * course.sks)}
      </TableCell>
      <TableCell className="max-sm:self-end">
        <Button
          variant="ghost"
          size="icon"
          aria-label={`Hapus ${label}`}
          onClick={onRemove}
        >
          <Trash2 />
        </Button>
      </TableCell>
    </TableRow>
  );
}

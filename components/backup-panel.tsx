"use client";

import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  parseBackup,
  serializeBackup,
  setScale,
  setSemesters,
  useScale,
  useSemesters,
  type Backup,
} from "@/lib/store";

const countCourses = ({ semesters }: Pick<Backup, "semesters">) =>
  `${semesters.length} semester dan ${semesters.reduce((n, s) => n + s.courses.length, 0)} mata kuliah`;

function saveFile(backup: Backup) {
  const url = URL.createObjectURL(
    new Blob([serializeBackup(backup)], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  // Format sv-SE menghasilkan YYYY-MM-DD menurut waktu lokal.
  link.download = `cadangan-ipk-${new Date().toLocaleDateString("sv-SE")}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BackupPanel() {
  const semesters = useSemesters();
  const scale = useScale();
  const fileInput = useRef<HTMLInputElement>(null);
  const [backup, setBackup] = useState<Backup | null>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();

  const read = async (file: File) => {
    const parsed = parseBackup(await file.text().catch(() => ""));
    setBackup(parsed);
    setOpen(parsed !== null);
    setMessage(
      parsed
        ? undefined
        : {
            ok: false,
            text: "File ini bukan cadangan IPK Undip atau isinya rusak. Data Anda tidak berubah.",
          },
    );
  };

  const restore = () => {
    if (!backup) return;
    // Tombol Urungkan yang masih tampil merujuk ke data lama.
    toast.dismiss();
    setSemesters(backup.semesters);
    setScale(backup.scale);
    setOpen(false);
    setMessage({ ok: true, text: `${countCourses(backup)} sudah dipulihkan.` });
  };

  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => saveFile({ semesters, scale })}>
          <Download /> Simpan cadangan
        </Button>
        <Button variant="outline" onClick={() => fileInput.current?.click()}>
          <Upload /> Pulihkan dari file
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          aria-label="File cadangan"
          onChange={(e) => {
            const file = e.target.files?.[0];
            // Dikosongkan supaya file yang sama bisa dipilih lagi.
            e.target.value = "";
            if (file) void read(file);
          }}
        />
      </div>
      <p
        role="status"
        className={`mt-3 min-h-6 text-sm ${message?.ok === false ? "text-destructive" : ""}`}
      >
        {message?.text}
      </p>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Ganti data di browser ini?</AlertDialogTitle>
            <AlertDialogDescription>
              File berisi {backup && countCourses(backup)}. Data sekarang (
              {countCourses({ semesters })}) dan indeks nilainya akan diganti
              dan tidak bisa dikembalikan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={restore}>
              Ganti data
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

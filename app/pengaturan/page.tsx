import type { Metadata } from "next";
import { BackupPanel } from "@/components/backup-panel";
import { ScaleForm } from "@/components/scale-form";

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">Pengaturan</h1>
      <section aria-labelledby="indeks" className="mt-6">
        <h2 id="indeks" className="text-xl font-semibold">
          Indeks nilai
        </h2>
        <p className="mt-2 mb-6 text-muted-foreground">
          Ubah batas nilai dan bobot jika kebijakan Undip berubah. Perubahan
          berlaku untuk semua semester di browser ini.
        </p>
        <ScaleForm />
      </section>
      <section aria-labelledby="cadangan" className="mt-10 border-t pt-6">
        <h2 id="cadangan" className="text-xl font-semibold">
          Cadangan data
        </h2>
        <p className="mt-2 mb-6 text-muted-foreground">
          Simpan semua nilai dan indeks nilai ke sebuah file, lalu pulihkan di
          browser atau perangkat lain.
        </p>
        <BackupPanel />
      </section>
    </div>
  );
}

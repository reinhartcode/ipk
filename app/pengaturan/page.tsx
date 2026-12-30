import type { Metadata } from "next";
import { ScaleForm } from "@/components/scale-form";

export const metadata: Metadata = { title: "Pengaturan indeks nilai" };

export default function SettingsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold tracking-tight">
        Pengaturan indeks nilai
      </h1>
      <p className="mt-2 mb-6 text-muted-foreground">
        Ubah batas nilai dan bobot jika kebijakan Undip berubah. Perubahan
        berlaku untuk semua semester di browser ini.
      </p>
      <ScaleForm />
    </div>
  );
}

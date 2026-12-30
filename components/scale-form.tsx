"use client";

import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DEFAULT_SCALE,
  formatNumber,
  parseNumber,
  validateScale,
  type Grade,
} from "@/lib/gpa";
import { newId, setScale, useScale } from "@/lib/store";

type Draft = { id: string; letter: string; min: string; weight: string };

const toDraft = (scale: Grade[]): Draft[] =>
  scale.map((g) => ({
    id: g.letter,
    letter: g.letter,
    min: formatNumber(g.min),
    weight: formatNumber(g.weight),
  }));

/** Rentang yang dihasilkan sebuah batas bawah, misalnya "80 – 84,99". */
function rangeOf(row: Draft, rows: Draft[]) {
  const min = parseNumber(row.min);
  if (Number.isNaN(min)) return "";
  const above = rows.map((r) => parseNumber(r.min)).filter((n) => n > min);
  if (!above.length) return `≥ ${formatNumber(min)}`;
  const next = Math.min(...above);
  return min === 0
    ? `< ${formatNumber(next)}`
    : `${formatNumber(min)} – ${formatNumber(next - 0.01)}`;
}

export function ScaleForm() {
  const saved = useScale();
  const [draft, setDraft] = useState<Draft[] | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string }>();
  const rows = draft ?? toDraft(saved);

  const edit = (next: Draft[]) => {
    setDraft(next);
    setMessage(undefined);
  };
  const setField = (id: string, field: Partial<Draft>) =>
    edit(rows.map((r) => (r.id === id ? { ...r, ...field } : r)));

  const store = (scale: Grade[], text: string) => {
    const error = validateScale(scale);
    if (error) return setMessage({ ok: false, text: error });
    setScale([...scale].sort((a, b) => b.min - a.min));
    setDraft(null);
    setMessage({ ok: true, text });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        store(
          rows.map((r) => ({
            letter: r.letter.trim(),
            min: parseNumber(r.min),
            weight: parseNumber(r.weight),
          })),
          "Indeks nilai tersimpan. IPK sudah dihitung ulang.",
        );
      }}
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nilai huruf</TableHead>
            <TableHead>Batas bawah</TableHead>
            <TableHead>Bobot</TableHead>
            <TableHead className="max-sm:hidden">Rentang nilai angka</TableHead>
            <TableHead className="w-10">
              <span className="sr-only">Hapus</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, i) => {
            const label = row.letter || `baris ${i + 1}`;
            return (
              <TableRow key={row.id}>
                <TableCell>
                  <Input
                    className="w-20"
                    value={row.letter}
                    maxLength={3}
                    aria-label={`Nilai huruf baris ${i + 1}`}
                    onChange={(e) =>
                      setField(row.id, { letter: e.target.value.toUpperCase() })
                    }
                  />
                </TableCell>
                <TableCell>
                  <Input
                    className="w-20"
                    inputMode="decimal"
                    value={row.min}
                    aria-label={`Batas bawah ${label}`}
                    onChange={(e) => setField(row.id, { min: e.target.value })}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    className="w-20"
                    inputMode="decimal"
                    value={row.weight}
                    aria-label={`Bobot ${label}`}
                    onChange={(e) => setField(row.id, { weight: e.target.value })}
                  />
                </TableCell>
                <TableCell className="tabular-nums text-muted-foreground max-sm:hidden">
                  {rangeOf(row, rows)}
                </TableCell>
                <TableCell>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Hapus ${label}`}
                    onClick={() => edit(rows.filter((r) => r.id !== row.id))}
                  >
                    <Trash2 />
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <Button
        type="button"
        variant="outline"
        className="mt-3"
        onClick={() =>
          edit([...rows, { id: newId(), letter: "", min: "", weight: "" }])
        }
      >
        <Plus /> Tambah nilai huruf
      </Button>

      <p
        role="status"
        className={`mt-6 min-h-6 text-sm ${message?.ok === false ? "text-destructive" : ""}`}
      >
        {message?.text}
      </p>
      <div className="mt-2 flex flex-wrap gap-3">
        <Button type="submit">Simpan indeks nilai</Button>
        <Button
          type="button"
          variant="ghost"
          onClick={() =>
            store(DEFAULT_SCALE, "Indeks nilai kembali ke bawaan Undip.")
          }
        >
          Kembalikan ke bawaan
        </Button>
      </div>
    </form>
  );
}

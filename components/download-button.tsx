"use client";

import { Download } from "lucide-react";
import { useState, type ComponentProps } from "react";
import { Button } from "@/components/ui/button";
import type { Grade } from "@/lib/gpa";
import { downloadPdf, type NumberedSemester } from "@/lib/pdf";

type Props = Omit<ComponentProps<typeof Button>, "onClick" | "disabled"> & {
  semesters: NumberedSemester[];
  scale: Grade[];
  withTotal?: boolean;
};

export function DownloadButton({
  semesters,
  scale,
  withTotal = false,
  children,
  ...props
}: Props) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  const download = () => {
    setState("busy");
    downloadPdf(semesters, scale, withTotal).then(
      () => setState("idle"),
      (error) => {
        console.error(error);
        setState("failed");
      },
    );
  };

  return (
    <>
      <Button
        {...props}
        disabled={!semesters.length || state === "busy"}
        onClick={download}
      >
        <Download /> {children}
      </Button>
      {state === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          PDF gagal dibuat. Periksa koneksi internet, lalu coba lagi.
        </p>
      )}
    </>
  );
}

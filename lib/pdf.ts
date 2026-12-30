import {
  cumulativeGpa,
  formatGpa,
  formatNumber,
  isScore,
  resolveGrade,
  semesterGpa,
  type Grade,
  type Semester,
} from "./gpa";

/** Semester beserta nomor urutnya di kalkulator. */
export type NumberedSemester = Semester & { number: number };

/** Buang baris yang belum diisi, lalu semester yang jadi kosong karenanya. */
export const filledSemesters = (semesters: Semester[]): NumberedSemester[] =>
  semesters
    .map((s, i) => ({
      ...s,
      number: i + 1,
      courses: s.courses.filter((c) => c.name.trim() || c.grade),
    }))
    .filter((s) => s.courses.length > 0);

/** Unduh PDF. IP kumulatif hanya dicantumkan bila `withTotal`. */
export async function downloadPdf(
  semesters: NumberedSemester[],
  scale: Grade[],
  withTotal: boolean,
) {
  // Dimuat saat dibutuhkan saja supaya halaman tetap ringan.
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const doc = new jsPDF();
  const left = 14;
  const right = doc.internal.pageSize.getWidth() - left;
  const bottom = doc.internal.pageSize.getHeight() - 20;

  const title = withTotal
    ? "Rekap Nilai Semua Semester"
    : `Rekap Nilai Semester ${semesters[0].number}`;
  doc.setProperties({ title });
  doc.setFont("helvetica", "bold").setFontSize(16).text(title, left, 18);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(90);
  doc.text(
    `Diunduh ${new Date().toLocaleDateString("id-ID", { dateStyle: "long" })} dari Kalkulator IPK Undip. Bukan dokumen resmi Undip.`,
    left,
    24,
  );
  doc.setTextColor(0);

  let y = 34;
  for (const { number, courses } of semesters) {
    const result = semesterGpa(courses, scale);
    // Judul semester jangan tertinggal sendirian di dasar halaman.
    if (y > bottom - 30) {
      doc.addPage();
      y = 20;
    }
    if (withTotal) {
      doc.setFont("helvetica", "bold").setFontSize(12);
      doc.text(`Semester ${number}`, left, y);
      y += 3;
    }
    autoTable(doc, {
      startY: y,
      margin: { left, right: left, bottom: 20 },
      theme: "grid",
      rowPageBreak: "avoid",
      showFoot: "lastPage",
      styles: { fontSize: 9 },
      headStyles: { fillColor: [38, 75, 165] },
      footStyles: { fillColor: [235, 239, 248], textColor: 20 },
      columnStyles: {
        0: { cellWidth: 10 },
        2: { cellWidth: 14 },
        3: { cellWidth: 24 },
        4: { cellWidth: 24 },
        5: { cellWidth: 18 },
        6: { cellWidth: 26 },
      },
      head: [
        ["No", "Mata kuliah", "SKS", "Nilai angka", "Nilai huruf", "Bobot", "SKS × Bobot"],
      ],
      body: courses.map((c, i) => {
        const grade = resolveGrade(c.grade, scale);
        return [
          i + 1,
          c.name.trim() || "-",
          c.sks,
          grade && isScore(c.grade) ? c.grade.replace(".", ",") : "-",
          grade?.letter ?? "-",
          grade ? formatNumber(grade.weight) : "-",
          grade ? formatNumber(grade.weight * c.sks) : "-",
        ];
      }),
      foot: [
        [
          "",
          "Total",
          formatNumber(courses.reduce((n, c) => n + c.sks, 0)),
          "",
          "",
          "",
          formatNumber(result.points),
        ],
        [
          {
            content: `IP Semester: ${formatGpa(result.gpa)}  (${formatNumber(result.points)} / ${formatNumber(result.sks)} SKS yang sudah dinilai)`,
            colSpan: 7,
          },
        ],
      ],
      didDrawPage: (data) => {
        y = data.cursor?.y ?? y;
      },
    });
    y += 12;
  }

  if (withTotal) {
    if (y > bottom) {
      doc.addPage();
      y = 20;
    }
    const total = cumulativeGpa(semesters, scale);
    doc.setFont("helvetica", "bold").setFontSize(13);
    doc.text(`IP Kumulatif: ${formatGpa(total.gpa)}`, left, y);
    doc.setFont("helvetica", "normal").setFontSize(9);
    doc.text(
      `${formatNumber(total.points)} / ${formatNumber(total.sks)} SKS`,
      right,
      y,
      { align: "right" },
    );
  }

  doc.save(
    withTotal ? "nilai-semua-semester.pdf" : `nilai-semester-${semesters[0].number}.pdf`,
  );
}

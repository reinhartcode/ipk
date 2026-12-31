# IPK Undip

A GPA calculator for Universitas Diponegoro students. It computes the semester GPA (IPS) and cumulative GPA (IPK) the same way the SIAP transcript does.

- Enter a numeric score or pick a letter grade for each course.
- Or fill in the SIAP components (participation 25%, project 25%, assignment 10%, quiz 10%, midterm 15%, final 15%) and let the final score be computed.
- Courses without a grade are left out of the calculation.
- A retaken course (same name) counts once, with its best grade.
- Reorder courses, undo a deletion, and download one semester or all of them as a PDF.
- Set a target GPA to see the average needed in courses that have no grade yet.
- Back up all data to a file and restore it on another device.
- The grading scale can be edited at `/pengaturan` if the policy changes.
- Light and dark mode. Data is stored only in the browser (`localStorage`).

## Default grading scale

| Score      | Letter | Weight |
| ---------- | ------ | ------ |
| ≥ 85       | A      | 4.00   |
| 80 – 84.99 | AB     | 3.50   |
| 75 – 79.99 | B      | 3.00   |
| 70 – 74.99 | BC     | 2.50   |
| 60 – 69.99 | C      | 2.00   |
| 40 – 59.99 | D      | 1.00   |
| < 40       | E      | 0.00   |

## Development

```bash
npm install
npm run dev
npm test
```

Built with Next.js, shadcn/ui, Tailwind CSS and next-themes.

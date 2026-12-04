# Vetri Tuition Centre: Prototype Demo

A clickable prototype of the **12th Standard (TN State Board) Tuition Centre** platform from the plan PDF:
- **Admin web**: full console with sidebar navigation
- **Admin mobile**: the same console adapted for phones (bottom tabs, drawer, slide-up sheets)
- **Student mobile app**: installable PWA for practice, MCQ tests and results
- **Guided demo**: a 25-step walkthrough of the Demo Success Workflow, with a spotlight, autoplay and "do it for me" actions

## Run

```bash
cd tuition-centre
npm install
npm run dev        # http://localhost:5173
npm run build      # static build in dist/ (works on Vercel as-is)
```

Routes (hash based): `#demo` · `#admin` · `#admin-mobile` · `#student` (no hash = launcher).

## Guided demo flow (Demo Success Workflow)
1. **Admin sets up**: sign in, see the dashboard, add student *Kavya R*, add an Important + Repeated question, publish an MCQ test
2. **Student practises**: sign in, then subject → chapter → category (Important) → marks filter (5), then mark the question as practised
3. **Student takes the MCQ test**: answers fill in automatically, then instant auto-evaluation and review
4. **Admin records offline marks**: marks entry for *Revision Test 1 – Physics*, publish, analytics
5. **Student views results**: marks, rank, class average and progress

Each step can be done by clicking the highlighted element yourself, or by pressing the main button. Arrow keys and autoplay also work.

## Feature coverage
| Plan item | Where |
|---|---|
| Dashboard & student management | Admin → Dashboard, Students (add/edit/remove, detail sheet) |
| Subjects, chapters, academic years | Admin → Subjects & Years (incl. public exam pattern per subject) |
| Question bank + Important/Repeated tags | Admin → Question Bank (filters, inline ★ toggle, repeated years) |
| Previous papers (PDF archive) | Admin → Previous Papers (upload, year-wise); Student → subject → Past papers |
| MCQ test management | Admin → MCQ Tests (tests + MCQ bank, publish toggle) |
| Offline exam + marks entry | Admin → Offline Exams (scheduled → marks entry → published, absent, validation) |
| Results & analytics | Admin → Results (stats, distribution, trend, rank list, weak chapters) |
| Attendance, fees, announcements | Admin → Attendance, Fees, Announcements |
| Exam calendar | Admin → Exam Calendar (offline exams added automatically) |
| Student dashboard & My Subjects | Student → Home (exam countdown, progress, enrolled subjects only) |
| Chapter-wise browsing, Important/Repeated, marks filter | Student → Practice |
| MCQ practice tests | Student → MCQ Tests (+ 1-mark chapter quick practice) |
| My Results & practice progress | Student → Results (Exams / MCQ / Progress) |
| Announcements | Student → Home → bell |

Scope rules followed: students see **questions only** (no answers, uploads or descriptive evaluation); MCQs are auto-evaluated; there is no parent/teacher login, notes or AI.

## Tech
React 19 + TypeScript + Vite + Tailwind CSS v4 (container queries make the admin console switch between web and mobile layouts based on its own width, which is why it renders correctly inside the phone mockup), lucide icons.

**Prototype data** is seeded sample data kept in `localStorage` (`src/lib/seed.ts`, `src/lib/store.ts`). The store's `actions` map 1:1 to the future Supabase tables and calls, so moving to the planned production stack (Supabase Postgres + Auth + Storage, hosted on Vercel) means replacing the store layer, not the UI.

## Before production: first validation step
The question patterns (70-mark: 15×1, 6 of 9 ×2, 6 of 9 ×3, 5×5; Maths 90-mark: 20×1, 7 of 10 ×2, 7 of 10 ×3, 7×5) are configurable and **must be checked against the actual 2024–2026 TN +2 papers**. All names, questions, "repeated" years and marks are sample data.

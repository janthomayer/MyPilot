# MyPilot Study

Status: Study dashboards and private textbook reader implemented.

## Navigation
Study is a primary application section alongside Home, Logbook, Aircraft and More.

## Learning pathways
- ULL(A): separate curriculum based on verified Czech LAA syllabus.
- PPL(A): Air Law, Aircraft General Knowledge, Flight Performance and Planning, Human Performance, Meteorology, Navigation, Operational Procedures, Principles of Flight, Communications.
- Future: Night Rating, IR/BIR, CPL(A), ICAO English.

## Textbook sections
- Učebnice ULL and Učebnice PPL(A) are separate Study areas, each with a chapter/material overview and its own private document list.
- New document categories use the prefixes `Učebnice ULL / ` and `Učebnice PPL(A) / ` in the existing study vault. Existing Q&A prefixes and progress remain unchanged; textbook records are excluded from Q&A totals.
- The sections start empty. PPL(A) subjects open directly into a single continuous native reader, with optional headings within the text; source files are kept separately in a collapsed source-material area. The actual lesson content will be added from the user's supplied materials.

The PPL(A) area contains nine separate subject textbooks: Letecký zákon a postupy ATC (ALW), Lidská výkonnost (HPL), Meteorologie (MET), Komunikace (COM), Základy letu (POF), Provozní postupy (OPR), Provedení a plánování letu (PFP), Obecné znalosti letadla (AGK), Letecká navigace (NAV). Each uses the category prefix `Učebnice PPL(A) / <subject> / `. Any existing unmatched PPL textbook documents remain accessible under Nezařazené podklady.

The PPL native reader loads one private study document per subject containing a `files` item with `type: "textbook_content"` and either `text` (continuous text), or `sections` (objects with `title`, optional `text`, and/or `paragraphs` strings). Headings are within the same reading view, not separate chapters. Such content records are hidden from the attachment vault; source attachments remain accessible. No content records are created until actual material is supplied.

### Illustrated single-chapter reader
The private textbook record may specify `format: "illustrated-v1"`. Use `sections[].items` for text, examples, formulas, original PNG/JPEG/WebP illustrations and optional interactive models. Plain paragraphs remain available for the fallback reader. The optional question index uses the source document’s numbering. Keep study text, question keys and image data in the owner's private record only. `#study-ppl-pof` opens the Principles of Flight reader and uses the existing cloud-ready event after sign-in.

## Features
Document library, theory notes, interactive trainers (including VOR/ILS), question bank, practice exams, flashcards, personal notes, progress, references and favorites.

## Material model
Stable ID, title, source, author, publication date, revision, language, licence tags, subject tags, file reference, access rights, verification status. Allow multiple subject and licence tags without duplicating files. Preserve originals separately from derived notes. Track provenance of generated questions and explanations. Flag obsolete regulatory material.

## Privacy and copyright
Repository is public. Do not commit private, copyrighted or restricted learning files without verified publication rights. Store personal uploads and progress in private authenticated storage; design and configure this before accepting real materials. Public repository contains code and non-sensitive specifications only.

## Acceptance criteria
Browse and search by licence and subject; open authorized materials; add private notes; track progress; link interactive trainers; verify access controls, backups and curriculum accuracy before release.

## Change log

### 2026-12-28 · Study loading

- Render the menu and subject buttons synchronously. An authenticated summary RPC supplies Q&A counts and charts independently. Loading errors have a local retry action.
- Apply the study_lazy_reads migration before publishing the web client. Both read functions run under the caller’s RLS permissions. Neither changes stored documents. The summary skips the Učebnice ULL and Učebnice PPL(A) namespaces before inspecting any attachments.
- The private catalogue requests IDs, categories and revisions only. The existing final category segment “Učebnice” indicates a published textbook in the list. The reader chooses the latest matching content record and retrieves text and picture keys first. The reader requests illustrations near the viewport and question scans on demand, in batches of at most 16 keys for the same revision.
- The selected Q&A area and its charts share one set of documents. In-memory reads expire after two minutes and are invalidated after edits and authentication changes. Private attachments remain behind the source panel. The local archive stays in IndexedDB.
- Run the regression tests with `node --test tests/study.test.mjs`.

### 2026-12-28 · General flying, weather fronts

- The separate study/meteo/ dashboard is available from Všeobecné létání. It has no authentication or database dependency and loads the interactive player only on subject selection.
- Four cards group six deterministic scenarios. Both cold-front types and the two occlusion types share their own category and retain the playback position when switched.
- The section, surface chart, runway view, graphs and measurements use one clock at a stationary fictional airfield. Sample data illustrate midlatitude Northern Hemisphere patterns. Winds are from true north in degrees, heights AGL, QNH in hPa. The horizontal span varies by scenario. Vertical scale is exaggerated.
- Weather and hazard locations are educational approximations. The cockpit is an illustration of a parked aircraft. The occlusion follows the classical catch-up model. Source links and limitations are included on the page. No content or stored progress of the private textbooks is modified.
- Run the regression suite with `node --test tests/*.mjs`.

### 2026-12-29 · General flying, navigation

- The separate study/navigation/ dashboard opens from Všeobecné létání. Each topic loads on demand. No user files, textbook edits, exam items or database writes are involved.
- The eight-point compass and fictional ATZ illustrate position, bearing and straight-line crossings, without simulating an actual aerodrome procedure.
- The wind triangle and compass conversion use true wind FROM, knots and clockwise angles in degrees. WCA is heading minus track. East variation and deviation are positive and subtracted toward compass heading. Deviation is a single illustrative value.
- The two-sided E6-B trainer covers log scales, a magnified airspeed window, dry ISA low-speed approximations, and a wind grid with a rotating upwind mark. The 15 demonstrations share target states with the guided mode and use the same model as free practice. Training only.
- Run the regression suite with `node --test tests/*.mjs`.

### 2026-12-31 · PPL Exam Center resets

- The bottom of Přehled offers a confirmed reset for all PPL tests or a single subject. The subject picker starts empty. Both actions preserve favorites, the question bank, Q&A and textbooks.
- A subject reset removes that subject's questions from finished and unfinished mixed tests, reindexes answers and answer order, and recalculates scores. The original start, elapsed time and exam deadline remain. Old imported results use the original sequence of answer blocks.
- The existing per-user exam records store reset times and replace removed payloads with small deletion markers. Old attempts are filtered by start time on every merge, even if an offline copy was edited later. Local guest resets never transfer to a signed-in account. No database migration or delete permission is needed.
- Run the regression suite with `node --test tests/*.mjs`.

### 2027-01-02 · PPL Exam Center figures

- Restored local diagrams for Air Law 89 (ALW-019), 91 (ALW-011) and 92 (ALW-012) in tests and results. The SVGs show the signs from the study examples without publishing the source documents. Corrected the split word in the first option of question 89. Question IDs and answer indices are unchanged.
- `node --test tests/ppl-images.test.mjs` checks the sign mapping and local figure references across the question bank.

### 2027-01-02 · Air Law question bank

- Matched the supplied ÚCL PPL(A) Letecký zákon a postupy ATC v1.0 (29 December 2020), including 97 prompts, 388 options and the marked key. Restored questions 11, 12, 16, 31–36, 38–39, 42, 48–50, 62 and 84–85. The PPL bank now contains 884 questions.
- Restored the full wording of 14 and the source option for 19. Its study explanation distinguishes the simplified answer from the initial call in SERA.6005. The PDF splits 30 across pages 6–7. The number and answers are on page 7.
- The ÚCL button starts a separate study session in PDF order. Air Law labels follow the printed numbers in shuffled tests, reviews and mistakes. Existing IDs, grades, session membership and answer slots remain unchanged.
- Source index at https://www.caa.gov.cz/zkusebni-otazky-pro-zkousky-teoretickych-znalosti-ppl-lapl/ . This covers the supplied published set only. No private file or student record is included.

### 2027-01-02 · Private Air Law practice

- The published ÚCL bank ends at 97. With an assigned supplement, the Air Law screen offers the original sequence, supplemental practice from 98, or both in order. Other modes draw from the combined pool. Saved tests keep their original IDs and answer order.
- Apply the private_ppl_materials migration before deploying. Only the authenticated owner can read a row. The menu fetches just question_count for law-supplement. Its payload holds questions in source order with sourceNumber, question, options, correctIndex, explanation, optional context and either sign (base64 PNG) or map (AL-001). Keep personal material out of this repository.
- The separate alw-001 payload holds a WebP page under webp (base64). The exam loads it on demand, reuses it across questions and releases its object URL on account changes. Exam resets only affect progress.

### 2027-01-02 · PPL Communication

- The signed-in bank merges the private com-ucl-2020 questions into Komunikace by the printed number in Spojení v1.0, 29 December 2020. Page 16 ends with 79. The ordered mode uses 1–87 and keeps the original order of options. Mixed quizzes use COM labels. No previous session gains extra questions.
- Restored 49, 60–62, 69, 80–83 and 86–87 for the assigned account. The public subset retains its IDs and numbering. The Study menu reads counts only. No private source file or personal identifier is included here.
- Question 38 follows the printed key on page 8. Its explanation distinguishes the test answer from L 10/II 5.2.1.5.8. Reviews indicate when the updated key differs from the original grade. Finished test scores remain unchanged.

### 2027-01-02 · Principles of Flight and Operational Procedures

- Ordered practice follows Letové zásady v1.2 (8 January 2021, 1–100) and Provozní postupy v1.0 (10 December 2020, 1–60). The private pof-ucl-2021 and opr-ucl-2020 rows supply questions 8 and 30 respectively. Mixed exams label these subjects PFA and OPR.
- The printed keys apply to PFA 4 and 22 and OPR 16. Reviews use the updated key while finished results keep their original scores. Existing IDs and answer order are unchanged.

### 2027-01-02 · Provedení a plánování letu

- PFP uses all 101 local questions in ÚCL v1.2 (30 December 2021) order. Ordered mode keeps the printed pages and options. Mixed exams use PFP labels. No additional account data is needed.
- Repaired the split between the prompt and choices in 8 and corrected grading for 33, 41, 73, 94 and 97. Existing question and subject IDs remain stable. Completed scores stay as recorded.
- The textbook and exam share the ÚCL subject name. The old textbook category still resolves to TEXTBOOK_PPL:PFP.

### PPL calculation practice

- Výpočtové otázky filters the current bank by subject and printed number in progress.js. PFP 26–31, 79–80, 90–92 and 97–98 reuse the original IDs, explanations and images. The main question count and nine-subject mock plan stay unchanged.
- Attempts use a separate calculations kind in the existing progress store. Results, mistakes, favorites and subject resets stay independent. A full reset clears attempts in both groups and preserves favorites.

### 2027-01-02 · Obecné znalosti o letadle

- AGK keeps all 128 questions in ÚCL v1.0 (30 December 2020) order, including eight illustrated questions. Question 84 spans pages 17 and 18.
- The answer key and explanations changed for 32, 34, 67, 73, 88, 108 and 128. Questions 109 and 119 retain their internal IDs ending in p23-1 and p25-1 so saved attempts and favorites keep working.

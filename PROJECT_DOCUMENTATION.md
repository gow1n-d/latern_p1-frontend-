# PaperForge — AI Research Paper Generator: Technical Project Documentation

**Repository:** [github.com/gow1n-d/latern_p1-frontend-](https://github.com/gow1n-d/latern_p1-frontend-)  
**Live Deployment:** [latern-p1-frontend.vercel.app](https://latern-p1-frontend.vercel.app/)  
**Documentation Scope:** Evidence-based audit of the tracked repository (`src/`, `api/`, root configuration) and the locally present, gitignored decoupled Supabase backend (`/backend`).  
**Document Purpose:** Academic evaluation, AI/software engineering review, technical interviews, and portfolio reference.

> **Verification Policy:** Every module, technology, schema table, API endpoint, and architectural decision in this document is verified directly against the repository source code and git history (through commit `fde0cd6`). Features that are partial, legacy, unused, configured without active credentials, or excluded from version control are explicitly labelled as such. No productivity percentages, benchmark accuracy claims, or user counts have been fabricated.

---

## Executive Evaluation Index

This document explicitly answers all five core engineering evaluation questions:

| # | Evaluation Question | Primary Section |
|---|---|---|
| 1 | Project Overview: What is the project about, and what problem does it address? | [Section 5 — Project Overview](#5-evaluation-question-1-project-overview) |
| 2 | AI Tools & Technologies: What AI tools, technologies, or platforms have been utilised? | [Section 6 — AI Tools & Technologies](#6-evaluation-question-2-ai-tools--technologies) |
| 3 | Software Development: What software, applications, or solutions have you developed? | [Section 7 — Software Development](#7-evaluation-question-3-software-development) |
| 4 | Innovation & Impact: What is the unique aspect of your project, and what difference does it create? | [Section 8 — Innovation & Impact](#8-evaluation-question-4-innovation--impact) |
| 5 | Individual Contribution: What initiative did you take, what did you independently explore, and what was your key contribution? | [Section 9 — Individual Contribution](#9-evaluation-question-5-individual-contribution) |

---

## 1. Project Abstract

**PaperForge** (also referred to in workspace metadata as *Research Navigator*) is a full-stack, AI-assisted academic writing, research synthesis, validation, diagramming, and document-publishing platform built with **React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui**, a **unified Vercel Edge API (`api/paperforge.js`)**, and an **optional Supabase PostgreSQL backend**.

The platform consolidates fragmented stages of academic manuscript preparation—literature discovery via live Crossref indexing, structured section drafting, humanization, rule-based journal format validation, originality and AI-detection scanning, Mermaid technical diagram generation, `.docx` asset import, live single-/double-column preview, and multi-format export (**PDF, Word `.docx`, LaTeX `.tex`, and Plain Text `.txt`**)—into one cohesive browser workspace backed by server-side AI orchestration.

Key engineering characteristics include:
- A **unified 13-action Edge API** (`api/paperforge.js`) that keeps provider API keys (`NVIDIA_API_KEY`, `ZEROGPT_API_KEY`) strictly off the client bundle.
- A **dual-mode persistence architecture** supporting Supabase PostgreSQL with Row-Level Security (RLS) when configured, and seamless `localStorage` fallback when unconfigured or offline.
- A **model-resilient AI layer** combining SSE streaming, model fallback chains, and parallel request racing with `AbortController` cancellation for Mermaid diagram generation.
- **54 publication section templates** across journals, conferences, medical venues, and citation standards, plus **6 structured report templates** (lab, project, technical, internship, seminar, business).

---

## 2. Problem Statement

Producing a submission-ready academic paper or technical report typically forces students and researchers to juggle **six to eight disconnected tools**:

1. **Literature search and citation management** (searching scholarly databases, formatting DOIs and numbered references manually).
2. **Drafting and domain-register control** (maintaining consistent scholarly tone, IEEE/ACM headings, or humanities prose across sections).
3. **Stylistic polishing and AI-writing hygiene** (avoiding repetitive transitions, uniform sentence lengths, and formulaic phrasing).
4. **Structural compliance checking** (ensuring required sections, abstract word counts, keyword counts, and page estimates match target venues such as IEEE, ACM, Springer, Nature, NeurIPS, CVPR, or APA 7).
5. **Technical diagram authoring** (creating flowcharts, architecture diagrams, sequence/state diagrams, and hardware block/circuit schematics and keeping them readable across preview and export).
6. **Document conversion and typesetting** (migrating text and figures from rough `.docx` drafts or notes into two-column PDFs, formatted `.docx` files, or `.tex` manuscripts).

Each tool switch introduces manual copy-pasting, broken formatting, orphaned figure references, inconsistent citations, and accidental exposure of API credentials in student/prototype web apps. PaperForge addresses this fragmentation by unifying authoring, AI orchestration, live scholarly lookup, validation, diagramming, and publishing inside a single browser-accessible engineering system.

---

## 3. Project Objectives

1. Provide a **single integrated workspace** covering paper authoring, standalone literature reviews, and structured technical/academic reports.
2. Orchestrate **multiple AI models and external services** (NVIDIA Integrate LLM endpoints, ZeroGPT detection, Crossref scholarly metadata) through a **server-side unified Edge API** with zero secret leakage into client bundles.
3. Enforce **publication-aware formatting** with venue-specific section templates, deterministic rule validation, live single-/double-column preview, and multi-format export (`PDF`, `DOCX`, `LaTeX`, `TXT`).
4. Support **visual technical communication** by generating, sanitizing, self-healing, previewing, and rasterizing Mermaid diagrams into PNGs for PDF/Word exports.
5. Maintain **operational resilience** through local-first storage fallback, safe browser storage wrappers, React error boundaries, rate-limited auth flows, and graceful degradation when external APIs or cloud databases are unconfigured.

---

## 4. Existing System and Proposed System

| Dimension | Traditional Manual Workflow | PaperForge (Proposed System) |
|---|---|---|
| **Drafting & Editing** | Separate word processor or LaTeX editor; manual outline creation per venue | Guided section editor with 54 format-specific templates (`src/hooks/usePapers.ts`) and SSE AI section streaming |
| **Literature Lookup** | Browser switching to Google Scholar / Crossref; manual copy-paste into bibliography | Integrated scholarly search calling live Crossref REST API (`api.crossref.org/works`) with 1-click reference insertion and DOI/Scholar links |
| **AI Assistance** | Unstructured copy-paste into external chat tools without manuscript context | Context-aware single-section assist, raw-data enhancement, and multi-section Agentic Co-Author (`agentic-assist`) with 4 selectable personas |
| **Originality & Tone Review** | External detector sites with manual editing | Combined server-side scan (`check-plagiarism`) pairing ZeroGPT (when credited), NVIDIA NLP evaluation, and deterministic local TTR / sentence-variance / cliché metrics |
| **Humanization** | Manual rephrasing to break repetitive cadence | Two-layer pipeline: anti-detection prompt engine (`src/lib/stealth/prompts.ts`) + deterministic post-processing (`src/lib/stealth/postprocess.ts`) |
| **Diagram Creation** | Manual drawing tools, exported separately and re-inserted | AI-generated Mermaid code (`generate-diagram`) with syntax sanitization, 3-tier self-healing rendering (`MermaidBlock.tsx`), and PNG conversion for export |
| **Format Checking** | Manual checklist verification before submission | Deterministic rule engine (`validate-format`) scoring 9 venue profiles on missing sections, word ranges, keywords, references, and page limits |
| **Asset Import** | Manual figure extraction from existing `.docx` drafts | Client-side `.docx` and multi-image parsing (`mammoth`) with AI-assisted asset-to-section mapping (`distribute-assets`) |
| **Publishing & Export** | Separate export plugins or manual LaTeX conversion | Native client-side generators for PDF (`jspdf`), Word (`docx`), LaTeX (`.tex`), and Plain Text (`.txt`) |
| **API Security** | Developers often embed keys in frontend `.env` `VITE_*` variables | Keys read exclusively server-side in Vercel Edge Functions (`api/paperforge.js`, `api/nvidia.js`, `api/zerogpt.js`); zero keys in `dist/assets` |

---

## 5. Evaluation Question 1: Project Overview

**What is the project about, and what problem does it address?**

PaperForge is an end-to-end **AI Research Paper & Report Engineering Platform** built for undergraduate/postgraduate students, academic researchers, and technical teams who need to move from raw research notes or reference files to formatted manuscripts and reports.

### Concrete Problems Solved by Implemented Features

- **Blank-page & structural drift problem:** Researchers waste time deciding which sections a venue expects (e.g., `CCS Concepts` for ACM, `Highlights` and `Declaration of Competing Interest` for Elsevier, `STAR Methods` for Cell, `Broader Impact` for NeurIPS, `Index Terms` for IEEE). `FORMAT_SECTIONS` in `src/hooks/usePapers.ts` pre-populates **54 distinct format templates** automatically when creating a paper.
- **Unstructured literature synthesis:** Writing a comparative literature review across multiple uploaded text papers is time-consuming. `LiteratureReviewPage.tsx` accepts multi-file reference uploads (`.txt`, `.md`, `.csv`, `.tex`, `.bib`, `.json`, etc.) and streams a structured review comparing methodologies, contributions, limitations, and research gaps via `/api/paperforge?action=literature-review`.
- **Citation retrieval friction:** Finding verifiable metadata (authors, year, venue, DOI, citation count) normally requires switching tabs. `searchScholar` queries the live public **Crossref API** via `/api/paperforge?action=scholar-search` (with direct browser Crossref fallback) and formats citations with clickable `doi.org` and Google Scholar links.
- **Raw lab notes vs. scholarly prose:** Rough experimental notes lack academic register. `enhance-data` converts raw numerical observations into formal academic prose while explicitly instructing the model not to fabricate numbers.
- **AI-generated phrasing artifacts:** Generic LLM prose often repeats transition clichés ("furthermore", "moreover", "delve") and produces flat sentence-length variance. PaperForge combines a dedicated anti-detection prompt engine and deterministic lexical/structural post-processor (`src/lib/stealth/*`) with a multi-signal plagiarism/AI-likelihood scanner (`check-plagiarism`).
- **Diagram breakage in manuscripts:** LLM-generated Mermaid syntax frequently fails to parse due to unquoted parentheses/colons, emojis, or DOM ID collisions. `sanitizeMermaidCode` and `MermaidBlock.tsx` provide sanitization plus multi-tier recovery so visual diagrams render reliably in preview and rasterize into PNGs for PDF/Word exports.
- **Export lock-in:** Writing in Markdown or web forms usually breaks journal formatting. `src/lib/export.ts` and `src/lib/exportReport.ts` compile papers directly in the browser into **PDF, Word `.docx`, LaTeX `.tex`, and Plain Text `.txt`**.

### Complete User Journey

1. **Discover & Authenticate:** Visit `/` (`LandingPage`) → sign up or sign in at `/auth` (`AuthPage`) with Supabase auth when configured or local SHA-256-backed workspace accounts when offline/unconfigured.
2. **Manage Workspace:** View, search, create, and delete papers and reports at `/dashboard` (`Dashboard`).
3. **Create Manuscript:** Choose one of **54 academic templates** (or **6 report templates** in `/report/:id`), enter metadata (title, domain, methodology summary, results summary, author details), or upload existing `.docx`/image assets via Smart Import.
4. **Draft & Iterate:** Stream individual sections (`generate-section`), refine selections (`ai-assist`), polish raw data (`enhance-data`), run multi-section edits via the Agentic Co-Author (`agentic-assist`), humanize text (`humanize-text`), generate Mermaid diagrams (`generate-diagram`), and pull live Crossref citations (`scholar-search`).
5. **Validate & Review:** Run deterministic journal format checks (`validate-format`) and originality/AI-likelihood scans (`check-plagiarism`), inspecting results in modals without losing editor state.
6. **Preview & Publish:** Inspect live single-/double-column layout in `PaperPreview.tsx` (with embedded `MermaidBlock` SVGs), then export to PDF, DOCX, LaTeX, or TXT.

### Target Users

- University students writing IEEE/ACM/APA lab reports, seminar papers, project reports, and internship documentation.
- Academic researchers drafting structured manuscripts and synthesizing uploaded reference notes.
- Technical writers and engineers producing structured technical or business reports with embedded tables and Mermaid diagrams.

---

## 6. Evaluation Question 2: AI Tools & Technologies

**What AI tools, technologies, or platforms have been utilised?**

### 6.1 Integration Status Audit (Verified Against Source Code)

| Technology / Service | Status | Actual Usage Location | Notes |
|---|---|---|---|
| **NVIDIA Integrate Chat Completions API** (`integrate.api.nvidia.com/v1/chat/completions`) | **Implemented & Active** | `api/paperforge.js`, `api/nvidia.js`, `vite.config.ts`, local `backend/supabase/functions/*` | Primary LLM inference provider for streaming & JSON completions. Uses server-side `NVIDIA_API_KEY`. |
| **Model: `poolside/laguna-xs-2.1`** | **Implemented & Active** | `api/paperforge.js`, `src/lib/ai.ts`, `.env.example`, local `backend/supabase/functions/*` | Primary streaming model and raced diagram model (zero reasoning-token overhead observed in live benchmarks). |
| **Model: `nvidia/nemotron-3.5-super-vl-120b-a12b`** | **Implemented & Active** | `api/paperforge.js`, `src/lib/ai.ts` | Primary JSON-completion model and secondary raced Mermaid diagram model. |
| **Model: `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning`** | **Implemented & Active** | `api/paperforge.js`, `src/lib/ai.ts` | Secondary fallback model for streaming and JSON completions. |
| **Model: `nvidia/nemotron-3.5-lightning-30b-a3b`** | **Listed in client constant only (retired from hot server chain)** | `src/lib/ai.ts` (`FALLBACK_MODELS` constant only) | Removed from `api/paperforge.js` hot chain after live probes showed token exhaustion on reasoning with empty `message.content`. |
| **ZeroGPT AI Detection API** (`api.zerogpt.com/api/detect/detectText`) | **Implemented (Externally Credit-Blocked)** | `api/paperforge.js`, `api/zerogpt.js`, `vite.config.ts` | Server-side integration works; live account probe returned HTTP 200 `{ success: false, code: 403, message: "Not enough credits" }`. Gracefully skipped/merged with local metrics. |
| **Crossref Public REST API** (`api.crossref.org/works`) | **Implemented & Active** | `api/paperforge.js` (`searchCrossref`), `src/lib/ai.ts` (`searchScholar` fallback) | Non-AI scholarly metadata API (no key required, CORS `*`); primary source for live peer-reviewed paper search, DOIs, and citation counts. |
| **Custom Local NLP Heuristic Engine** | **Implemented & Active** | `api/paperforge.js` (`analyzeTextMetrics`) | Deterministic Type-Token Ratio (TTR), sentence-length variance (burstiness), and AI cliché detection. |
| **StealthHumanizer Two-Layer Engine** | **Implemented & Active** | `src/lib/stealth/*` (`prompts.ts`, `postprocess.ts`, `synonyms.ts`, `collocations.ts`, `readability.ts`, `text-utils.ts`, `types.ts`) | Layer 1: anti-detection prompt builder. Layer 2: deterministic synonym, collocation, and readability post-processing executed in the browser. |
| **Mermaid.js Diagram Engine (`mermaid ^11.13.0`)** | **Implemented & Active** | `src/components/MermaidBlock.tsx`, `src/components/DiagramGenerator.tsx`, `src/lib/export.ts`, `src/lib/exportReport.ts` | Renders AI-generated diagram DSL to SVG in browser and rasterizes to PNG for PDF/DOCX exports. |
| **Google Gemini API (`GEMINI_API_KEY` / `google/gemini-2.0-flash-001`)** | **Not Active in Deployed App (Legacy / Secondary Fallback Only)** | Mentioned in `DEPLOYMENT.md` (legacy note) and as `google/gemini-2.0-flash-001` via **OpenRouter** inside local gitignored `backend/supabase/functions/*` | **No Google Gemini SDK or direct Gemini endpoint exists in `src/` or `api/`.** |
| **OpenRouter API (`OPENROUTER_API_KEY`)** | **Local Gitignored Backend Only** | `backend/supabase/functions/*/index.ts` | Secondary fallback in the decoupled local Supabase Deno Edge Functions; not called by `api/paperforge.js`. |
| **Latern Tech / Lovable Cloud OAuth** (`@lovable.dev/cloud-auth-js`) | **Configured / Unused** | `src/integrations/latern_tech/index.ts` | Auto-generated OAuth wrapper (`google`, `apple`); verified via grep to have **zero imports** elsewhere in `src/`. |
| **Lovable Tagger (`lovable-tagger`)** | **Dev Tool Only** | `vite.config.ts` (`mode === "development"`) | Development-mode Vite component tagging plugin only; excluded from production builds. |

### 6.2 Detailed Breakdown of Active AI Integrations

| Integration | Purpose | Implementation File(s) | Input | Processing | Output | Selection Rationale |
|---|---|---|---|---|---|---|
| **NVIDIA Chat Completions (SSE Streaming)** | Section drafting, editing, raw-data enhancement, literature reviews, report sections | `api/paperforge.js` (`nvidiaStreamResponse`), `src/lib/ai.ts` (`streamPaperforge`) | Structured system prompt (domain-aware) + user prompt + optional uploaded references (up to 8k–12k chars per file) | Server injects `Authorization: Bearer <NVIDIA_API_KEY>`, applies 15s handshake `AbortController` timeout, iterates fallback models on error, pipes raw SSE stream back to browser | Incremental `data: {"choices":[{"delta":{"content":"..."}}]}` token chunks | OpenAI-compatible SSE API hosting multiple fast open-weights/enterprise models via a single key |
| **NVIDIA Chat Completions (Non-Streaming / JSON)** | Humanization, Mermaid generation, plagiarism NLP scoring, asset distribution, agentic co-authoring | `api/paperforge.js` (`nvidiaComplete`, `nvidiaSingleModel`) | Task-specific prompt, section state, metadata, persona directive | Dispatches to `JSON_MODELS`; for `generate-diagram`, races top 2 models (`laguna-xs-2.1` + `nemotron-3.5-super-vl-120b-a12b`) with `Promise.any` and aborts loser on win; parses via `cleanAndParseJSON` | Validated JSON objects or sanitized Mermaid DSL strings | Balances structured reliability (`distribute-assets`, `agentic-assist`) with low timeout failure rates on raw Mermaid output |
| **ZeroGPT Detection** | External AI-written text estimation | `api/paperforge.js` (`check-plagiarism`), `api/zerogpt.js` | Combined manuscript text (`>= 50` words, capped at 15,000 chars) | Server sends `POST` with `ApiKey` header and 5s timeout (`AbortSignal.timeout(5000)`); extracts `aiWords / textWords` ratio when `success` is true | Percentage AI score averaged with LLM/local score and surfaced in recommendations | Industry-known external detector complementing local heuristics; 5s cap prevents stalling when credits are depleted |
| **Local NLP Heuristics** | Real-time linguistic originality & AI-cadence baseline | `api/paperforge.js` (`analyzeTextMetrics`) | Array of non-empty paper sections | Regex tokenization, Type-Token Ratio (unique words / total words), sentence-length variance (burstiness), and 12-phrase AI cliché scan | Per-section `{ ttr, variance, clicheCount, isHumanized }` driving score adjustments and fallback results | Deterministic, zero-latency, zero-cost safeguard guaranteeing plagiarism UI never returns empty or crashes |
| **StealthHumanizer Pipeline** | Humanizing AI drafts without destroying technical facts | `src/lib/stealth/prompts.ts`, `src/lib/stealth/postprocess.ts`, `src/lib/ai.ts` (`humanizeText`) | Section text (up to 3,000 chars), journal, domain | Builds anti-detection system prompt (varying sentence lengths, banning cliché words, preserving formulas if formula-heavy domain), sends to `humanize-text`, then applies Layer 2 deterministic post-processing | Rewritten academic text preserving domain suitability | Separates stochastic LLM rewriting (server) from deterministic lexical/structural variation (client) |
| **Domain-Aware Prompt Engineering** | Preventing IEEE/STEM formatting leakage into Humanities papers and vice versa | `api/paperforge.js` (`getAcademicSystemPrompt`), `src/lib/ai.ts` (`isFormulaHeavyDomain`) | `domain` string + section metadata | Branches between (a) Humanities/Literature plain prose (no Roman numerals, no LaTeX, no tables), (b) STEM formula-heavy (block LaTeX `$$...$$`, Markdown tables, Roman numerals), and (c) Non-formula STEM (IEEE structure, plain math prose) | Tailored system prompt per request | Produces discipline-appropriate structure rather than one-size-fits-all LLM output |
| **Mermaid Diagram Synthesis** | Technical diagrams, architectures, sequences, circuits, state machines | `api/paperforge.js` (`generate-diagram`), `src/components/DiagramGenerator.tsx`, `src/components/MermaidBlock.tsx` | Paper title, domain, section, methodology, optional description, diagram type (16 software/hardware types or Auto-Detect) | Prompts raw Mermaid DSL (avoiding JSON-schema constrained-decoding hangs), strips fences/emojis, quotes unsafe labels while preserving `[(DB)]` / `([Actor])` shapes, renders with 3-tier recovery | Valid Mermaid code, SVG DOM output, and rasterized PNG for export | Lightweight text-to-diagram standard renderable natively in browser and convertible to PNG without an image-generation GPU API |

### 6.3 Non-AI Technology Stack

| Layer | Technology | Version (`package.json`) | Role |
|---|---|---|---|
| **UI Framework** | React + React DOM | `^18.3.1` | Component architecture, context providers, SPA rendering |
| **Language** | TypeScript | `^5.8.3` | Static type safety across app (`tsconfig.app.json`) and build config (`tsconfig.node.json` with `allowJs: true`) |
| **Build & Dev Server** | Vite (`@vitejs/plugin-react-swc`) | `^5.4.19` | Fast SWC compilation, dev server, custom `paperforgeDevApi` middleware |
| **Routing** | `react-router-dom` | `^6.30.1` | Client-side routing with `ProtectedRoute` guards |
| **Server State / Caching** | `@tanstack/react-query` | `^5.83.0` | Caching and mutations for papers (`usePapers`, `usePaper`, `useCreatePaper`, etc.) |
| **Styling & UI Kit** | Tailwind CSS + shadcn/ui + Radix UI + `lucide-react` + `framer-motion` | Tailwind `^3.4.17`, Motion `^12.35.1` | Accessible UI primitives, responsive mobile/desktop layouts, dark/light theming, motion transitions |
| **Data Visualization** | `recharts` | `^2.15.4` | Installed UI charting dependency (`src/components/ui/chart.tsx`) |
| **Document Parsing** | `mammoth` | `^1.12.0` | Browser-side `.docx` text and base64 image extraction (`src/lib/documentParser.ts`) |
| **Document Export** | `jspdf`, `docx`, `html-to-docx` | `^4.2.0`, `^9.7.1`, `^1.8.0` | Client-side generation of PDF and Word `.docx` files (`src/lib/export.ts`, `src/lib/exportReport.ts`) |
| **Form & Validation** | `react-hook-form`, `zod`, `@hookform/resolvers` | `^7.61.1`, `^3.25.76` | Schema-compatible form handling |
| **Cloud Backend SDK** | `@supabase/supabase-js` | `^2.98.0` | PostgreSQL PostgREST queries, Auth, and optional Edge Functions |
| **Serverless Runtime** | Vercel Edge Functions (`api/*.js`) | Node 24 local / Edge prod | Same-origin API orchestration (`api/paperforge.js`, `api/nvidia.js`, `api/zerogpt.js`) |
| **Testing** | Vitest + Testing Library + `jsdom` | `^3.2.4` | Test harness configured in `vitest.config.ts` (currently placeholder spec only) |
| **Package Management** | npm / Bun lockfiles present | `package-lock.json`, `bun.lock`, `bun.lockb` | Dependency locking |

---

## 7. Evaluation Question 3: Software Development

**What software, applications, or solutions have you developed?**

PaperForge is implemented as a modular **Single-Page Application (SPA)** paired with a **unified Edge API** and an **optional decoupled Supabase PostgreSQL backend**.

### 7.1 Verified Application Modules

| Module | Primary File(s) (Line Count) | Purpose & Implementation Highlights | Dependencies / Connected Modules |
|---|---|---|---|
| **Unified PaperForge Edge API** | `api/paperforge.js` (936 lines) | Single Edge Function routing 13 actions (`health`, `generate-section`, `ai-assist`, `enhance-data`, `literature-review`, `report-section`, `humanize-text`, `validate-format`, `check-plagiarism`, `generate-diagram`, `scholar-search`, `distribute-assets`, `agentic-assist`). Handles SSE streaming, model fallback chains, parallel diagram racing, deterministic format validation, Crossref search, and local NLP metrics. | Called by `src/lib/ai.ts`; mounted in Vite dev via `vite.config.ts` (`paperforgeDevApi`) |
| **Legacy Service Proxies** | `api/nvidia.js` (69 lines), `api/zerogpt.js` (67 lines) | Thin server-side Edge proxies injecting `Authorization: Bearer` / `ApiKey` headers and buffering POST bodies. Kept alongside `vercel.json` rewrites for backward compatibility and direct endpoint testing. | Referenced in `vercel.json` rewrites; superseded for app traffic by `api/paperforge.js` |
| **Client AI & Service Facade** | `src/lib/ai.ts` (548 lines) | Typed client wrapper exposing `streamPaperforge`, `callPaperforge`, `checkApiHealth`, `stripMarkdown`, `isFormulaHeavyDomain`, `sanitizeMermaidCode`, and all feature functions. Includes direct Crossref fallback in `searchScholar` and local fallback in `validateFormat`. | Imported by `PaperEditor`, `ReportEditor`, `LiteratureReviewPage`, `DiagramGenerator`, `MermaidBlock`, `PaperPreview`, `export.ts` |
| **Authentication & Session Resilience** | `src/hooks/useAuth.tsx` (546 lines), `src/pages/AuthPage.tsx` (255 lines), `ForgotPassword.tsx`, `ResetPassword.tsx`, `ProtectedRoute.tsx` | Hybrid auth supporting Supabase Auth when `isSupabaseConfigured` is true and local browser accounts (`pf_registered_users`) when unconfigured/offline. Includes Web Crypto SHA-256 hashing (`pf_salt_v2:`), `sessionStorage` brute-force lockout (5 attempts / 30s cooldown), session expiry checking, auto-provisioning for cross-device sign-in, and 3 seeded demo profiles. | Wraps app in `src/App.tsx`; protects `/dashboard`, `/editor/:id`, `/report/:id`, `/literature-review`, `/profile` |
| **Papers Data Layer & Venue Templates** | `src/hooks/usePapers.ts` (918 lines), `src/integrations/supabase/client.ts` (58 lines), `types.ts` (256 lines) | TanStack Query hooks (`usePapers`, `usePaper`, `useCreatePaper`, etc.) targeting Supabase `papers` table with automatic `localStorage` fallback (`pf_papers_<userId>`). Defines **54 `FORMAT_SECTIONS` templates** across journals, conferences, medical venues, and citation styles. | Consumed by `Dashboard.tsx` and `PaperEditor.tsx` |
| **User Role Management** | `src/hooks/useUserRole.ts` (70 lines) | Queries Supabase `user_roles` for valid configured UUID accounts; falls back cleanly in local mode. *(Note: `isPro` and `hasFullAccess` currently evaluate to `true` for all authenticated users.)* | Consumed by `Dashboard.tsx`, `ProfilePage.tsx` |
| **Paper Editor Workbench** | `src/pages/PaperEditor.tsx` (3,662 lines) | Core authoring workspace featuring section navigation, journal picker, metadata editor, author details modal, AI section generation, complete-all-sections automation, inline AI assist, raw-data enhancement, Agentic Co-Author chat panel (4 personas: `supportive`, `reviewer2`, `caffeinated`, `monk`, capable of updating content/metadata and resizing/removing diagrams), Humanizer, Format Validation modal, Plagiarism/AI Detection modal, Google Scholar search with 1-click reference insertion, Smart Import (`.docx` + images), inline Mermaid diagrams with width/caption controls, mobile responsive drawers, auto-save, and export dropdown. | Integrates `ai.ts`, `usePapers.ts`, `documentParser.ts`, `DiagramGenerator.tsx`, `PaperPreview.tsx`, `export.ts` |
| **Live Academic Paper Preview** | `src/components/PaperPreview.tsx` (662 lines) | Renders manuscript in venue-accurate single- or double-column layouts (`CONFIGS` defines 20 explicit venue configs; remaining formats use `DEFAULT_CONFIG`), auto-numbered Roman/numeric/plain headings, deduplicated author affiliation superscripts, stripped Markdown preserving tables/LaTeX markers, and embedded `MermaidBlock` diagrams. | Consumed by `PaperEditor.tsx` |
| **Diagram Generation & Self-Healing Renderer** | `src/components/DiagramGenerator.tsx` (329 lines), `src/components/MermaidBlock.tsx` (89 lines) | Modal supporting 8 software + 8 hardware diagram types (plus Auto-Detect), copyable Mermaid source, SVG download, and inline insertion. `MermaidBlock` generates collision-free DOM IDs per render and performs 3-tier recovery if Mermaid parsing fails. | Uses `mermaid ^11.13.0` and `generateDiagram` / `sanitizeMermaidCode` from `src/lib/ai.ts` |
| **Literature Review Studio** | `src/pages/LiteratureReviewPage.tsx` (431 lines) | Multi-file text reference uploader (`.txt`, `.csv`, `.md`, `.bib`, `.tex`, `.json`, etc.) that streams synthesized comparative literature reviews with research gaps via `/api/paperforge?action=literature-review`, plus copy and export controls. | Uses `generateLiteratureReview` and `stripMarkdown` from `src/lib/ai.ts` |
| **Report Editor & Templates** | `src/pages/ReportEditor.tsx` (1,182 lines), `src/hooks/useReports.ts` (276 lines) | Separate document workflow with **6 templates** (`lab-report`, `project-report`, `technical-report`, `internship-report`, `seminar-report`, `business-report`), `localStorage` persistence (`pf_reports`), metadata & file context upload, Smart Import, AI section streaming with Markdown tables & Mermaid blocks, edit/preview/paper views, and PDF/DOCX export. | Uses `generateReportSection`, `distributeAssets`, `documentParser.ts`, `MermaidBlock.tsx`, `exportReport.ts` |
| **Document Parser (Smart Import)** | `src/lib/documentParser.ts` (101 lines) | Uses `mammoth` in the browser to extract full text and embedded base64 images from `.docx` files, or reads multiple uploaded image files into `ExtractedAsset[]` objects for AI section routing. | Called by `PaperEditor.tsx` and `ReportEditor.tsx` |
| **Multi-Format Export Engines** | `src/lib/export.ts` (1,641 lines), `src/lib/exportReport.ts` (416 lines) | Compiles papers into **PDF** (`jspdf`), **Word `.docx`** (`docx`), **LaTeX `.tex`**, and **Plain Text `.txt`** with Mermaid SVG-to-PNG pre-caching (`preCacheDiagramPng`, `ensurePng`, `imageUrlToPng`), content cleaning (`cleanSectionContent`), and author formatting. `exportReport.ts` exports reports to PDF and Word `.docx` blobs. | Consumed by `PaperEditor.tsx` and `ReportEditor.tsx` |
| **Dashboard, Landing, Pricing & Profile** | `Dashboard.tsx` (359 lines), `LandingPage.tsx` (458 lines), `PricingPage.tsx` (172 lines), `ProfilePage.tsx` (195 lines), `ErrorBoundary.tsx` (60 lines), `ThemeToggle.tsx` (39 lines) | Marketing entry page, searchable tabbed library (Papers / Reports), pricing overview page, profile management, React top-level crash boundary, and persistent dark/light theme switcher. | Connected via `react-router-dom` in `src/App.tsx` |
| **Decoupled Local Supabase Backend** | `backend/supabase/migrations/*` (5 SQL files), `backend/supabase/functions/*` (7 Deno Edge Functions + `_shared/auth.ts`) | **Gitignored locally** (`/backend` in `.gitignore`). Defines PostgreSQL tables (`profiles`, `papers`, `user_roles`), RLS policies, triggers, `has_role()` SECURITY DEFINER RPC, JWT auth helper, 200 KB body-size limiter, and standalone Deno Edge Functions mirroring core AI/validation tasks (with OpenRouter secondary fallback). | Separate optional cloud deployment path documented in `DEPLOYMENT.md` |

### 7.2 High-Level System Architecture Diagram

```mermaid
flowchart TB
    User["User Browser (Desktop / Mobile)"]
    subgraph Client["React 18 + Vite SPA (Vercel Static Hosting)"]
        Router["App.tsx + ProtectedRoute + ErrorBoundary"]
        Pages["PaperEditor / ReportEditor / LiteratureReview / Dashboard / Auth"]
        LibAI["src/lib/ai.ts (Unified API Client + Direct Crossref Fallback)"]
        Stealth["src/lib/stealth/* (Layer 1 Prompts + Layer 2 Post-Process)"]
        Parser["src/lib/documentParser.ts (mammoth .docx & Images)"]
        Preview["PaperPreview.tsx + MermaidBlock.tsx (mermaid v11)"]
        Export["export.ts / exportReport.ts (jsPDF, docx, LaTeX, TXT)"]
        LocalStore[("localStorage / sessionStorage (Fallback + Reports)")]
    end

    subgraph Edge["Vercel Edge Functions (Server-Side)"]
        PF["api/paperforge.js (13 Unified Actions)"]
        Legacy["api/nvidia.js & api/zerogpt.js (Legacy Proxies)"]
    end

    subgraph External["External APIs & Cloud Services"]
        NVIDIA["NVIDIA Integrate API (laguna-xs-2.1, nemotron-3.5-super-vl, nemotron-3-nano-omni)"]
        Crossref["Crossref Public REST API (api.crossref.org/works)"]
        ZeroGPT["ZeroGPT API (api.zerogpt.com)"]
        Supa["Supabase Cloud (Optional: Auth + Postgres RLS)"]
    end

    User --> Router --> Pages
    Pages --> LibAI
    Pages --> Stealth
    Pages --> Parser
    Pages --> Preview
    Pages --> Export
    Pages <--> LocalStore
    Pages -.->|"When VITE_SUPABASE_* configured"| Supa

    LibAI -->|"POST /api/paperforge?action=..."| PF
    LibAI -.->|"Fallback if API route unreachable"| Crossref
    PF -->|"Bearer NVIDIA_API_KEY (SSE / JSON)"| NVIDIA
    PF -->|"Live Metadata Search"| Crossref
    PF -.->|"ApiKey ZEROGPT_API_KEY (5s timeout)"| ZeroGPT
    Legacy -.-> NVIDIA
    Legacy -.-> ZeroGPT
```

### 7.3 Detailed Data Flow Diagram

```mermaid
flowchart LR
    Input["User Input / Uploaded Files (.docx, .txt, images)"]
    Parse["Client Pre-Processing (mammoth, FileReader, Stealth Prompts)"]
    Request["POST /api/paperforge?action=..."]
    Router["Action Router (13 Cases in api/paperforge.js)"]
    Det["Deterministic Branch (validate-format, analyzeTextMetrics)"]
    Live["External Scholarly Fetch (Crossref REST API)"]
    LLM["NVIDIA LLM Inference (SSE Stream or JSON / Raced Mermaid)"]
    Detect["Optional ZeroGPT Check (5s Timeout)"]
    Merge["Response Merge & Sanitization (sanitizeMermaidCode, Score Weighting)"]
    Post["Client Post-Processing (stripMarkdown, stealth/postprocess.ts)"]
    State["React State + Auto-Save (Supabase or localStorage)"]
    Render["PaperPreview / MermaidBlock SVG / Modals"]
    Out["Export Engine (PDF, DOCX, LaTeX, TXT)"]

    Input --> Parse --> Request --> Router
    Router --> Det --> Merge
    Router --> Live --> Merge
    Router --> LLM --> Merge
    Router -.-> Detect --> Merge
    Merge --> Post --> State --> Render --> Out
```

---

## 8. Evaluation Question 4: Innovation & Impact

**What is the unique aspect of your project, and what difference does it create?**

PaperForge does not claim to invent a new foundation model or novel NLP algorithm. Its engineering value lies in **systems integration, fault-tolerant orchestration, and practical workflow unification** for academic writing.

### A. Technical Innovation

1. **Unified, Secret-Safe Edge Orchestration (`api/paperforge.js`):** Consolidating 13 heterogeneous operations—SSE text streaming, JSON structural edits, raw Mermaid generation, deterministic venue-rule validation, live Crossref lookups, ZeroGPT scoring, and local linguistic heuristics—into a single Vercel Edge Function mounted identically in Vite dev (`paperforgeDevApi`) eliminates dev/prod behavioral drift and keeps `NVIDIA_API_KEY` and `ZEROGPT_API_KEY` completely out of browser bundles.
2. **Empirical Model Routing & Parallel Racing:** Rather than sending every request to one LLM endpoint, `api/paperforge.js` separates streaming models (`poolside/laguna-xs-2.1` first for low-overhead token streaming) from JSON/reasoning models (`nvidia/nemotron-3.5-super-vl-120b-a12b` first), drops models that stall on reasoning budgets, and uses `Promise.any` with `AbortController` cancellation on `generate-diagram` so the slower request is aborted immediately once the faster model responds.
3. **Self-Healing Diagram Pipeline:** Moving from JSON-wrapped Mermaid output to raw Mermaid DSL (eliminating grammar-decoder stalls), sanitizing unsafe characters while preserving Mermaid shape syntax (`[(DB)]`, `([Actor])`), and backing it with 3-tier recovery in `MermaidBlock.tsx` plus background PNG rasterization (`export.ts`) resolves one of the most common failure modes in LLM-assisted technical documentation.
4. **Two-Layer Humanization & Hybrid Detection:** Pairing a domain-aware anti-detection prompt engine (`src/lib/stealth/prompts.ts`) with deterministic browser post-processing (`postprocess.ts`)—and pairing external detection (ZeroGPT + NVIDIA NLP) with deterministic local TTR/burstiness/cliché metrics—ensures both rewriting and scanning remain informative even when third-party detection credits are exhausted.
5. **Graceful Local-First Resilience:** Safe storage wrappers (`client.ts`), `isSupabaseConfigured` guards, and automatic `localStorage` fallback prevent blank white screens when cloud databases are unreachable or unconfigured—verified in live deployment testing.

### B. User Innovation

- **Single Context Across the Entire Paper:** The Agentic Co-Author (`agentic-assist`) inspects all sections, metadata, author info, and embedded diagrams together, allowing users to issue cross-section edits, resize/remove diagrams, and switch between 4 interaction personas while keeping manuscript prose strictly scholarly.
- **Venue-Aware Authoring from Step Zero:** Selecting among **54 publication templates** or **6 report templates** immediately shapes section outlines, live preview columns/typography, validation rules, and LaTeX/DOCX/PDF export structure.
- **Zero-Friction Scholarly Verification:** Live Crossref results include real DOIs, citation counts, and clickable Google Scholar links, eliminating the fabricated placeholder citations previously present in the old LLM-only fallback path.

### C. Practical Impact

- Reduces context-switching between separate editors, citation search tabs, diagram tools, format checklists, and format converters.
- Lowers the barrier for students unfamiliar with LaTeX or strict IEEE/ACM/APA structure to produce consistently structured drafts and exportable Word/PDF/LaTeX outputs.
- Demonstrates responsible credential hygiene for student and prototype AI web apps by isolating provider keys server-side rather than shipping `VITE_*` secrets in static JavaScript.

---

## 9. Evaluation Question 5: Individual Contribution

*Written in the first person based strictly on verifiable repository code, git history, debugging investigations, and architectural decisions.*

### Independent Initiative & Problem Discovery

I started PaperForge with the goal of moving past a basic "prompt box that dumps text" into a practical, multi-stage academic writing tool that handles real submission pain points—venue formatting, verifiable citations, diagrams, originality checks, document import, and publication exports. As the application evolved from an initial scaffold (`Latern Tech` / Vite + React + Supabase) into a live Vercel deployment, I repeatedly encountered real-world production failures—revoked keys, deprecated LLM models, browser-leaked secrets, blank screens when Supabase was unreachable, Mermaid syntax crashes, plagiarism-modal crashes, and slow/timed-out AI endpoints—and drove the engineering investigations to resolve each one.

### What I Independently Designed, Built, Investigated, and Fixed

1. **Unified Server-Side Edge API (`api/paperforge.js`, commit `fde0cd6`):** I designed and implemented the 936-line unified Vercel Edge Function consolidating 13 actions behind `/api/paperforge`, refactoring `src/lib/ai.ts`, `src/pages/LiteratureReviewPage.tsx`, and `src/pages/ReportEditor.tsx` to eliminate ~1,300 lines of duplicated client-side streaming and key-handling code. I also integrated the exact same handler into `vite.config.ts` (`paperforgeDevApi`) with hop-by-hop header sanitization so local development matches production behavior.
2. **API Key Security Hardening (commits `df20210`, `36389b0`):** After discovering that a `.env` file had been tracked and secrets could leak into `dist/assets`, I untracked `.env`, updated `.gitignore`, introduced `.env.example`, created `api/nvidia.js` and `api/zerogpt.js` Edge proxies to inject secrets server-side, added POST-body buffering and key trimming, and verified zero secret leaks in the built `dist/assets` bundle.
3. **Model Benchmarking & Timeout Engineering (commits `3beed1b`, `92639ca`, `fde0cd6`):** When legacy models deprecated or timed out (`llama-3.2`, `nemotron-3.5-bolt-e4b`, `mistral-large-4`), I ran live latency/streaming probes against all available models on the NVIDIA account. This uncovered two concrete root causes: reasoning models exhausted small `max_tokens` budgets inside `reasoning_content` (returning empty `message.content`), and `response_format: { type: "json_object" }` stalled on escaped Mermaid strings. Based on those measurements, I separated streaming vs. JSON model orders, switched `generate-diagram` to raw Mermaid DSL, and implemented `Promise.any` racing with `AbortController` cancellation between `poolside/laguna-xs-2.1` and `nvidia/nemotron-3.5-super-vl-120b-a12b`.
4. **Live Scholarly Search & Removal of Fabricated Fallbacks (commits `4ede6ee`, `1aff689`, `5e4e208`, `fde0cd6`):** I integrated the live public Crossref API (`api.crossref.org/works`) for real peer-reviewed paper lookup with DOI/Scholar links, citation counts, and 1-click reference insertion, and removed hardcoded fake-DOI fallback entries from `src/lib/ai.ts`.
5. **Diagram Generation, Self-Healing Rendering & Export Rasterization (commits `1e40180`, `3bb3e9d`, `a036774`, `50a0e64`, `8c07375`):** I built `sanitizeMermaidCode` (preserving special Mermaid shapes while stripping emojis/fences and quoting unsafe labels), added fresh per-render IDs and 3-tier recovery inside `src/components/MermaidBlock.tsx`, and wired SVG-to-PNG pre-caching so diagrams appear in both live preview and exported PDF/DOCX documents.
6. **Production Resilience, Auth Fallbacks & Responsive Fixes (commits `c058b25`, `a69f52c`, `d3f9cb4`, `5e4e208`):** I fixed the plagiarism modal white-screen crash, added `ErrorBoundary.tsx`, hardened `src/integrations/supabase/client.ts` with `isSupabaseConfigured` and safe memory-backed storage fallbacks, added SHA-256 hashing and `sessionStorage` rate limiting to `useAuth.tsx`, fixed `ThemeToggle.tsx` overwriting saved dark mode on mount, and made editor/dashboard/report pages responsive across mobile and desktop viewports.

### Honest Boundary: Custom Work vs. External Services & Libraries

| Category | Components |
|---|---|
| **Independently Implemented / Refactored** | `api/paperforge.js`, `api/nvidia.js`, `api/zerogpt.js`, Vite dev middleware (`vite.config.ts`), `src/lib/ai.ts` orchestration, `ErrorBoundary.tsx`, `MermaidBlock.tsx` recovery logic, `useAuth.tsx` resilience/rate-limiting, `usePapers.ts` fallback/templates, `vercel.json` / `netlify.toml` routing |
| **Integrated External Services / APIs** | NVIDIA Integrate LLM inference, Crossref public REST API, ZeroGPT detection API, Supabase Auth & PostgreSQL (optional cloud) |
| **Scaffolded / Open-Source Libraries & Platforms** | Initial Latern Tech / Vite project scaffold (`README.md`, `src/integrations/latern_tech/index.ts`), React, TypeScript, Tailwind CSS, shadcn/ui + Radix UI, TanStack Query, `mermaid`, `mammoth`, `jspdf`, `docx`, `html-to-docx`, `framer-motion` |

---

## 10. Functional Requirements

| ID | Requirement | Verification Status |
|---|---|---|
| FR-01 | Users can sign up, sign in, reset passwords, and sign out with protected route gating | Implemented (`AuthPage.tsx`, `useAuth.tsx`, `ProtectedRoute.tsx`) |
| FR-02 | Users can create, search, open, auto-save, edit, and delete research papers using 54 format templates | Implemented (`Dashboard.tsx`, `usePapers.ts`, `PaperEditor.tsx`) |
| FR-03 | Users can generate individual sections, complete all sections, refine text, and enhance raw data using streaming AI | Implemented (`generate-section`, `ai-assist`, `enhance-data`) |
| FR-04 | Users can invoke a context-aware multi-section Agentic Co-Author with 4 personas and diagram actions | Implemented (`agentic-assist`, `PaperEditor.tsx`) |
| FR-05 | Users can humanize text using anti-detection prompting plus deterministic post-processing | Implemented (`humanize-text`, `src/lib/stealth/*`) |
| FR-06 | Users can search live peer-reviewed papers and add formatted citations with 1 click | Implemented (`scholar-search`, Crossref API, `PaperEditor.tsx`) |
| FR-07 | Users can validate manuscript formatting against venue rules and receive a numeric compliance score | Implemented (`validate-format`, 9 venue rule profiles) |
| FR-08 | Users can scan sections for originality and AI-likelihood without crashing the editor | Implemented (`check-plagiarism`, ZeroGPT + NVIDIA + local NLP) |
| FR-09 | Users can generate, inspect, download, resize, caption, and remove Mermaid diagrams | Implemented (`DiagramGenerator.tsx`, `MermaidBlock.tsx`, `generate-diagram`) |
| FR-10 | Users can import `.docx` documents and multiple images, routing extracted assets to sections | Implemented (`documentParser.ts`, `distribute-assets`) |
| FR-11 | Users can upload reference text files and stream a standalone literature review | Implemented (`LiteratureReviewPage.tsx`, `literature-review`) |
| FR-12 | Users can create, edit, auto-save, preview, and export structured reports from 6 templates | Implemented (`useReports.ts`, `ReportEditor.tsx`, `exportReport.ts`) |
| FR-13 | Users can preview formatted single-/double-column manuscripts and export to PDF, DOCX, LaTeX, and TXT | Implemented (`PaperPreview.tsx`, `export.ts`) |
| FR-14 | Operators can check live API readiness and provider configuration status | Implemented (`GET /api/paperforge?action=health`) |

---

## 11. Non-Functional Requirements

| Category | Requirement | Evidence in Codebase |
|---|---|---|
| **Security** | Server-side API keys must never leak into browser bundles | `.env` gitignored; `NVIDIA_API_KEY` and `ZEROGPT_API_KEY` read only inside `api/*.js` and Vite dev proxy; `dist/assets` verified at 0 secret leaks |
| **Availability / Resilience** | App must remain usable when cloud DB, ZeroGPT, or storage APIs fail | `isSupabaseConfigured` guard + memory storage fallback (`client.ts`), `ErrorBoundary.tsx`, local `localStorage` paper/report storage, Crossref direct fallback, local NLP plagiarism baseline |
| **Responsiveness** | Interface must adapt cleanly across mobile, tablet, and desktop screens | Mobile drawers (`showMobileSections`, `showMobileActions`), responsive Tailwind classes, `100dvh` layouts, horizontal overflow wrappers on `MermaidBlock` |
| **Latency / UX** | AI text must appear progressively rather than blocking on full completion | Server-Sent Events (SSE) streaming for 5 generation actions; parallel racing with `AbortController` on `generate-diagram`; 5s cap on ZeroGPT |
| **Maintainability** | Single source of truth for AI routing across dev and production | `vite.config.ts` mounts `api/paperforge.js` directly in dev; all pages consume typed helpers from `src/lib/ai.ts` |
| **Portability** | SPA catch-all routing must work across Vercel and Netlify | `vercel.json` (`/((?!api/).*)`), `netlify.toml`, `public/_redirects` *(note: Netlify redirects do not run `api/paperforge.js` Edge Functions)* |

---

## 12. System Architecture & Application Workflow

### 12.1 Execution Boundary Map

| Executes in Browser (`src/`) | Executes on Server (`api/paperforge.js` Edge) | External Third-Party Services |
|---|---|---|
| React UI, routing, theming, error boundary | `health` provider readiness check | NVIDIA Integrate (`integrate.api.nvidia.com`) |
| `.docx` parsing (`mammoth`) & image base64 encoding | `NVIDIA_API_KEY` / `ZEROGPT_API_KEY` injection | ZeroGPT (`api.zerogpt.com`) |
| `stealth/postprocess.ts` deterministic rewriting | SSE streaming proxy with 15s handshake timeout | Crossref (`api.crossref.org/works`) |
| `MermaidBlock` SVG rendering & PNG rasterization | Model fallback chaining & `Promise.any` diagram racing | Supabase Cloud (optional: Auth + PostgreSQL) |
| PDF, DOCX, LaTeX, TXT file compilation & download | Deterministic `validate-format` rule engine | — |
| `localStorage` / `sessionStorage` auth & fallback storage | `analyzeTextMetrics` + ZeroGPT/LLM score merging | — |

### 12.2 Research Paper Generation Workflow

```mermaid
flowchart TD
    Start["User Opens /editor/new"] --> Pick["Select Venue Template (54 Formats)"]
    Pick --> Meta["Enter Title, Domain, Methodology, Results & Authors"]
    Meta --> Import{"Smart Import (.docx / images)?"}
    Import -->|"Yes"| Mammoth["documentParser.ts Extracts Text & Base64 Images"]
    Mammoth --> Route["POST /api/paperforge?action=distribute-assets"]
    Route --> Workspace["PaperEditor Workspace Ready"]
    Import -->|"No"| Workspace

    Workspace --> Draft["Generate Section / Complete All (SSE Stream)"]
    Workspace --> Assist["AI Assist / Enhance Data / Agentic Co-Author"]
    Workspace --> Human["Humanize (stealth prompts + postprocess.ts)"]
    Workspace --> Scholar["Google Scholar Search (Crossref Live Lookup)"]
    Workspace --> Diag["Generate Diagram (Raced Mermaid + 3-Tier Recovery)"]

    Draft --> Save["Auto-Save (Supabase or localStorage)"]
    Assist --> Save
    Human --> Save
    Scholar --> Save
    Diag --> Save

    Save --> Check["Validate Format + Check Plagiarism / AI Score"]
    Check --> Preview["Live Preview (PaperPreview + MermaidBlock)"]
    Preview --> Export["Export: PDF / DOCX / LaTeX / TXT"]
```

---

## 13. AI Integration Architecture

### 13.1 AI Request & Response Lifecycle

```mermaid
sequenceDiagram
    participant UI as PaperEditor / ReportEditor / LitReview
    participant Client as src/lib/ai.ts
    participant Edge as api/paperforge.js (Vercel Edge)
    participant NV as NVIDIA Integrate API
    participant ZG as ZeroGPT API

    alt Streaming Action (e.g. generate-section)
        UI->>Client: generateSection(params, callbacks)
        Client->>Edge: POST /api/paperforge?action=generate-section
        Edge->>Edge: Build domain-aware system prompt
        Edge->>NV: POST /v1/chat/completions (stream: true, 15s handshake timer)
        NV-->>Edge: SSE delta chunks
        Edge-->>Client: Stream passthrough (X-PaperForge-Model header)
        Client-->>UI: onDelta(chunk) -> live editor update -> onDone()
    else Diagram Action (generate-diagram)
        UI->>Client: generateDiagram(params)
        Client->>Edge: POST /api/paperforge?action=generate-diagram
        par Race top 2 models
            Edge->>NV: poolside/laguna-xs-2.1 (raw Mermaid DSL)
        and
            Edge->>NV: nvidia/nemotron-3.5-super-vl-120b-a12b (raw Mermaid DSL)
        end
        NV-->>Edge: First non-empty response wins (loser aborted)
        Edge->>Edge: sanitizeMermaidCode()
        Edge-->>Client: JSON { success, paperType, type, code, caption, model }
        Client-->>UI: MermaidBlock renders SVG + pre-caches PNG
    else Plagiarism Action (check-plagiarism)
        UI->>Client: checkPlagiarism(params)
        Client->>Edge: POST /api/paperforge?action=check-plagiarism
        par Parallel Evaluation
            Edge->>ZG: detectText (5s timeout, if >= 50 words & key present)
        and
            Edge->>NV: NLP originality & AI score JSON (jsonMode: false)
        and
            Edge->>Edge: analyzeTextMetrics (TTR, variance, clichés)
        end
        Edge-->>Client: Merged per-section scores & risk level
        Client-->>UI: Plagiarism modal renders results
    end
```

### 13.2 Frontend / Backend Communication Architecture

```mermaid
flowchart LR
    Browser["Browser SPA (dist/)"]
    Vite["Vite Dev Server (localhost:8080)"]
    Vercel["Vercel Edge Router (vercel.json)"]
    API["api/paperforge.js"]
    LegacyNV["api/nvidia.js"]
    LegacyZG["api/zerogpt.js"]
    Static["index.html (SPA Catch-All)"]

    Browser -->|"Dev mode"| Vite
    Vite -->|"/api/paperforge middleware"| API
    Browser -->|"Production"| Vercel
    Vercel -->|"/api/paperforge"| API
    Vercel -->|"/api/nvidia/:path*"| LegacyNV
    Vercel -->|"/api/zerogpt/:path*"| LegacyZG
    Vercel -->|"/((?!api/).*)"| Static
```

---

## 14. Database Architecture

Database migrations are stored in the **locally present, gitignored** directory `backend/supabase/migrations/` (5 SQL files) and mirrored in TypeScript inside `src/integrations/supabase/types.ts` (tracked in GitHub).

### 14.1 Entity-Relationship Diagram (Verified from SQL Migrations)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "triggers handle_new_user()"
    AUTH_USERS ||--o{ PAPERS : "owns (user_id)"
    AUTH_USERS ||--o{ USER_ROLES : "assigned (user_id)"

    AUTH_USERS {
        uuid id PK
        string email
        jsonb raw_user_meta_data
    }

    PROFILES {
        uuid id PK
        uuid user_id FK "UNIQUE"
        text display_name
        text avatar_url
        text institution
        timestamptz created_at
        timestamptz updated_at
    }

    PAPERS {
        uuid id PK
        uuid user_id FK
        text title "DEFAULT Untitled Paper"
        text journal "DEFAULT ieee"
        text status "draft | in-progress | review | complete"
        text domain
        text methodology_summary
        text results_summary
        jsonb sections "DEFAULT []"
        timestamptz created_at
        timestamptz updated_at
    }

    USER_ROLES {
        uuid id PK
        uuid user_id FK
        app_role role "admin | pro | user"
        timestamptz created_at
    }
```

### 14.2 Migrations & Security Evolution

| Migration File | Change Summary |
|---|---|
| `20260308145831_...sql` | Created `profiles` and `papers` tables with RLS (`auth.uid() = user_id`), `update_updated_at_column()` trigger function, and `handle_new_user()` `SECURITY DEFINER` signup trigger. |
| `20260309040722_...sql` | Created `app_role` enum (`admin`, `pro`, `user`), `user_roles` table with RLS, and `has_role(_user_id, _role)` `SECURITY DEFINER` helper. |
| `20260309041014_...sql` | **Security fix:** dropped overly permissive `"Service role can manage roles"` policy on `user_roles` that previously allowed users to modify their own role; restricted authenticated users to `SELECT` only. |
| `20260523125726_...sql` | Revoked `EXECUTE` on `has_role`, `handle_new_user`, and `update_updated_at_column` from `PUBLIC`, `anon`, and `authenticated`. |
| `20260523125749_...sql` | Re-granted `EXECUTE` on `has_role(uuid, app_role)` solely to `authenticated`. |

> **Local-First Storage Note:** Reports (`useReports.ts`) are stored exclusively in browser `localStorage` under `pf_reports` and do **not** have a PostgreSQL table in the migrations above. When Supabase is unconfigured or unreachable, papers persist in `localStorage` under `pf_papers_<userId>` (with legacy backup key `pf_mock_papers`).

---

## 15. API Integration Details

### 15.1 Unified Endpoint: `/api/paperforge` (`api/paperforge.js`)

Supports `OPTIONS` (204), `GET ?action=health`, and `POST` with `{ action, ...payload }` (also accepts `?action=` query parameter).

| Action | Method | Response Type | External Dependency | Purpose |
|---|---|---|---|---|
| `health` | GET/POST | JSON | None | Reports `status`, active/fallback model list, provider flags (`nvidia.configured`, `zerogpt.configured`, `crossref.available`), and action list |
| `generate-section` | POST | SSE Stream | NVIDIA | Domain-aware academic section generation with optional uploaded reference context |
| `ai-assist` | POST | SSE Stream | NVIDIA | Targeted rewrite/improvement of selected section text |
| `enhance-data` | POST | SSE Stream | NVIDIA | Converts raw numerical/lab data into scholarly prose without fabricating values |
| `literature-review` | POST | SSE Stream | NVIDIA | Synthesizes multi-file references into an analytical literature review |
| `report-section` | POST | SSE Stream | NVIDIA | Generates structured report sections permitting Markdown tables and Mermaid blocks |
| `humanize-text` | POST | JSON | NVIDIA | Rewrites text for natural human cadence (paired client-side with `postprocess.ts`) |
| `validate-format` | POST | JSON | None (Deterministic) | Checks 9 venue profiles (`ieee`, `ieee-conf`, `springer`, `elsevier`, `acm`, `nature`, `neurips`, `cvpr`, `apa7`) |
| `check-plagiarism` | POST | JSON | ZeroGPT + NVIDIA + Local | Merges ZeroGPT ratio, LLM section analysis, and local TTR/variance/cliché heuristics |
| `generate-diagram` | POST | JSON | NVIDIA (Raced) | Races top 2 models for raw Mermaid DSL; returns sanitized code, `paperType`, and caption |
| `scholar-search` | POST | JSON | Crossref → NVIDIA | Queries live Crossref API first; falls back to normalized NVIDIA JSON if empty/failed |
| `distribute-assets` | POST | JSON | NVIDIA | Maps extracted `.docx`/image asset IDs to the most relevant manuscript section IDs |
| `agentic-assist` | POST | JSON | NVIDIA | Multi-section Co-Author returning persona-styled chat `message` + structured `actions[]` |

### 15.2 Live Verification Snapshot (Captured 2026-12-25 via Local `.env`)

All 13 actions were exercised directly against `api/paperforge.js` prior to commit `fde0cd6` (`poolside/laguna-xs-2.1` + `nvidia/nemotron-3.5-super-vl-120b-a12b` + live Crossref):

| Action | HTTP | Mode | Observed Latency | Model / Source | Result |
|---|---:|---|---:|---|---|
| `health` | 200 | JSON | 35 ms | server | 13 actions, providers reported |
| `validate-format` | 200 | JSON | 2 ms | deterministic | `score=96`, `words=264`, `pages=1`, `issues=5` |
| `scholar-search` | 200 | JSON | 3,752 ms | Crossref | 6 real peer-reviewed results |
| `generate-section` | 200 | SSE | 6,265 ms | `poolside/laguna-xs-2.1` | 25 chunks received |
| `ai-assist` | 200 | SSE | 1,749 ms | `poolside/laguna-xs-2.1` | 25 chunks received |
| `enhance-data` | 200 | SSE | 5,966 ms | `poolside/laguna-xs-2.1` | 25 chunks received |
| `literature-review` | 200 | SSE | 17,815 ms | `poolside/laguna-xs-2.1` | 25 chunks received |
| `report-section` | 200 | SSE | 19,859 ms | `poolside/laguna-xs-2.1` | 25 chunks received |
| `humanize-text` | 200 | JSON | 6,140 ms | `nemotron-3.5-super-vl-120b-a12b` | Rewritten text returned |
| `generate-diagram` | 200 | JSON | 20,979 ms | `poolside/laguna-xs-2.1` (raced) | Valid 9-line `graph TD` Mermaid DSL |
| `check-plagiarism` | 200 | JSON | 13,248 ms | NLP + local (+ ZeroGPT) | `orig=92`, `ai=39`, `risk=medium`, `secs=2` |
| `distribute-assets` | 200 | JSON | 3,432 ms | `nemotron-3.5-super-vl-120b-a12b` | `{"fig1":"methodology"}` |
| `agentic-assist` | 200 | JSON | 8,058 ms | `nemotron-3.5-super-vl-120b-a12b` | Witty critique + `actions: []` |

*(On the live Vercel deployment, the user confirmed in browser that `GET https://latern-p1-frontend.vercel.app/api/paperforge?action=health` returned `"ok"` after pushing `fde0cd6` and configuring `NVIDIA_API_KEY`.)*

### 15.3 Authentication Workflow Diagram

```mermaid
flowchart TD
    Auth["User Submits Sign In / Sign Up (AuthPage.tsx)"]
    RL["Check sessionStorage Rate Limit (5 fails -> 30s lockout)"]
    Hash["Hash Password with Web Crypto SHA-256 (pf_salt_v2:)"]
    HasSupa{"isSupabaseConfigured?"}
    SupaCall["Call supabase.auth.signInWithPassword / signUp"]
    SupaOK{"Supabase Success?"}
    NetErr{"Network / Fetch Error?"}
    LocalCheck["Lookup pf_registered_users in localStorage"]
    LocalMatch{"Account Found?"}
    Verify{"Password or SHA-256 Hash Matches?"}
    AutoProv["Auto-Provision Local Account & Session (Multi-Device Fallback)"]
    Err["Record Failed Attempt & Display Error Toast"]
    Done["Save Session -> Navigate to /dashboard"]

    Auth --> RL
    RL -->|"Locked"| Err
    RL -->|"Allowed"| Hash --> LocalCheck

    LocalCheck --> LocalMatch
    LocalMatch -->|"Yes (Sign In)"| Verify
    Verify -->|"Valid"| Done
    Verify -->|"Invalid"| Err

    LocalMatch -->|"No (or Sign Up)"| HasSupa
    HasSupa -->|"Yes"| SupaCall --> SupaOK
    SupaOK -->|"Yes"| Done
    SupaOK -->|"No"| NetErr
    NetErr -->|"No (Real Auth Error)"| Err
    NetErr -->|"Yes"| AutoProv --> Done
    HasSupa -->|"No"| AutoProv --> Done
```

### 15.4 Document Import & Export Workflow Diagram

```mermaid
flowchart LR
    subgraph Import["Smart Import"]
        Docx["Uploaded .docx File"] --> Mammoth["mammoth.extractRawText + convertToHtml"]
        Imgs["Multiple Image Files"] --> Reader["FileReader.readAsDataURL"]
        Mammoth --> Assets["ExtractedAsset[] (base64 + context)"]
        Reader --> Assets
        Assets --> Dist["POST /api/paperforge?action=distribute-assets"]
        Dist --> Insert["Attach Assets & Text to Paper / Report Sections"]
    end

    subgraph Export["Multi-Format Export"]
        Sections["Paper / Report Sections + Diagrams"] --> Clean["cleanSectionContent() + stripMarkdown()"]
        Sections --> PreCache["preCacheDiagramPng() / ensurePng() (SVG -> PNG)"]
        Clean --> PDF["exportToPDF / exportReportToPDF (jsPDF)"]
        PreCache --> PDF
        Clean --> Word["exportToWord / exportReportToWord (docx)"]
        PreCache --> Word
        Clean --> TeX["buildLaTeXContent() -> .tex"]
        Clean --> Txt["buildTextContent() -> .txt"]
    end
```

---

## 16. Security Considerations

### Implemented Protections
- **Zero Client-Side AI Keys:** `NVIDIA_API_KEY` and `ZEROGPT_API_KEY` have no `VITE_` prefix in `.env.example` and are injected exclusively server-side in `api/paperforge.js`, `api/nvidia.js`, `api/zerogpt.js`, and Vite's dev middleware. `.env` is untracked (`git rm --cached`) and ignored in `.gitignore`.
- **Bundle Secret Verification:** Automated scan of `dist/assets` confirmed `SECRET LEAKS IN dist/assets: 0`.
- **Allow-Listed Proxy Paths:** Legacy `api/nvidia.js` allows only `v1/chat/completions` and `v1/models`; `api/zerogpt.js` allows only `api/detect/detectText` (blocking arbitrary SSRF forwarding).
- **Database Row-Level Security (Local Migrations):** `profiles`, `papers`, and `user_roles` enforce `auth.uid() = user_id`; self-role escalation policy was explicitly dropped in migration `20260309041014`, and function execution privileges were tightened in `20260523125726` / `20260523125749`.
- **Edge Function Guards (Local Backend):** `backend/supabase/functions/_shared/auth.ts` provides Bearer JWT validation (`requireAuth`) and 200 KB request body caps (`readJsonWithLimit`).
- **Client Auth Rate Limiting:** `useAuth.tsx` tracks failed attempts per email in `sessionStorage` with a 30-second lockout after 5 failures within 60 seconds, and hashes newly stored passwords with Web Crypto SHA-256.
- **No-Store API Caching:** `api/paperforge.js` sets `Cache-Control: no-store` on API JSON and SSE responses.

### Verified Security Gaps & Risks (Important for Evaluation)
1. **No server-side auth on `api/paperforge.js`:** Because the deployed frontend runs in local-first mode without an active Supabase project, `/api/paperforge` does not require a JWT or implement server-side IP rate limiting. Anyone with the URL can invoke AI actions against the server's `NVIDIA_API_KEY` quota.
2. **Local auth fallback limitations:** `src/hooks/useAuth.tsx` stores plaintext `password` alongside `passwordHash` in `localStorage` for new local accounts, seeds 3 hardcoded demo accounts with plaintext passwords (`admin@paperforge.com`, `studentadmin@paperforge.com`, `researcher@paperforge.com`), grants auto-provisioned accounts full local workspace access, and uses `sessionStorage` for rate limiting (which resets on tab close).
3. **`useUserRole.ts` hardcoded elevated access:** `isPro` and `hasFullAccess` currently evaluate to `true` unconditionally, and `isAdmin` matches any email containing `"admin"`.
4. **Mermaid `securityLevel: "loose"` + `dangerouslySetInnerHTML`:** Both `MermaidBlock.tsx` and `DiagramGenerator.tsx` initialize Mermaid with `securityLevel: "loose"` and inject rendered SVG strings via `dangerouslySetInnerHTML`, which increases XSS risk if untrusted Mermaid code is pasted.
5. **Legacy key in gitignored/tracked docs & history:** `DEPLOYMENT.md` line 105 contains a legacy `GEMINI_API_KEY` string in plain text; previously committed NVIDIA keys existed in git history prior to `df20210` (the previous NVIDIA key was revoked with `403`). Any exposed historical secrets should be treated as compromised and kept rotated.

---

## 17. Error Handling and Validation

- **Global UI Crash Protection:** `src/components/ErrorBoundary.tsx` wraps the entire app in `src/App.tsx`, catching uncaught render exceptions and providing Reload / Go Home recovery instead of a blank screen.
- **HTML-vs-JSON Guard:** `formatAiHttpError`, `streamPaperforge`, and `callPaperforge` in `src/lib/ai.ts` explicitly detect when a static host mistakenly serves SPA `index.html` instead of JSON/SSE from `/api/*`, surfacing a clear diagnostic error rather than a cryptic JSON parse failure.
- **Structured HTTP Errors:** `api/paperforge.js` maps missing keys to `503`, invalid credentials to `401/403`, invalid JSON to `400`, disallowed methods to `405`, and upstream failures to `502` or upstream status codes.
- **Upstream Timeouts:** Handshake `AbortController` (15s) protects SSE streams without cutting off active streams; `AbortSignal.timeout(22000)` protects sequential JSON calls; `AbortSignal.timeout(5000)` caps ZeroGPT; `AbortSignal.timeout(8000)` caps Crossref; 25s abort timers bound raced diagram calls.
- **JSON Self-Repair:** `cleanAndParseJSON` attempts direct `JSON.parse`, fenced ```` ```json ```` extraction, outermost `{...}` slicing, and outermost `[...]` slicing before throwing.
- **Mermaid 3-Tier Recovery:** `MermaidBlock.tsx` sanitizes input, renders with a unique timestamp+random ID, falls back to stripping unsafe characters into a `flowchart TD` on failure, then to a clean conceptual flowchart, and finally to a collapsible raw-code viewer.
- **Storage Safety:** `client.ts` and `useAuth.tsx` wrap every `localStorage`/`sessionStorage` read/write in `try/catch` with an in-memory `Map` fallback for restricted mobile/private browsers.

---

## 18. Software Development Methodology

Inspection of git history reveals an **iterative, issue-driven engineering workflow** progressing through distinct stabilization phases:

1. **Core Feature Scaffolding & UI Delivery:** Multi-page React/Vite workspace, journal templates, report editor, literature review studio, and decoupled Supabase backend setup.
2. **AI Reliability & Model Migration (`eb8124f` → `3beed1b` → `92639ca`):** Iterative upgrades replacing deprecated models (`llama-3.2` → `nemotron-3.5-bolt-e4b` → `poolside/laguna-xs-2.1` + `nemotron-3.5-super-vl-120b-a12b`) driven by live endpoint checks.
3. **Functional Hardening (`4ede6ee` → `d3f9cb4` → `1aff689` → `50a0e64` → `8c07375`):** Targeted fixes for Google Scholar search, plagiarism modal crashes, format re-scanning, Mermaid rendering/recovery, and preview image tags.
4. **Live Resilience & Mobile Responsiveness (`5e4e208`):** Error boundaries, safe storage wrappers, cross-host configs (`netlify.toml`, `public/_redirects`), dark-mode persistence fix, and responsive mobile layouts.
5. **Security & Architecture Consolidation (`df20210` → `36389b0` → `fde0cd6`):** Untracking `.env`, moving secrets server-side into Edge proxies, unifying 13 backend actions into `api/paperforge.js`, eliminating client-side duplication, and live-verifying every action.

---

## 19. Testing Strategy

### Current Automated & Manual Verification State

| Test Type | Current Coverage | Evidence |
|---|---|---|
| **Unit Testing (Vitest)** | **Minimal / Placeholder Only** | `vitest.config.ts` (`jsdom`) is configured and passes, but `src/test/example.test.ts` contains only a placeholder `expect(true).toBe(true)` test. No automated component or unit tests exist yet for `src/lib/ai.ts`, `useAuth.tsx`, `usePapers.ts`, or `export.ts`. |
| **Static Type Checking** | **Passing** | `npx tsc --noEmit` and `npx tsc -p tsconfig.node.json --noEmit` both exit with 0 errors. |
| **Syntax & Production Build** | **Passing** | `node --check api/paperforge.js` passes; `npm run build` succeeds (with pre-existing warnings: `bluebird` eval, mixed static/dynamic `docx`/`mermaid` imports, and >500 kB chunk warning). |
| **ESLint** | **Pre-Existing Warnings/Errors (Non-Blocking)** | Configured in `eslint.config.js`; non-blocking regex escape / `any` / fast-refresh notices remain in older files (`MermaidBlock.tsx`, `PaperPreview.tsx`, `useAuth.tsx`). |
| **Live API Verification** | **13/13 Actions Passed (Local Script)** | Exercised via scratch script invoking `api/paperforge.js` handler directly with local `.env` across all 13 actions (recorded in Section 15.2). |
| **Bundle Security Scan** | **Passing** | Confirmed `SECRET LEAKS IN dist/assets: 0`. |
| **Browser UI E2E Tests** | **Not Implemented** | No Playwright/Cypress suite exists in the repository; live Vercel health check was manually confirmed in browser. |

---

## 20. Deployment Architecture

- **Primary Production Host:** **Vercel** (`https://latern-p1-frontend.vercel.app/`).
  - Static frontend built via `npm run build` → `dist/`.
  - `vercel.json` rewrites `/api/nvidia/:path*` → `/api/nvidia?path=:path*`, `/api/zerogpt/:path*` → `/api/zerogpt?path=:path*`, and excludes `/api/` from the SPA fallback via `/((?!api/).*)` → `/index.html`.
  - `api/paperforge.js` executes as a **Vercel Edge Function** (`export const config = { runtime: "edge" }`).
  - Required server environment variable: `NVIDIA_API_KEY` (Type: `Secret`, no `VITE_` prefix). Optional: `VITE_NVIDIA_MODEL` (`poolside/laguna-xs-2.1`), `ZEROGPT_API_KEY` (Secret), and live `VITE_SUPABASE_URL` / `VITE_SUPABASE_PUBLISHABLE_KEY`.
- **Secondary Static Config:** `netlify.toml` and `public/_redirects` exist for Netlify SPA hosting and proxy rewrites to NVIDIA/ZeroGPT upstream URLs; however, Netlify does **not** execute `api/paperforge.js` or inject server-side `NVIDIA_API_KEY` headers via those redirect rules.
- **Optional Decoupled Backend (Local `/backend`, Gitignored):** Deployable separately to Supabase Cloud via `npm run deploy:db` (`supabase db push`) and `npm run deploy:backend` (`supabase functions deploy`), as documented in `DEPLOYMENT.md`. The previously referenced Supabase project host (`owiqyxmrosfmarnbajtd.supabase.co`) returned `NXDOMAIN` during authoritative DNS checks and is currently inactive.

---

## 21. Challenges Encountered and Technical Solutions

| Challenge | Root Cause Discovered | Technical Solution Applied |
|---|---|---|
| **Revoked NVIDIA key & browser secret exposure** | `.env` was tracked in git and `VITE_NVIDIA_API_KEY` was bundled into browser JS (`403 Authorization failed`). | Ran `git rm --cached .env`, updated `.gitignore`, added `.env.example`, moved keys exclusively to Vercel Edge Functions (`api/*.js`) and Vite dev middleware; verified 0 leaks in `dist/assets`. |
| **Deprecated / stalling LLM models** | `llama-3.2` and `mistral-large-4` deprecated (`410 Gone`), `nemotron-3.5-bolt-e4b` timed out (>25s), and `nemotron-3.5-lightning-30b-a3b` burned tokens on reasoning returning empty content. | Benchmarked available account models and split routing: `poolside/laguna-xs-2.1` for SSE streaming, `nvidia/nemotron-3.5-super-vl-120b-a12b` for JSON completions, with fallback chains. |
| **Diagram generation timeouts (54s–72s)** | Wrapping escaped Mermaid syntax inside `response_format: { type: "json_object" }` stalled constrained decoding, and raising `max_tokens` to 2500 caused reasoning models to exceed timeouts. | Switched `generate-diagram` to a concise raw-Mermaid prompt (`jsonMode: false`, `maxTokens: 1000`) and raced `laguna-xs-2.1` + `nemotron-3.5-super-vl-120b-a12b` via `Promise.any` + `AbortController`, cutting completion to ~20.9s. |
| **Mermaid syntax crashes & ID collisions** | LLMs emitted emojis, markdown fences, unquoted parentheses/colons, or reused DOM IDs. | Added `sanitizeMermaidCode` (preserving special shapes) and per-render unique IDs with 3-tier recovery in `MermaidBlock.tsx`. |
| **Plagiarism check white-screen crash & slowness** | Unhandled render error in modal + 10s ZeroGPT wait + slow `jsonMode: true` LLM scan. | Fixed modal state handling (commit `d3f9cb4`), added `ErrorBoundary.tsx`, dropped ZeroGPT timeout to 5s, switched NLP check to `jsonMode: false`, and ensured omitted sections fall back to local metrics (34.1s → 13.2s). |
| **Supabase DNS outage (`NXDOMAIN`) & mobile auth failures** | `owiqyxmrosfmarnbajtd.supabase.co` stopped resolving; restricted mobile storage threw errors on load. | Added `isSupabaseConfigured` guard, memory-backed `safeStorage`, `localStorage` paper fallback, and local auth with cross-device auto-provisioning. |
| **Dev/prod API drift & Node 24 header errors** | Local Vite proxy only forwarded raw upstream calls instead of running Edge logic; forwarding raw Node hop-by-hop headers failed `new Request()`. | Mounted `api/paperforge.js` directly inside Vite's `configureServer` middleware (`paperforgeDevApi`) and stripped hop-by-hop headers via `new Headers()`. |
| **TypeScript check failure on JS Edge module** | `tsconfig.node.json` rejected importing `./api/paperforge.js` (`TS7016`). | Enabled `"allowJs": true` in `tsconfig.node.json` and added JSDoc parameter/return types to `handler(req)` in `api/paperforge.js`. |

---

## 22. Limitations

1. **No Active Cloud Database in Current Live Deployment:** The previously referenced Supabase project (`owiqyxmrosfmarnbajtd.supabase.co`) returns `NXDOMAIN`, so papers, reports, and local user accounts currently persist per-browser in `localStorage` and do **not** sync across devices.
2. **ZeroGPT Credit Depletion:** ZeroGPT returns HTTP 200 `{ success: false, code: 403, message: "Not enough credits" }`, so plagiarism/AI detection relies on NVIDIA NLP analysis plus local linguistic heuristics until credits are added.
3. **No Server-Side Auth / Rate Limiting on `/api/paperforge`:** Public traffic can invoke `/api/paperforge` endpoints without a session JWT or distributed rate limiter.
4. **Placeholder Automated Test Suite:** Only `src/test/example.test.ts` exists; comprehensive unit, integration, and E2E tests are not yet written.
5. **Local-Only `/backend` Directory:** The decoupled Supabase migrations and Deno Edge Functions are gitignored (`/backend`), so cloning the GitHub repository alone does not include them.
6. **Large Component & Chunk Sizes:** `src/pages/PaperEditor.tsx` is 3,662 lines, `src/lib/export.ts` is 1,641 lines, and the main JS bundle chunk exceeds 500 kB (`2.98 MB` minified / `829 kB` gzipped), leaving room for code splitting and modularization.
7. **20 of 54 Venues Have Dedicated Preview Typography:** `PaperPreview.tsx` defines explicit `CONFIGS` for 20 venues; the remaining 34 section templates fall back to `DEFAULT_CONFIG` (single-column, numeric headings).
8. **Report Persistence Is Local-Only:** `useReports.ts` has no Supabase table or sync layer even when Supabase is configured.
9. **Legacy `DEPLOYMENT.md` Drift:** `DEPLOYMENT.md` still references `GEMINI_API_KEY` (with a literal key value that should be removed/rotated) and lists `api/nvidia.js` / `api/zerogpt.js` instead of the newer unified `api/paperforge.js`.

---

## 23. Future Scope

- **Provision Active Supabase Project & Sync Reports:** Connect a live PostgreSQL instance, add a `reports` table with RLS, enforce verified cloud JWT auth, and remove plaintext password fields and demo admin bypasses from `useAuth.tsx`.
- **Protect `/api/paperforge`:** Require verified Supabase JWTs and add distributed rate limiting (e.g., Upstash Redis / Vercel WAF rules) before opening to high public traffic.
- **Tighten Mermaid Security:** Switch Mermaid to `securityLevel: "strict"` and sanitize SVG output (e.g., DOMPurify) prior to rendering.
- **Expand Real Test Coverage:** Replace the placeholder test with Vitest unit tests (`validate-format`, `analyzeTextMetrics`, `sanitizeMermaidCode`, `stripMarkdown`, `cleanAndParseJSON`, export builders) and Playwright E2E flows.
- **Modularize & Code-Split:** Decompose `PaperEditor.tsx` into focused feature components/hooks and split `docx`, `mermaid`, and `jspdf` cleanly to reduce the main bundle chunk.
- **Clean Up Docs & Repository Artifacts:** Update `DEPLOYMENT.md` and `README.md` to reflect `api/paperforge.js`, scrub the legacy key text from `DEPLOYMENT.md`, remove unused `src/integrations/latern_tech/index.ts` (if OAuth isn't planned), and decide whether to track `/backend` separately or in a monorepo branch.
- **True Web-Match Plagiarism Index:** Pair `check-plagiarism` with funded ZeroGPT credits or a dedicated web/scholarly similarity API for verbatim passage matching with verified source URLs.

---

## 24. Conclusion

PaperForge demonstrates how an academic writing platform can go well beyond single-prompt LLM text generation by integrating **server-side multi-model orchestration**, **live scholarly metadata retrieval**, **deterministic journal-rule validation**, **hybrid originality scoring**, **self-healing technical diagram synthesis**, **client-side `.docx` asset parsing**, and **multi-format publication export** inside one responsive web application.

Its engineering evolution—documented directly across git history and source files—reflects real-world iteration on API security, model deprecation, constrained-decoding timeouts, cloud outages, and crash resilience, while transparently documenting the remaining gaps (active cloud DB provisioning, server-side API auth/rate limiting, ZeroGPT credits, and automated test coverage) required for full multi-tenant production hardening.

---

## 25. Individual Contribution Summary

| Area | Key Contribution | Primary Evidence |
|---|---|---|
| **Backend API Architecture** | Designed and built unified 13-action Vercel Edge Function + matching Vite dev middleware | `api/paperforge.js`, `vite.config.ts`, commit `fde0cd6` |
| **Client Integration & Refactor** | Centralized AI, Scholar, diagram, validation, and plagiarism calls into `src/lib/ai.ts`, cutting ~1,300 lines of duplication | `src/lib/ai.ts`, `LiteratureReviewPage.tsx`, `ReportEditor.tsx` |
| **Security Hardening** | Untracked `.env`, implemented server-side secret injection, verified 0 leaks in `dist/assets` | `.gitignore`, `.env.example`, `api/nvidia.js`, `api/zerogpt.js`, commits `df20210`, `36389b0` |
| **AI Performance & Reliability** | Benchmarked account models, separated SSE vs. JSON chains, eliminated JSON-wrapped Mermaid hangs, added parallel model racing | `api/paperforge.js`, commits `3beed1b`, `92639ca`, `fde0cd6` |
| **Scholarly Search** | Integrated live Crossref metadata search with 1-click reference insertion and removed fabricated DOIs | `api/paperforge.js`, `src/lib/ai.ts`, commits `4ede6ee`, `1aff689`, `5e4e208` |
| **Diagram Engineering** | Built Mermaid sanitization, fresh render IDs, 3-tier fallback recovery, and PNG export caching | `MermaidBlock.tsx`, `DiagramGenerator.tsx`, `export.ts`, commits `1e40180`, `3bb3e9d`, `a036774`, `50a0e64` |
| **Resilience & Mobile UX** | Added `ErrorBoundary`, safe storage fallback, SHA-256 local auth + rate limiting, plagiarism crash fix, mobile responsiveness | `ErrorBoundary.tsx`, `client.ts`, `useAuth.tsx`, commits `c058b25`, `a69f52c`, `d3f9cb4`, `5e4e208` |

---

## 26. References and Technical Resources

1. **Repository Source:** [github.com/gow1n-d/latern_p1-frontend-](https://github.com/gow1n-d/latern_p1-frontend-)
2. **React 18 Documentation:** [react.dev](https://react.dev/)
3. **Vite Documentation:** [vite.dev](https://vite.dev/)
4. **TypeScript Documentation:** [typescriptlang.org/docs](https://www.typescriptlang.org/docs/)
5. **Vercel Edge Functions & Rewrites:** [vercel.com/docs/functions/runtimes/edge-runtime](https://vercel.com/docs/functions/runtimes/edge-runtime)
6. **NVIDIA NIM / Integrate Chat Completions API:** [build.nvidia.com](https://build.nvidia.com/)
7. **Crossref REST API:** [api.crossref.org](https://api.crossref.org/swagger-ui/index.html)
8. **ZeroGPT API:** [zerogpt.com](https://www.zerogpt.com/)
9. **Supabase Documentation (PostgreSQL, Auth, RLS, Edge Functions):** [supabase.com/docs](https://supabase.com/docs)
10. **Mermaid.js Documentation:** [mermaid.js.org](https://mermaid.js.org/)
11. **Mammoth `.docx` Converter:** [github.com/mwilliamson/mammoth.js](https://github.com/mwilliamson/mammoth.js)
12. **jsPDF Documentation:** [github.com/parallax/jsPDF](https://github.com/parallax/jsPDF)
13. **docx.js Documentation:** [docx.js.org](https://docx.js.org/)
14. **Tailwind CSS & shadcn/ui:** [tailwindcss.com](https://tailwindcss.com/) | [ui.shadcn.com](https://ui.shadcn.com/)
15. **TanStack Query:** [tanstack.com/query](https://tanstack.com/query/latest)
16. **Vitest:** [vitest.dev](https://vitest.dev/)

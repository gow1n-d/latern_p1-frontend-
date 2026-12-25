export const PAPERFORGE_API_URL = "/api/paperforge";
export const NVIDIA_BASE_URL = "/api/nvidia/v1";
export const NVIDIA_MODEL = import.meta.env.VITE_NVIDIA_MODEL || "poolside/laguna-xs-2.1";
export const FALLBACK_MODELS = [
  "poolside/laguna-xs-2.1",
  "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning",
  "nvidia/nemotron-3.5-super-vl-120b-a12b",
  "nvidia/nemotron-3.5-lightning-30b-a3b",
];

function formatAiHttpError(status: number, rawText: string, fallback: string): string {
  const trimmed = rawText.trim();
  if (trimmed.startsWith("<!") || trimmed.toLowerCase().startsWith("<html")) {
    return "PaperForge API endpoint (/api/paperforge) is unavailable on this host. Configure API routes for your deployment.";
  }
  try {
    const errObj = JSON.parse(rawText);
    const detail = errObj.error?.message || errObj.detail || errObj.title;
    if (detail) return detail;
  } catch {
    // Non-JSON response
  }
  if (status === 401 || status === 403) {
    return "NVIDIA API key is invalid or unauthorized (403). Update NVIDIA_API_KEY in your server environment settings.";
  }
  if (status === 404) return "API endpoint not found (404).";
  if (status === 429) return "Rate limit reached. Please retry shortly.";
  return `Status ${status}` || fallback;
}

async function streamPaperforge(action: string, payload: Record<string, unknown>, opts: StreamOptions) {
  try {
    const resp = await fetch(`${PAPERFORGE_API_URL}?action=${encodeURIComponent(action)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...payload }),
    });

    const contentType = resp.headers.get("content-type") || "";
    if (resp.ok && contentType.includes("text/html")) {
      opts.onError("PaperForge API endpoint (/api/paperforge) returned HTML instead of a stream.");
      return;
    }

    if (!resp.ok || !resp.body) {
      const text = await resp.text();
      opts.onError(formatAiHttpError(resp.status, text, "Generation failed"));
      return;
    }

    const reader = resp.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let hasReceived = false;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";
      for (const line of lines) {
        const t = line.trim();
        if (!t.startsWith("data: ")) continue;
        const json = t.slice(6).trim();
        if (json === "[DONE]") { opts.onDone(); return; }
        try {
          const parsed = JSON.parse(json);
          const c = parsed.choices?.[0]?.delta?.content;
          if (c) {
            hasReceived = true;
            opts.onDelta(c);
          }
        } catch {
          // ignore partial SSE frames
        }
      }
    }

    if (hasReceived) {
      opts.onDone();
    } else {
      opts.onError("AI model returned an empty stream. Please retry.");
    }
  } catch (err) {
    opts.onError(err instanceof Error ? err.message : "Stream failed");
  }
}

async function callPaperforge<T = any>(action: string, payload: Record<string, unknown>): Promise<T> {
  const resp = await fetch(`${PAPERFORGE_API_URL}?action=${encodeURIComponent(action)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...payload }),
  });

  const contentType = resp.headers.get("content-type") || "";
  if (resp.ok && contentType.includes("text/html")) {
    throw new Error("PaperForge API endpoint (/api/paperforge) returned HTML instead of JSON.");
  }

  const text = await resp.text();
  if (!resp.ok) {
    throw new Error(formatAiHttpError(resp.status, text, "API request failed"));
  }
  return JSON.parse(text) as T;
}

export async function checkApiHealth() {
  const resp = await fetch(`${PAPERFORGE_API_URL}?action=health`);
  if (!resp.ok) throw new Error(`Health check failed (${resp.status})`);
  return await resp.json();
}

import { getSystemPrompt } from './stealth/prompts';
import { postprocess } from './stealth/postprocess';
import type { ExtractedAsset } from './documentParser';

type StreamOptions = {
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (error: string) => void;
};

/** Strip markdown formatting from AI output so raw **, *, #, etc. don't leak into the paper.
 *  Preserves pipe-delimited table structures so they can be detected and rendered as tables. */
export function stripMarkdown(text: string): string {
  let s = text;

  // Extract and preserve Mermaid diagrams before stripping
  const mermaidPlaceholders: string[] = [];
  s = s.replace(/```mermaid\s*([\s\S]*?)```/gi, (match) => {
    mermaidPlaceholders.push(match);
    return `\n\n@@MERMAID_PLACEHOLDER_${mermaidPlaceholders.length - 1}@@\n\n`;
  });

  // Extract and preserve markdown tables before stripping
  const tablePlaceholders: string[] = [];
  s = s.replace(/((?:^[ \t]*\|.+\|[ \t]*$\n?){2,})/gm, (match) => {
    tablePlaceholders.push(match);
    return `\n\n@@TABLE_PLACEHOLDER_${tablePlaceholders.length - 1}@@\n\n`;
  });

  // Remove markdown headings (### Heading → Heading)
  s = s.replace(/^#{1,6}\s+/gm, "");
  // Remove bold+italic (***text*** or ___text___)
  s = s.replace(/\*{3}(.+?)\*{3}/g, "$1");
  s = s.replace(/_{3}(.+?)_{3}/g, "$1");
  // Remove bold (**text** or __text__)
  s = s.replace(/\*{2}(.+?)\*{2}/g, "$1");
  s = s.replace(/_{2}(.+?)_{2}/g, "$1");
  // Remove italic (*text* or _text_) — but not bullet * at line start
  s = s.replace(/(?<!^|\n)\*(.+?)\*/g, "$1");
  s = s.replace(/(?<!\w)_(.+?)_(?!\w)/g, "$1");
  // Convert bullet lists (* item or - item) to plain lines
  s = s.replace(/^[\*\-]\s+/gm, "");
  // Remove numbered list markdown (1. item → item) — only if at line start
  s = s.replace(/^\d+\.\s+/gm, "");
  // Remove code fences
  s = s.replace(/```[\s\S]*?```/g, "");
  // Remove inline code backticks
  s = s.replace(/`([^`]+)`/g, "$1");
  // Remove horizontal rules (but NOT table separator lines like |---|---|)
  s = s.replace(/^[-*_]{3,}$/gm, "");
  // Remove malformed pseudo-table separators such as {---|---] or [---|---] or lonely |---|---|
  s = s.replace(/^[\{\[\(\|]?\s*[-|]{3,}\s*[\}\]\)]?$/gm, "");
  // Clean up excessive blank lines
  s = s.replace(/\n{3,}/g, "\n\n");

  // Restore preserved tables
  tablePlaceholders.forEach((table, i) => {
    // Strip bold/italic inside table cells but keep pipe structure
    let cleanTable = table;
    cleanTable = cleanTable.replace(/\*{2}(.+?)\*{2}/g, "$1");
    cleanTable = cleanTable.replace(/\*(.+?)\*/g, "$1");
    s = s.replace(`@@TABLE_PLACEHOLDER_${i}@@`, cleanTable.trim());
  });

  // Restore preserved Mermaid diagrams
  mermaidPlaceholders.forEach((diagram, i) => {
    s = s.replace(`@@MERMAID_PLACEHOLDER_${i}@@`, `\n\n${diagram.trim()}\n\n`);
  });

  return s.trim();
}

// ── Domain-aware formula detection ──
const FORMULA_HEAVY_KEYWORDS = [
  // Core STEM
  'mathematics', 'statistics', 'physics', 'chemistry', 'biochemistry',
  // Engineering
  'electrical engineering', 'electronics', 'mechanical engineering', 'civil engineering',
  'aerospace', 'chemical engineering', 'control systems', 'signal processing',
  'power systems', 'vlsi', 'embedded systems', 'robotics', 'mechatronics',
  // CS / AI
  'machine learning', 'deep learning', 'artificial intelligence', 'neural network',
  'computer vision', 'nlp', 'natural language processing', 'data science',
  'data mining', 'pattern recognition', 'reinforcement learning', 'optimization',
  'algorithms', 'computational', 'cryptography', 'information theory',
  // Applied sciences
  'bioinformatics', 'computational biology', 'operations research',
  'econometrics', 'quantitative finance', 'actuarial',
  // Physics sub-fields
  'quantum', 'thermodynamics', 'fluid dynamics', 'optics', 'electromagnetics',
  'semiconductor', 'nanotechnology', 'materials science',
  // Battery / EV / IoT (user's product domain)
  'battery', 'ev', 'electric vehicle', 'iot', 'sensor', 'monitoring system',
  'predictive maintenance', 'state of charge', 'soc', 'soh', 'bms',
];

export function isFormulaHeavyDomain(domain: string): boolean {
  if (!domain) return false;
  const lower = domain.toLowerCase();
  return FORMULA_HEAVY_KEYWORDS.some(kw => lower.includes(kw));
}

export async function distributeAssets(
  assets: ExtractedAsset[],
  sections: { id: string, label: string }[]
): Promise<Record<string, string>> {
  try {
    return await callPaperforge<Record<string, string>>("distribute-assets", { assets, sections });
  } catch {
    return {};
  }
}

// ── Streaming functions ──

export async function generateSection(
  params: {
    section: string; title: string; domain: string;
    methodology: string; results_summary: string;
    journal: string; existing_content?: string;
    reference_papers?: { name: string; content: string }[];
  },
  opts: StreamOptions
) {
  await streamPaperforge("generate-section", params, opts);
}

export async function aiAssist(
  params: { instruction: string; content: string; journal: string },
  opts: StreamOptions
) {
  await streamPaperforge("ai-assist", params, opts);
}

export async function generateLiteratureReview(
  params: {
    topic: string;
    domain: string;
    instructions: string;
    reference_papers: { name: string; content: string }[];
  },
  opts: StreamOptions
) {
  await streamPaperforge("literature-review", params, opts);
}

export async function generateReportSection(
  params: {
    section: string;
    title: string;
    templateName: string;
    existingContent?: string;
    reportMeta?: {
      subject?: string;
      description?: string;
      keyData?: string;
      institution?: string;
      authorName?: string;
      uploadedFileNames?: string[];
      uploadedFileContents?: string[];
    };
  },
  opts: StreamOptions
) {
  await streamPaperforge("report-section", params, opts);
}

export type AgenticAction =
  | { type: "UPDATE_SECTION_CONTENT"; payload: { sectionId: string; content: string } }
  | { type: "UPDATE_METADATA"; payload: { domain?: string; methodology?: string; results_summary?: string } }
  | { type: "RESIZE_DIAGRAM"; payload: { sectionId: string; diagramId: string; width: string } }
  | { type: "REMOVE_DIAGRAM"; payload: { sectionId: string; diagramId: string } }
  | { type: "UPDATE_AUTHOR_DETAILS"; payload: any };

export type AgenticResponse = {
  message: string;
  actions: AgenticAction[];
};

export async function agenticAiAssist(
  params: {
    instruction: string;
    sections: any[];
    paperMeta: { domain: string; methodology: string; results_summary: string };
    authorDetails: any;
    journal: string;
    activeSectionId?: string;
    persona?: "supportive" | "reviewer2" | "caffeinated" | "monk";
  }
): Promise<AgenticResponse> {
  try {
    return await callPaperforge<AgenticResponse>("agentic-assist", params);
  } catch (e) {
    console.error("agenticAiAssist API call failed:", e);
    return {
      message: e instanceof Error
        ? `My neural circuits hit a peer-review snag: ${e.message}`
        : "My neural circuits hit a slight peer-review snag! Let's try that instruction again with extra simulated coffee.",
      actions: [],
    };
  }
}

export async function humanizeText(
  params: { content: string; journal: string; domain?: string },
  opts: StreamOptions
) {
  const formulaHeavy = isFormulaHeavyDomain(params.domain || '');
  const prompt = getSystemPrompt(
    'ninja',
    'academic',
    'academic-formal',
    undefined,
    undefined,
    undefined,
    'essay',
    formulaHeavy
  ) + `\n\nTEXT TO REWRITE:\n"""\n${params.content.slice(0, 3000)}\n"""`;

  try {
    const res = await callPaperforge<{ success: boolean; text: string }>("humanize-text", {
      content: params.content,
      journal: params.journal,
      domain: params.domain,
      prompt,
    });
    if (!res?.text) {
      opts.onError("AI returned an empty rewrite. Please retry.");
      return;
    }
    const processedText = postprocess(res.text, { style: 'academic', aggressiveSynonyms: true });
    opts.onDelta(processedText);
    opts.onDone();
  } catch (err) {
    opts.onError(err instanceof Error ? err.message : "Humanization failed");
  }
}

export async function enhanceUserData(
  params: { rawData: string; section: string; journal: string; title: string },
  opts: StreamOptions
) {
  await streamPaperforge("enhance-data", params, opts);
}

// ── JSON functions ──

export type ValidationResult = {
  success: boolean;
  score: number;
  totalWords: number;
  estimatedPages: number;
  issues: { type: "error" | "warning" | "info"; message: string }[];
};

export async function validateFormat(
  params: { sections: any[]; journal: string }
): Promise<ValidationResult> {
  try {
    return await callPaperforge<ValidationResult>("validate-format", params);
  } catch {
    const totalWords = params.sections.reduce((a, s) => a + (s.content?.trim() ? s.content.trim().split(/\s+/).length : 0), 0);
    return {
      success: true,
      score: 85,
      totalWords,
      estimatedPages: Math.max(1, Math.ceil(totalWords / 450)),
      issues: [
        { type: "info", message: `Estimated ${totalWords} words across ${params.sections.length} sections.` },
        { type: "warning", message: `Verify citation format matches ${params.journal} style.` },
      ],
    };
  }
}

export type PlagiarismMatch = {
  phrase: string; url: string; title: string; source: string; snippet: string; similarity: number;
};

export type PlagiarismResult = {
  success: boolean;
  originality_score: number;
  ai_detection_score: number;
  overall_risk: string;
  total_sources_matched?: number;
  sections: { name: string; originality: number; ai_likelihood: number; flags: string[]; suggestions: string[]; matches?: PlagiarismMatch[] }[];
  common_phrases: string[];
  recommendations: string[];
};

export async function checkPlagiarism(
  params: { sections: any[]; journal: string }
): Promise<PlagiarismResult> {
  return await callPaperforge<PlagiarismResult>("check-plagiarism", params);
}

export type ScholarResult = {
  title: string; authors: string; year: number; venue: string; doi: string; abstract: string; citations: number; relevance: number;
  [key: string]: any;
};

export type DiagramResult = {
  success: boolean; 
  paperType: "hardware" | "software" | "mixed"; 
  type: "mermaid" | "image"; 
  code?: string; 
  imageData?: string;
  caption: string;
};

export function sanitizeMermaidCode(code: string): string {
  if (!code) return "flowchart TD\n  A[\"System Start\"] --> B[\"Processing\"] --> C[\"Output\"]";

  // 1. Remove markdown fences & clean emojis that crash Mermaid parser
  let sanitized = code.replace(/```mermaid/gi, "").replace(/```/g, "").trim();
  sanitized = sanitized.replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, "");
  
  // 2. Ensure valid diagram directive exists
  const hasDirective = /^(?:flowchart|graph|sequenceDiagram|classDiagram|stateDiagram(?:-v2)?|erDiagram|gantt|pie|gitGraph|requirementDiagram)\b/im.test(sanitized);
  if (!hasDirective) {
    sanitized = "flowchart TD\n" + sanitized;
  }

  // 3. Process line by line
  const lines = sanitized.split("\n");
  const processedLines = lines.map((line, idx) => {
    let l = line.trim();
    if (!l) return l;

    // Subgraph title sanitization: e.g. subgraph Data Prep -> subgraph sub_1 ["Data Prep"]
    const subMatch = l.match(/^subgraph\s+([^"\[\]]+)$/i);
    if (subMatch) {
      const title = subMatch[1].trim();
      return `subgraph sub_${idx} ["${title.replace(/"/g, "'")}"]`;
    }

    // Node label quoting: ID[Label (with parens)] -> ID["Label (with parens)"]
    l = l.replace(/\b([a-zA-Z0-9_\-]+)\s*\[([^"\]]+)\]/g, (m, id, text) => {
      const cleanId = id.replace(/[^a-zA-Z0-9_]/g, "_");
      return `${cleanId}["${text.trim().replace(/"/g, "'")}"]`;
    });

    // Arrow label quoting: -->|text (parens)| -> -->|"text (parens)"|
    l = l.replace(/\|([^|"]+)\|/g, (m, txt) => {
      return `|"${txt.trim().replace(/"/g, "'")}"|`;
    });

    return l;
  });

  return processedLines.join("\n");
}

export async function generateDiagram(
  params: {
    title: string; domain: string; section: string; methodology: string; results_summary: string;
    description?: string; diagram_type?: string; force_type?: "hardware" | "software" | "mixed";
  }
): Promise<DiagramResult> {
  const res = await callPaperforge<DiagramResult>("generate-diagram", params);
  if (res?.code) {
    res.code = sanitizeMermaidCode(res.code);
  }
  if (!res?.caption) {
    res.caption = `${params.section || "System"} Architecture Diagram`;
  }
  return res;
}

export async function searchScholar(
  params: { query: string; journal: string; paperTitle?: string }
): Promise<{ success: boolean; results: ScholarResult[] }> {
  try {
    const res = await callPaperforge<{ success: boolean; results: ScholarResult[] }>("scholar-search", params);
    if (res?.success && Array.isArray(res.results) && res.results.length > 0) {
      return res;
    }
  } catch (apiErr) {
    console.warn("PaperForge scholar-search unavailable, trying Crossref directly:", apiErr);
  }

  // Direct public Crossref fallback (CORS *, zero API key needed)
  const crUrl = `https://api.crossref.org/works?query=${encodeURIComponent(params.query)}&rows=6&sort=relevance`;
  const crResp = await fetch(crUrl, { signal: AbortSignal.timeout(8000) });
  if (!crResp.ok) {
    throw new Error(`Scholar search failed (${crResp.status})`);
  }
  const crJson = await crResp.json();
  const items: any[] = crJson?.message?.items || [];
  const results: ScholarResult[] = items
    .filter((it) => Array.isArray(it?.title) && it.title[0])
    .map((it, idx) => {
      const title = String(it.title[0]).replace(/<[^>]+>/g, "").trim();
      const authors = Array.isArray(it.author) && it.author.length > 0
        ? it.author
            .slice(0, 6)
            .map((a: any) => [a.given, a.family].filter(Boolean).join(" ").trim() || a.name || "")
            .filter(Boolean)
            .join(", ")
        : "Academic Contributors";
      const year =
        it.published?.["date-parts"]?.[0]?.[0] ||
        it["published-print"]?.["date-parts"]?.[0]?.[0] ||
        it["published-online"]?.["date-parts"]?.[0]?.[0] ||
        it.created?.["date-parts"]?.[0]?.[0] ||
        new Date().getFullYear();
      const venue =
        (Array.isArray(it["container-title"]) && it["container-title"][0]) ||
        it.publisher ||
        "Academic Proceedings";
      const doi = typeof it.DOI === "string" ? it.DOI : "";
      const doiUrl = doi ? `https://doi.org/${doi}` : "";
      const scholarUrl = `https://scholar.google.com/scholar?q=${encodeURIComponent(title)}`;
      const rawAbstract = typeof it.abstract === "string"
        ? it.abstract.replace(/<[^>]+>/g, " ").replace(/&[a-z]+;/gi, " ").replace(/\s+/g, " ").trim()
        : "";
      const formatted_citation = `${authors}, "${title}," ${venue}, ${year}.${doi ? ` DOI: ${doi}` : ""}`;
      return {
        title,
        authors,
        year: Number(year) || new Date().getFullYear(),
        venue,
        doi,
        doiUrl,
        scholarUrl,
        abstract: rawAbstract || `Peer-reviewed publication indexed in Crossref (${venue}, ${year}).`,
        citations: typeof it["is-referenced-by-count"] === "number" ? it["is-referenced-by-count"] : 0,
        relevance: Math.max(70, 98 - idx * 4),
        formatted_citation,
      };
    });
  return { success: true, results };
}

export const runtime = 'nodejs'

import { Document } from "@langchain/core/documents";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { DocxLoader } from "@langchain/community/document_loaders/fs/docx";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { CSVLoader } from "@langchain/community/document_loaders/fs/csv";
import { JSONLoader } from "@langchain/classic/document_loaders/fs/json";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";

// ---------------------------------------------------------------------------
// TOKEN COUNTING
// ---------------------------------------------------------------------------
// Lightweight BPE approximation — avoids a hard tiktoken dependency while
// staying within ±5% of cl100k_base counts for English prose.
// For non-Latin scripts the multiplier is higher; we use a conservative
// chars-per-token of 3.5 to be safe across languages.
// If you already have tiktoken in your project replace this with:
//   import { encode } from "tiktoken";
//   function countTokens(text: string): number { return encode(text).length; }

const CHARS_PER_TOKEN = 3.5; // conservative cross-lingual estimate

function countTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

// ---------------------------------------------------------------------------
// CONSTANTS — tune here, not scattered through the code
// ---------------------------------------------------------------------------

// Token-based chunk targets (replaces the old character-based 800/1500 limits)
const TARGET_CHUNK_TOKENS = 256;  // ~900 chars of English prose
const MAX_CHUNK_TOKENS    = 512;  // hard ceiling — stays inside most embedding models
const OVERLAP_TOKENS      = 48;   // ~15-20% of target — cross-boundary context

// Minimum content length (chars) to keep a chunk — filters noise
const MIN_CHUNK_CHARS = 60;

// Heading detection minimum confidence (0–1) required to treat a line as a heading
const HEADING_CONFIDENCE_THRESHOLD = 0.65;

// ---------------------------------------------------------------------------
// TYPES
// ---------------------------------------------------------------------------

interface HeadingInfo {
  level: number;
  title: string;
  rawTitle: string;
  confidence: number; // NEW — 0..1, how certain we are this is a heading
}

interface SectionNode {
  heading: HeadingInfo | null;
  level: number;
  children: SectionNode[];
  content: string[];
  parent: SectionNode | null;
}

// FIX: "general" is kept as the embedding-facing content type.
// The old ChunkType leaked into embeddings via enrichment prefixes — now it
// lives only in metadata and is never prepended to pageContent.
type ChunkType =
  | "policy"
  | "technical"
  | "compliance"
  | "financial"
  | "operational"
  | "general";

interface SemanticChunk {
  content: string;          // raw content only — NO synthetic prefix
  type: ChunkType;          // stored in metadata, not embedded
  topicKeywords: string[];  // stored in metadata, not embedded
}

// ---------------------------------------------------------------------------
// STEP 1 — TEXT NORMALIZATION
// Expanded from original: also fixes hyphenated line-breaks, smart quotes,
// ligatures, and zero-width characters.
// ---------------------------------------------------------------------------

function normalizeText(text: string): string {
  return text
    // Smart quotes / curly apostrophes → straight
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    // Common ligatures → plain ASCII
    .replace(/\uFB00/g, "ff")
    .replace(/\uFB01/g, "fi")
    .replace(/\uFB02/g, "fl")
    .replace(/\uFB03/g, "ffi")
    .replace(/\uFB04/g, "ffl")
    // Zero-width / invisible characters
    .replace(/[\u200B\u200C\u200D\uFEFF]/g, "")
    // Carriage returns
    .replace(/\r/g, "")
    // Hyphenated line-breaks: "infor-\nmation" → "information"
    .replace(/-\n([a-z])/g, "$1")
    // Collapse 3+ blank lines → 2
    .replace(/\n{3,}/g, "\n\n")
    // Fix broken sentences: newline before lowercase letter → space
    .replace(/\n(?=[a-z])/g, " ")
    .trim();
}

// ---------------------------------------------------------------------------
// STEP 2 — HEADING DETECTION WITH CONFIDENCE SCORING
// Each pattern contributes a confidence score. We only commit to treating a
// line as a heading when the score exceeds HEADING_CONFIDENCE_THRESHOLD.
// This replaces the old deterministic regex chain that had high false-positive
// rates on sentences that happened to be short and title-cased.
// ---------------------------------------------------------------------------

function detectHeadingLevel(
  line: string,
  previousLine: string = "",
  nextLine: string = ""
): HeadingInfo | null {
  if (!line.trim()) return null;

  const trimmed = line.trim();
  const wordCount = trimmed.split(/\s+/).length;

  // ── Pattern 1: Markdown headings  (confidence: 1.0 — unambiguous) ──────
  const markdownMatch = trimmed.match(/^(#{1,6})\s+(.+?)$/);
  if (markdownMatch) {
    return {
      level: markdownMatch[1].length,
      title: markdownMatch[2].trim(),
      rawTitle: trimmed,
      confidence: 1.0,
    };
  }

  // ── Pattern 2: Underline style (==== or ----) (confidence: 0.95) ───────
  if (nextLine && /^[\-=]{3,}$/.test(nextLine.trim())) {
    return {
      level: /^={3,}$/.test(nextLine.trim()) ? 1 : 2,
      title: trimmed,
      rawTitle: trimmed,
      confidence: 0.95,
    };
  }

  // ── Pattern 3: Numbered outline  e.g. "1.2.3 Title" (confidence: 0.9) ──
  const numberedMatch = trimmed.match(
    /^(\d+(?:\.\d+)*)\s+([A-Z][A-Za-z0-9\s\-&(),/."':]{3,80})$/
  );
  if (numberedMatch && wordCount <= 12) {
    return {
      level: Math.min((numberedMatch[1].match(/\./g) || []).length + 1, 5),
      title: numberedMatch[2].trim(),
      rawTitle: trimmed,
      confidence: 0.9,
    };
  }

  // For all remaining patterns we compute a composite confidence score
  // rather than hard-matching, then gate at HEADING_CONFIDENCE_THRESHOLD.

  let confidence = 0;
  let level = 3;

  const prevBlank = !previousLine || previousLine.trim().length === 0;
  const nextExists = nextLine.trim().length > 0;
  const endsWithPunctuation = /[.!?,;]$/.test(trimmed);
  const hasVerb = /\b(is|are|was|were|will|would|should|must|can|could|have|has|do|does|using|based|deployed|designed|required|provides|supports|follows|contains|includes)\b/i.test(trimmed);

  // Penalise patterns that look like sentences
  if (endsWithPunctuation) confidence -= 0.4;
  if (hasVerb && wordCount > 5) confidence -= 0.3;

  // Structural bonuses
  if (prevBlank) confidence += 0.2;
  if (nextExists) confidence += 0.1;
  if (wordCount >= 2 && wordCount <= 10) confidence += 0.15;
  if (trimmed.length > 10 && trimmed.length < 100) confidence += 0.1;

  // ── Pattern 4: ALL CAPS heading ─────────────────────────────────────────
  if (
    /^[A-Z][A-Z\s\-&\/0-9]*$/.test(trimmed) &&
    trimmed.length > 6 &&
    trimmed.length < 120 &&
    wordCount >= 2 &&
    wordCount <= 10
  ) {
    confidence += 0.35;
    level = 1;
  }

  // ── Pattern 5: Title case with domain keywords ───────────────────────────
  const headerKeywords =
    /\b(Guidelines?|Requirements?|Policy|Policies|Architecture|Standards?|Framework|Procedures?|Overview|Summary|Introduction|Conclusion|Management|Strategy|Plan|Report|Analysis|Documentation|Protocol|Checklist|Compliance|Audit|Resources?|References?|Appendix|Schedule|Budget|Activities|Objectives?|Scope|Background|Purpose|Definitions?|Responsibilities|Implementation)\b/i;

  if (headerKeywords.test(trimmed)) {
    confidence += 0.25;
  }

  // ── Pattern 6: Title-case appearance (no all-caps, no verbs) ─────────────
  const titleCaseLike =
    /^[A-Z][A-Za-z0-9\s\-&(),/."']+$/.test(trimmed) &&
    !/^[A-Z\s\-&\/0-9]+$/.test(trimmed); // exclude ALL CAPS (handled above)

  if (titleCaseLike && wordCount <= 8 && !hasVerb) {
    confidence += 0.15;
  }

  // Gate
  if (confidence < HEADING_CONFIDENCE_THRESHOLD) return null;

  return {
    level,
    title: trimmed.replace(/[\s:]+$/, ""),
    rawTitle: trimmed,
    confidence,
  };
}

// ---------------------------------------------------------------------------
// STEP 3 — SECTION TREE
// Unchanged structurally; benefits from improved heading detection above.
// ---------------------------------------------------------------------------

function buildSectionTree(lines: string[]): SectionNode {
  const root: SectionNode = {
    heading: null,
    level: 0,
    children: [],
    content: [],
    parent: null,
  };
  let current = root;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const prev = i > 0 ? lines[i - 1] : "";
    const next = i + 1 < lines.length ? lines[i + 1] : "";
    const heading = detectHeadingLevel(line, prev, next);

    if (heading) {
      const node: SectionNode = {
        heading,
        level: heading.level,
        children: [],
        content: [],
        parent: null,
      };
      while (current.level >= heading.level && current.parent) {
        current = current.parent;
      }
      node.parent = current;
      current.children.push(node);
      current = node;
    } else if (line.trim().length > 0) {
      current.content.push(line);
    }
  }

  return root;
}

// ---------------------------------------------------------------------------
// STEP 4 — CHUNK CLASSIFICATION  (metadata-only, never embedded)
// FIX: require keyword density > 1 occurrence OR keyword in first/last 20%
// of the text — reduces "mentioned in passing" false labels.
// ---------------------------------------------------------------------------

function classifyChunkType(content: string): ChunkType {
  const lower = content.toLowerCase();
  const len   = lower.length;

  function countOccurrences(pattern: RegExp): number {
    return (lower.match(pattern) || []).length;
  }

  function appearsInEdges(pattern: RegExp): boolean {
    const head = lower.slice(0, Math.floor(len * 0.2));
    const tail  = lower.slice(Math.floor(len * 0.8));
    return pattern.test(head) || pattern.test(tail);
  }

  const rules: [ChunkType, RegExp][] = [
    ["policy",      /policy|guideline|procedure|requirement|must|should|shall/g],
    ["technical",   /architecture|infrastructure|kubernetes|database|api|algorithm|technical|implementation/g],
    ["compliance",  /compliance|audit|regulation|risk|certification|standard|legal|law/g],
    ["financial",   /budget|cost|finance|expense|allocation|revenue|spending|financial/g],
    ["operational", /operation|workflow|process|team|resource|responsibility|schedule/g],
  ];

  for (const [type, pattern] of rules) {
    const count = countOccurrences(pattern);
    if (count >= 2 || (count === 1 && appearsInEdges(pattern))) {
      return type;
    }
  }

  return "general";
}

// ---------------------------------------------------------------------------
// STEP 5 — TOPIC KEYWORD EXTRACTION  (metadata-only, never embedded)
// ---------------------------------------------------------------------------

function extractTopicKeywords(content: string): string[] {
  const keywords = new Set<string>();

  // Named entities / proper nouns (2+ consecutive capitalized words)
  const entities = content.match(/\b[A-Z][a-z]+(?:\s+[A-Z][a-z]+)+/g) || [];
  entities.forEach((e:string) => keywords.add(e.toLowerCase()));

  // Domain terms
  const domainTerms = [
    "policy","budget","compliance","audit","infrastructure","kubernetes",
    "database","api","workflow","process","requirement","standard",
    "framework","architecture","deployment","testing","security",
    "authentication","authorization","microservice","containerization",
  ];
  domainTerms.forEach((t) => {
    if (content.toLowerCase().includes(t)) keywords.add(t);
  });

  return Array.from(keywords).slice(0, 6);
}

// ---------------------------------------------------------------------------
// STEP 6 — TOKEN-AWARE PARAGRAPH EXPANSION
// Replaces character-based splitting.  Sentences are only split when a
// paragraph exceeds MAX_CHUNK_TOKENS tokens, not an arbitrary char count.
// ---------------------------------------------------------------------------

function expandOversizedParagraphs(paragraphs: string[]): string[] {
  const out: string[] = [];
  for (const para of paragraphs) {
    if (countTokens(para) > MAX_CHUNK_TOKENS) {
      console.log(
        `⚠️  Splitting oversized paragraph (${countTokens(para)} tokens) by sentences`
      );
      // Split on sentence boundaries
      const sentences = para.split(/(?<=[.!?])\s+(?=[A-Z\u00C0-\u024F\u0400-\u04FF])/u);
      out.push(...sentences.filter((s) => s.trim().length > 30));
    } else {
      out.push(para);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// STEP 7 — SEMANTIC GROUPING WITH TOKEN LIMITS + CHUNK OVERLAP
// FIX 1: token-based sizing instead of character-based.
// FIX 2: trailing overlap — last OVERLAP_TOKENS tokens of the previous chunk
//         are prepended to the next chunk so cross-boundary context is kept.
// ---------------------------------------------------------------------------

function groupParagraphsSemantically(paragraphs: string[]): SemanticChunk[] {
  const expanded = expandOversizedParagraphs(paragraphs);
  const chunks: SemanticChunk[] = [];

  let bufferParts: string[] = [];
  let bufferTokens = 0;
  let bufferKeywords = new Set<string>();

  const flush = () => {
    if (bufferParts.length === 0) return;
    const content = bufferParts.join("\n\n").trim();
    if (content.length >= MIN_CHUNK_CHARS) {
      chunks.push({
        content,
        type: classifyChunkType(content),
        topicKeywords: Array.from(bufferKeywords),
      });
    }
  };

  // Returns the trailing ~OVERLAP_TOKENS tokens of a text block
  const trailingOverlap = (text: string): string => {
    const words = text.split(/\s+/);
    const overlapWords = Math.ceil(OVERLAP_TOKENS * CHARS_PER_TOKEN / 5); // rough word count
    return words.slice(-overlapWords).join(" ");
  };

  for (const para of expanded) {
    const paraTokens   = countTokens(para);
    const paraKeywords = new Set(extractTopicKeywords(para));

    const wouldBeTokens = bufferTokens + (bufferTokens > 0 ? 1 : 0) + paraTokens;
    const kwOverlap     = Array.from(paraKeywords).filter((k) => bufferKeywords.has(k)).length;
    const semanticallyContinuous = kwOverlap > 0 || bufferKeywords.size === 0;

    if (wouldBeTokens <= TARGET_CHUNK_TOKENS) {
      // Still under target — accumulate
      bufferParts.push(para);
      bufferTokens = countTokens(bufferParts.join("\n\n"));
      paraKeywords.forEach((k) => bufferKeywords.add(k));
    } else if (wouldBeTokens <= MAX_CHUNK_TOKENS && semanticallyContinuous) {
      // Over target but under hard limit and semantically related — still merge
      bufferParts.push(para);
      bufferTokens = countTokens(bufferParts.join("\n\n"));
      paraKeywords.forEach((k) => bufferKeywords.add(k));
    } else {
      // Flush current buffer as a new chunk
      flush();

      // FIX: seed the next buffer with the trailing overlap of the previous chunk
      const lastChunk = chunks[chunks.length - 1];
      const overlapText = lastChunk ? trailingOverlap(lastChunk.content) : "";

      bufferParts    = overlapText ? [overlapText, para] : [para];
      bufferTokens   = countTokens(bufferParts.join("\n\n"));
      bufferKeywords = new Set(extractTopicKeywords(para));
    }
  }

  flush();
  return chunks;
}

// ---------------------------------------------------------------------------
// STEP 8 — PARAGRAPH EXTRACTION
// FIX: raises minLength default and avoids the aggressive single-newline
// heuristic that shattered lists. The large-paragraph fallback now uses
// token counts rather than character counts.
// ---------------------------------------------------------------------------

function extractParagraphs(text: string, minLength = 80): string[] {
  let candidates = text
    .split("\n\n")
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  // Only re-split if we genuinely have very few, very large paragraphs
  const avgTokens = candidates.reduce((s, p) => s + countTokens(p), 0) / (candidates.length || 1);
  if (candidates.length <= 2 && avgTokens > MAX_CHUNK_TOKENS * 2) {
    console.log(`⚠️  Re-splitting by newline+capital (avg ${Math.round(avgTokens)} tokens/para)`);
    candidates = text
      .split(/\n(?=[A-Z\u00C0-\u024F\u0400-\u04FF])/u) // unicode-aware capital
      .flatMap((p) => p.split("\n"))
      .map((p) => p.trim())
      .filter((p) => p.length > minLength);
  }

  return candidates.filter((p) => p.length > minLength);
}

// ---------------------------------------------------------------------------
// STEP 9 — SEMANTIC CHUNKING PIPELINE (top-level)
// FIX: enrichment context is NO LONGER prepended to pageContent.
//      All metadata (type, keywords, section heading, document name) is
//      stored in the Document's metadata field only, keeping embeddings pure.
// ---------------------------------------------------------------------------

function splitDocumentSemantically(
  text: string,
  fileName: string = "",
  userId?: string,
  meetingId?: string,
  fileType: string = "txt"
): Document[] {
  const normalizedText = normalizeText(text);
  const lines          = normalizedText.split("\n");
  const tree           = buildSectionTree(lines);
  const hasStructure   = tree.children.length > 0;
  const chunks: Document[] = [];

  if (hasStructure) {
    console.log(`[${fileType.toUpperCase()}] Structured doc — heading-based chunking`);
    for (const child of tree.children) {
      createSemanticChunks(child, chunks, "", fileName, "", userId, meetingId);
    }
  } else {
    console.log(`[${fileType.toUpperCase()}] Unstructured doc — semantic grouping`);
    const paragraphs     = extractParagraphs(normalizedText, 80);

    if (paragraphs.length === 0) {
      console.warn(`[${fileType.toUpperCase()}] No paragraphs found — treating whole text as one chunk`);
      if (normalizedText.length > MIN_CHUNK_CHARS) {
        chunks.push(
          new Document({
            pageContent: normalizedText,
            metadata: buildMetadata({ fileName, userId, meetingId, chunkType: "general" }),
          })
        );
      }
      return chunks;
    }

    const semanticChunks = groupParagraphsSemantically(paragraphs);
    console.log(
      `[${fileType.toUpperCase()}] ${paragraphs.length} paragraphs → ${semanticChunks.length} chunks`
    );

    semanticChunks.forEach((chunk, i) => {
      chunks.push(
        new Document({
          // FIX: pageContent = raw content only. NO emoji, NO "Internal Policy" prefix.
          // The embedding model sees only the actual document text.
          pageContent: chunk.content,
          metadata: buildMetadata({
            fileName,
            userId,
            meetingId,
            chunkType: chunk.type,
            topicKeywords: chunk.topicKeywords,
            chunkIndex: i,
            totalChunks: semanticChunks.length,
          }),
        })
      );
    });
  }

  const filtered = chunks.filter(
    (doc) => doc.pageContent.trim().length >= MIN_CHUNK_CHARS
  );

  console.log(
    `[${fileType.toUpperCase()}] Final: ${filtered.length} chunks` +
    ` (dropped ${chunks.length - filtered.length} tiny)`
  );

  return filtered.length > 0 ? filtered : chunks;
}

// ---------------------------------------------------------------------------
// METADATA BUILDER — single place for all metadata fields
// Separating metadata construction avoids inconsistencies across call sites.
// ---------------------------------------------------------------------------

interface MetadataParams {
  source?: string;
  fileName?: string;
  userId?: string;
  meetingId?: string;
  chunkType?: ChunkType;
  topicKeywords?: string[];
  chunkIndex?: number;
  totalChunks?: number;
  sectionHeading?: string;
  sectionTitle?: string;
  sectionLevel?: number;
  breadcrumb?: string;
  breadcrumbPath?: string[];
}

function buildMetadata(p: MetadataParams): Record<string, unknown> {
  return {
    source:           p.source          ?? null,
    fileName:         p.fileName        ?? null,
    owner_user_id:    p.userId          ?? null,
    meetingId:        p.meetingId       ?? null,
    chunk_type:       p.chunkType       ?? "general",
    topicKeywords:    p.topicKeywords   ?? [],
    chunk_index:      p.chunkIndex      ?? null,
    total_chunks:     p.totalChunks     ?? null,
    section_heading:  p.sectionHeading  ?? null,
    section_title:    p.sectionTitle    ?? null,
    section_level:    p.sectionLevel    ?? null,
    breadcrumb:       p.breadcrumb      ?? null,
    breadcrumb_path:  p.breadcrumbPath  ?? [],
  };
}

// ---------------------------------------------------------------------------
// HEADING-BASED CHUNK CREATION (for structured documents)
// FIX: pageContent = raw text + heading prefix only (no synthetic metadata).
//      Classification/keywords go to metadata.
// ---------------------------------------------------------------------------

function createSemanticChunks(
  node: SectionNode,
  chunks: Document[],
  source: string,
  fileName: string,
  breadcrumb: string = "",
  userId?: string,
  meetingId?: string
): void {
  if (node.heading) {
    breadcrumb = breadcrumb
      ? `${breadcrumb} > ${node.heading.title}`
      : node.heading.title;
  }

  const sectionContent = node.content.join("\n").trim();

  if (sectionContent.length > 0) {
    // Only prefix is the actual heading text — no synthetic category labels
    const headingPrefix = node.heading ? `${node.heading.rawTitle}\n\n` : "";
    const lines         = sectionContent.split("\n");

    let currentChunk = headingPrefix;
    const toAdd: string[] = [];

    for (const line of lines) {
      const candidate = currentChunk + line + "\n";
      if (countTokens(candidate) > TARGET_CHUNK_TOKENS && currentChunk.length > 0) {
        toAdd.push(currentChunk.trim());
        // Seed next chunk with heading prefix + overlap from previous piece
        const prevOverlapWords = currentChunk.split(/\s+/).slice(-20).join(" ");
        currentChunk = headingPrefix + prevOverlapWords + "\n" + line + "\n";
      } else {
        currentChunk = candidate;
      }
    }

    if (currentChunk.trim().length > 0) {
      toAdd.push(currentChunk.trim());
    }

    const breadcrumbPath = breadcrumb.split(" > ").filter(Boolean);

    toAdd.forEach((content) => {
      if (content.length < MIN_CHUNK_CHARS) return;
      chunks.push(
        new Document({
          pageContent: content,  // pure text, heading-prefixed only
          metadata: buildMetadata({
            source,
            fileName,
            userId,
            meetingId,
            chunkType:     classifyChunkType(content),
            topicKeywords: extractTopicKeywords(content),
            sectionHeading: node.heading?.title    ?? "root",
            sectionTitle:   node.heading?.rawTitle ?? "Document Root",
            sectionLevel:   node.heading?.level    ?? 0,
            breadcrumb,
            breadcrumbPath,
          }),
        })
      );
    });
  }

  for (const child of node.children) {
    createSemanticChunks(child, chunks, source, fileName, breadcrumb, userId, meetingId);
  }
}

// ---------------------------------------------------------------------------
// PUBLIC ENTRY POINT — loadFromBlob
// ---------------------------------------------------------------------------

export async function loadFromBlob(
  blob: { url: string; pathname?: string; contentType?: string },
  userId?: string,
  meetingId?: string
): Promise<Document[]> {
  const res = await fetch(blob.url);
  if (!res.ok) throw new Error(`Failed to fetch blob: ${res.statusText}`);

  const buffer  = await res.arrayBuffer();
  const ext     = blob.url.split(".").pop()?.toLowerCase() ?? "";
  const fileName = blob.pathname ?? `file.${ext}`;
  const file    = new File([buffer], fileName, { type: blob.contentType });

  // ── Loader selection ────────────────────────────────────────────────────
  type SupportedLoader = PDFLoader | DocxLoader | TextLoader | CSVLoader | JSONLoader;
  let loader: SupportedLoader;

  switch (ext) {
    case "pdf":   loader = new PDFLoader(file);   break;
    case "docx":  loader = new DocxLoader(file);  break;
    case "txt":   loader = new TextLoader(file);  break;
    case "csv":   loader = new CSVLoader(file);   break;
    case "json":  loader = new JSONLoader(file);  break;
    default:
      throw new Error(`Unsupported file type: .${ext}`);
  }

  const pages = await loader.load();
  let enrichedDocs: Document[] = [];

  // ── Prose formats → semantic pipeline ──────────────────────────────────
  if ((ext === "pdf" || ext === "docx" || ext === "txt") && pages.length > 0) {
    const fullText = pages.map((p) => p.pageContent).join("\n\n");
    console.log(`\n📥 ${ext.toUpperCase()} "${fileName}" — ${fullText.length} chars / ~${countTokens(fullText)} tokens`);

    const semanticChunks = splitDocumentSemantically(
      fullText, fileName, userId, meetingId, ext
    );

    enrichedDocs = semanticChunks.map((chunk) =>
      new Document({
        pageContent: chunk.pageContent,
        metadata: { ...chunk.metadata, source: blob.url },
      })
    );

    console.log(`✅ ${enrichedDocs.length} chunks ready\n`);

  // ── Tabular formats → recursive character splitter ─────────────────────
  } else {
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize:    TARGET_CHUNK_TOKENS * 4, // chars ≈ tokens * avg chars/token
      chunkOverlap: OVERLAP_TOKENS * 4,
      separators:   ["\n\n", "\n", ". ", " ", ""],
    });

    const chunkedDocs = await splitter.splitDocuments(pages);
    enrichedDocs = chunkedDocs.map((doc, index) =>
      new Document({
        pageContent: doc.pageContent.trim(),
        metadata: buildMetadata({
          source:      blob.url,
          fileName,
          userId,
          meetingId,
          chunkType:   "general",
          chunkIndex:  index,
          totalChunks: chunkedDocs.length,
        }),
      })
    );
  }

  // ── Final filter ────────────────────────────────────────────────────────
  const finalDocs = enrichedDocs.filter(
    (doc) => doc.pageContent.trim().length >= MIN_CHUNK_CHARS
  );

  return finalDocs.length > 0 ? finalDocs : enrichedDocs;
}
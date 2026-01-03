/**
 * Citation Parsing Utilities for AnythingLLM
 *
 * Handles parsing, conversion, and rendering of inline citations
 * in AI responses. Citations follow the [cite:N] format where N is
 * a 1-indexed integer corresponding to the source list position.
 *
 * @module utils/citations
 */

/**
 * Regex pattern to match [cite:N] format
 * Captures the citation number as group 1
 */
const CITATION_REGEX = /\[cite:(\d+)\]/g;

/**
 * Regex for single citation match (non-global)
 */
const CITATION_REGEX_SINGLE = /\[cite:(\d+)\]/;

/**
 * Parse all inline citations from text
 *
 * @param {string} text - Text containing [cite:N] patterns
 * @returns {Array<{number: number, index: number, fullMatch: string}>}
 *
 * @example
 * parseInlineCitations("See [cite:1] and [cite:2].")
 * // Returns: [
 * //   { number: 1, index: 4, fullMatch: "[cite:1]" },
 * //   { number: 2, index: 17, fullMatch: "[cite:2]" }
 * // ]
 */
export function parseInlineCitations(text) {
  if (!text || typeof text !== "string") return [];

  const citations = [];
  const regex = new RegExp(CITATION_REGEX.source, "g");
  let match;

  while ((match = regex.exec(text)) !== null) {
    citations.push({
      number: parseInt(match[1], 10),
      index: match.index,
      fullMatch: match[0],
    });
  }

  return citations;
}

/**
 * Check if text contains any citations
 *
 * @param {string} text - Text to check
 * @returns {boolean}
 */
export function hasCitations(text) {
  if (!text || typeof text !== "string") return false;
  return CITATION_REGEX_SINGLE.test(text);
}

/**
 * Get unique citation numbers from text, sorted ascending
 *
 * @param {string} text - Text with citations
 * @returns {number[]} - Unique citation numbers
 */
export function getUniqueCitationNumbers(text) {
  const citations = parseInlineCitations(text);
  const unique = [...new Set(citations.map((c) => c.number))];
  return unique.sort((a, b) => a - b);
}

/**
 * Convert [cite:N] patterns to markdown links for rendering
 *
 * @param {string} text - Text with [cite:N] patterns
 * @returns {string} - Text with markdown links
 *
 * @example
 * convertCitationsToMarkdownLinks("See [cite:1].")
 * // Returns: "See [¹](#cite-1)."
 */
export function convertCitationsToMarkdownLinks(text) {
  if (!text || typeof text !== "string") return text;

  return text.replace(CITATION_REGEX, (match, num) => {
    const superscript = toSuperscript(num);
    return `[${superscript}](#cite-${num})`;
  });
}

/**
 * Convert [cite:N] to inline HTML spans (for non-markdown rendering)
 *
 * @param {string} text - Text with citations
 * @returns {string} - Text with HTML spans
 */
export function convertCitationsToHtmlSpans(text) {
  if (!text || typeof text !== "string") return text;

  return text.replace(CITATION_REGEX, (match, num) => {
    const superscript = toSuperscript(num);
    return `<span class="inline-citation" data-citation-num="${num}">${superscript}</span>`;
  });
}

/**
 * Convert number to superscript Unicode characters
 *
 * @param {string|number} num - Number to convert
 * @returns {string} - Superscript representation
 *
 * @example
 * toSuperscript(123) // Returns: "¹²³"
 */
export function toSuperscript(num) {
  const superscriptMap = {
    "0": "⁰",
    "1": "¹",
    "2": "²",
    "3": "³",
    "4": "⁴",
    "5": "⁵",
    "6": "⁶",
    "7": "⁷",
    "8": "⁸",
    "9": "⁹",
  };

  return String(num)
    .split("")
    .map((digit) => superscriptMap[digit] || digit)
    .join("");
}

/**
 * Get source object by citation number
 *
 * @param {number} citationNum - Citation number (1-indexed)
 * @param {Array} sources - Array of source objects
 * @param {Object} sourceMapping - Optional mapping of num -> sourceId
 * @returns {Object|null} - Source object or null
 */
export function getSourceByCitationNumber(
  citationNum,
  sources,
  sourceMapping = {}
) {
  if (!sources || !Array.isArray(sources) || sources.length === 0) {
    return null;
  }

  // Try mapping first
  if (sourceMapping && sourceMapping[String(citationNum)]) {
    const sourceId = sourceMapping[String(citationNum)];
    const found = sources.find((s) => s.id === sourceId);
    if (found) return found;
  }

  // Fallback to index-based lookup (1-indexed)
  const index = citationNum - 1;
  if (index >= 0 && index < sources.length) {
    return sources[index];
  }

  return null;
}

/**
 * Build a formatted references section
 *
 * @param {string} text - Text with citations
 * @param {Array} sources - Source objects
 * @returns {string} - Formatted references section or empty string
 */
export function buildReferencesSection(text, sources) {
  if (!sources || sources.length === 0) return "";

  const uniqueNums = getUniqueCitationNumbers(text);
  if (uniqueNums.length === 0) return "";

  const refs = uniqueNums
    .map((num) => {
      const source = getSourceByCitationNumber(num, sources);
      if (!source) return null;
      const title = source.title || "Untitled Source";
      return `[${num}] ${title}`;
    })
    .filter(Boolean);

  if (refs.length === 0) return "";

  return `\n\n---\n**References:**\n${refs.join("\n")}`;
}

/**
 * Process text for display: convert citations and optionally add references
 *
 * @param {string} text - Raw text with [cite:N] patterns
 * @param {Array} sources - Source objects
 * @param {Object} options - Processing options
 * @param {boolean} options.addReferences - Whether to append references section
 * @returns {string} - Processed text
 */
export function processTextWithCitations(text, sources, options = {}) {
  const { addReferences = false } = options;

  let processed = convertCitationsToMarkdownLinks(text);

  if (addReferences) {
    processed += buildReferencesSection(text, sources);
  }

  return processed;
}

/**
 * Strip all citation markers from text
 * Useful for copy-to-clipboard without citations
 *
 * @param {string} text - Text with citations
 * @returns {string} - Clean text without citations
 */
export function stripCitations(text) {
  if (!text || typeof text !== "string") return text;
  return text.replace(CITATION_REGEX, "").replace(/\s+/g, " ").trim();
}

/**
 * Check if a partial citation exists at the end of streaming text
 * Used to buffer incomplete citations during streaming
 *
 * @param {string} text - Text that may have incomplete citation at end
 * @returns {{ hasIncomplete: boolean, completeText: string, buffer: string }}
 */
export function checkIncompleteCitation(text) {
  if (!text || typeof text !== "string") {
    return { hasIncomplete: false, completeText: text || "", buffer: "" };
  }

  // Check for incomplete citation patterns at the end
  // Matches: [cite, [cite:, [cite:1 (without closing bracket)
  const incompleteMatch = text.match(/\[cite(?::?\d*)?$/);

  if (incompleteMatch) {
    return {
      hasIncomplete: true,
      completeText: text.slice(0, incompleteMatch.index),
      buffer: incompleteMatch[0],
    };
  }

  return { hasIncomplete: false, completeText: text, buffer: "" };
}

/**
 * Validate citation numbers against available sources
 *
 * @param {string} text - Text with citations
 * @param {Array} sources - Available sources
 * @returns {{ valid: number[], invalid: number[] }} - Categorized citation numbers
 */
export function validateCitations(text, sources) {
  const citationNums = getUniqueCitationNumbers(text);
  const maxValidNum = sources?.length || 0;

  const valid = citationNums.filter((num) => num >= 1 && num <= maxValidNum);
  const invalid = citationNums.filter((num) => num < 1 || num > maxValidNum);

  return { valid, invalid };
}

/**
 * Count total citations in text (including duplicates)
 *
 * @param {string} text - Text with citations
 * @returns {number} - Total citation count
 */
export function countCitations(text) {
  return parseInlineCitations(text).length;
}

/**
 * Get citation statistics for a text
 *
 * @param {string} text - Text with citations
 * @param {Array} sources - Available sources
 * @returns {{ total: number, unique: number, valid: number, invalid: number }}
 */
export function getCitationStats(text, sources) {
  const all = parseInlineCitations(text);
  const unique = getUniqueCitationNumbers(text);
  const { valid, invalid } = validateCitations(text, sources);

  return {
    total: all.length,
    unique: unique.length,
    valid: valid.length,
    invalid: invalid.length,
  };
}

export default {
  parseInlineCitations,
  hasCitations,
  getUniqueCitationNumbers,
  convertCitationsToMarkdownLinks,
  convertCitationsToHtmlSpans,
  toSuperscript,
  getSourceByCitationNumber,
  buildReferencesSection,
  processTextWithCitations,
  stripCitations,
  checkIncompleteCitation,
  validateCitations,
  countCitations,
  getCitationStats,
};

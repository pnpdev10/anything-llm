/**
 * Markdown-it Citation Plugin
 *
 * Converts [cite:N] patterns in text to clickable citation links.
 * These links use data attributes for event delegation handling.
 *
 * Input:  "The system uses JWT [cite:1] for authentication."
 * Output: "The system uses JWT <a href='#cite-1' class='inline-citation' data-citation='1'>¹</a> for authentication."
 */

/**
 * Superscript character mapping for citation numbers
 */
const SUPERSCRIPT_MAP = {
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

/**
 * Convert number to superscript Unicode characters
 * @param {string|number} num - Number to convert
 * @returns {string} - Superscript representation
 */
function toSuperscript(num) {
  return String(num)
    .split("")
    .map((digit) => SUPERSCRIPT_MAP[digit] || digit)
    .join("");
}

/**
 * Citation regex pattern
 * Matches [cite:N] where N is one or more digits
 */
const CITATION_PATTERN = /\[cite:(\d+)\]/g;

/**
 * Markdown-it plugin for inline citations
 *
 * This plugin adds a custom rule to the core parser that finds and replaces
 * [cite:N] patterns with HTML anchor elements containing data attributes.
 *
 * @param {Object} md - markdown-it instance
 * @param {Object} options - Plugin options
 * @param {boolean} options.enabled - Whether citations are enabled (default: true)
 */
function markdownCitationsPlugin(md, options = {}) {
  const { enabled = true } = options;

  if (!enabled) return;

  // Store the original text rendering function
  const defaultTextRenderer = md.renderer.rules.text || function (tokens, idx) {
    return tokens[idx].content;
  };

  // Override text rendering to process citations
  md.renderer.rules.text = function (tokens, idx, options, env, self) {
    const token = tokens[idx];
    let content = token.content;

    // Check if content contains citations
    if (!CITATION_PATTERN.test(content)) {
      return defaultTextRenderer(tokens, idx, options, env, self);
    }

    // Reset regex lastIndex
    CITATION_PATTERN.lastIndex = 0;

    // Replace citations with HTML links
    content = content.replace(CITATION_PATTERN, (match, num) => {
      const superscript = toSuperscript(num);
      return `<a href="#cite-${num}" class="inline-citation" data-citation="${num}" role="button" tabindex="0">${superscript}</a>`;
    });

    return content;
  };
}

/**
 * Pre-process text to convert citations before markdown rendering
 * This is an alternative approach for when plugin integration is complex.
 *
 * @param {string} text - Raw text with [cite:N] patterns
 * @returns {string} - Text with HTML citation links
 */
export function preprocessCitations(text) {
  if (!text || typeof text !== "string") return text;

  // Reset regex lastIndex
  CITATION_PATTERN.lastIndex = 0;

  return text.replace(CITATION_PATTERN, (match, num) => {
    const superscript = toSuperscript(num);
    return `<a href="#cite-${num}" class="inline-citation" data-citation="${num}" role="button" tabindex="0">${superscript}</a>`;
  });
}

/**
 * Check if text contains any citations
 * @param {string} text - Text to check
 * @returns {boolean}
 */
export function hasCitationsInText(text) {
  if (!text || typeof text !== "string") return false;
  CITATION_PATTERN.lastIndex = 0;
  return CITATION_PATTERN.test(text);
}

export default markdownCitationsPlugin;

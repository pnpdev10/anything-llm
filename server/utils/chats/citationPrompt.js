/**
 * Citation Prompt Builder for AnythingLLM
 *
 * Generates citation instructions that are appended to the system prompt
 * when inline citations are enabled for a workspace.
 */

/**
 * Builds citation instructions for the LLM based on available sources.
 *
 * @param {Array<{id: string, title: string, text: string}>} sources - Source documents from vector search
 * @param {Object} options - Configuration options
 * @param {boolean} options.enabled - Whether inline citations are enabled
 * @param {number} options.maxSources - Maximum sources to include (default: 10)
 * @returns {{ instructions: string, sourceMapping: Object<string, string> }}
 */
function buildCitationInstructions(sources, options = {}) {
  const { enabled = true, maxSources = 10 } = options;

  // Return empty if disabled or no sources
  if (!enabled || !sources || sources.length === 0) {
    return {
      instructions: "",
      sourceMapping: {},
    };
  }

  // Limit sources to prevent prompt bloat
  const limitedSources = sources.slice(0, maxSources);

  // Build source mapping: citation number -> source ID
  const sourceMapping = {};
  const sourceList = limitedSources.map((source, idx) => {
    const num = idx + 1;
    const sourceId = source.id || `source-${num}`;
    sourceMapping[num.toString()] = sourceId;

    // Truncate title if too long
    const title = (source.title || `Source ${num}`).substring(0, 100);
    return `[${num}] ${title}`;
  });

  const instructions = `
## CITATION INSTRUCTIONS

You MUST cite your sources when referencing information from the provided context. Use the [cite:N] format where N is the source number.

### Available Sources:
${sourceList.join("\n")}

### Citation Rules:
1. Place [cite:N] immediately after the statement it supports
2. Use exact format: [cite:1], [cite:2], etc.
3. Multiple citations: [cite:1][cite:2]
4. Only cite sources that directly support your statement
5. Do not invent citation numbers beyond those listed above

### Examples:
- "The system uses JWT authentication [cite:1]."
- "This integrates with OAuth [cite:1] and supports SAML [cite:2]."
- "According to the documentation [cite:1][cite:3], the feature..."

IMPORTANT: Every factual claim from the context SHOULD have a citation.
`;

  return {
    instructions: instructions.trim(),
    sourceMapping,
  };
}

/**
 * Validates that a workspace has inline citations enabled.
 *
 * @param {Object} workspace - Workspace object
 * @returns {boolean}
 */
function workspaceHasCitationsEnabled(workspace) {
  return workspace?.enableInlineCitations === true;
}

module.exports = {
  buildCitationInstructions,
  workspaceHasCitationsEnabled,
};

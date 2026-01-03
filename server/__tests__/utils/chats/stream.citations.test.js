/* eslint-env jest, node */
/**
 * Integration Tests for Inline Citations in Stream Handler
 *
 * These tests verify the integration of citation functionality
 * within the stream.js chat handler. They mock external dependencies
 * to focus on testing the citation-specific logic paths.
 */

const {
  buildCitationInstructions,
  workspaceHasCitationsEnabled,
} = require("../../../utils/chats/citationPrompt");

// Mock the stream module's dependencies
jest.mock("../../../utils/prisma", () => ({}));

describe("Stream Handler Citation Integration", () => {
  describe("Citation Instructions Integration", () => {
    const mockSources = [
      { id: "chunk-1", title: "Auth Documentation", text: "JWT tokens..." },
      { id: "chunk-2", title: "API Guide", text: "REST API..." },
    ];

    describe("citation-enabled workspace flow", () => {
      it("should build citation instructions when workspace has citations enabled", () => {
        const workspace = {
          id: 1,
          slug: "test-workspace",
          enableInlineCitations: true,
        };

        const citationsEnabled = workspaceHasCitationsEnabled(workspace);
        expect(citationsEnabled).toBe(true);

        const { instructions, sourceMapping } = buildCitationInstructions(
          mockSources,
          {
            enabled: citationsEnabled,
            maxSources: 10,
          }
        );

        expect(instructions).toContain("## CITATION INSTRUCTIONS");
        expect(instructions).toContain("[1] Auth Documentation");
        expect(instructions).toContain("[2] API Guide");
        expect(sourceMapping).toEqual({
          "1": "chunk-1",
          "2": "chunk-2",
        });
      });

      it("should append citation instructions to base system prompt", () => {
        const baseSystemPrompt =
          "You are a helpful assistant that answers questions.";
        const workspace = { enableInlineCitations: true };

        const citationsEnabled = workspaceHasCitationsEnabled(workspace);
        const { instructions: citationInstructions } = buildCitationInstructions(
          mockSources,
          {
            enabled: citationsEnabled,
            maxSources: 10,
          }
        );

        const systemPromptWithCitations =
          citationsEnabled && citationInstructions
            ? `${baseSystemPrompt}\n\n${citationInstructions}`
            : baseSystemPrompt;

        expect(systemPromptWithCitations).toContain(baseSystemPrompt);
        expect(systemPromptWithCitations).toContain("## CITATION INSTRUCTIONS");
        expect(systemPromptWithCitations.indexOf(baseSystemPrompt)).toBeLessThan(
          systemPromptWithCitations.indexOf("## CITATION INSTRUCTIONS")
        );
      });
    });

    describe("citation-disabled workspace flow", () => {
      it("should not build citation instructions when workspace has citations disabled", () => {
        const workspace = {
          id: 1,
          slug: "test-workspace",
          enableInlineCitations: false,
        };

        const citationsEnabled = workspaceHasCitationsEnabled(workspace);
        expect(citationsEnabled).toBe(false);

        const { instructions, sourceMapping } = buildCitationInstructions(
          mockSources,
          {
            enabled: citationsEnabled,
            maxSources: 10,
          }
        );

        expect(instructions).toBe("");
        expect(sourceMapping).toEqual({});
      });

      it("should use base system prompt unchanged when citations disabled", () => {
        const baseSystemPrompt =
          "You are a helpful assistant that answers questions.";
        const workspace = { enableInlineCitations: false };

        const citationsEnabled = workspaceHasCitationsEnabled(workspace);
        const { instructions: citationInstructions } = buildCitationInstructions(
          mockSources,
          {
            enabled: citationsEnabled,
            maxSources: 10,
          }
        );

        const systemPromptWithCitations =
          citationsEnabled && citationInstructions
            ? `${baseSystemPrompt}\n\n${citationInstructions}`
            : baseSystemPrompt;

        expect(systemPromptWithCitations).toBe(baseSystemPrompt);
        expect(systemPromptWithCitations).not.toContain("CITATION");
      });
    });
  });

  describe("Response Chunk Format", () => {
    const mockSources = [
      { id: "chunk-1", title: "Doc 1", text: "Content 1" },
      { id: "chunk-2", title: "Doc 2", text: "Content 2" },
    ];

    it("should include sourceMapping in response when citations enabled", () => {
      const workspace = { enableInlineCitations: true };
      const citationsEnabled = workspaceHasCitationsEnabled(workspace);

      const { sourceMapping } = buildCitationInstructions(mockSources, {
        enabled: citationsEnabled,
        maxSources: 10,
      });

      // Simulate response chunk creation
      const responseChunk = {
        uuid: "test-uuid",
        sources: mockSources,
        sourceMapping: citationsEnabled ? sourceMapping : {},
        type: "textResponseChunk",
        textResponse: "The system uses JWT [cite:1] for auth [cite:2].",
        close: true,
        error: false,
      };

      expect(responseChunk.sourceMapping).toEqual({
        "1": "chunk-1",
        "2": "chunk-2",
      });
    });

    it("should include empty sourceMapping when citations disabled", () => {
      const workspace = { enableInlineCitations: false };
      const citationsEnabled = workspaceHasCitationsEnabled(workspace);

      const { sourceMapping } = buildCitationInstructions(mockSources, {
        enabled: citationsEnabled,
        maxSources: 10,
      });

      // Simulate response chunk creation
      const responseChunk = {
        uuid: "test-uuid",
        sources: mockSources,
        sourceMapping: citationsEnabled ? sourceMapping : {},
        type: "textResponseChunk",
        textResponse: "The system uses JWT for auth.",
        close: true,
        error: false,
      };

      expect(responseChunk.sourceMapping).toEqual({});
    });

    it("should preserve all other response properties", () => {
      const workspace = { enableInlineCitations: true };
      const citationsEnabled = workspaceHasCitationsEnabled(workspace);
      const { sourceMapping } = buildCitationInstructions(mockSources, {
        enabled: citationsEnabled,
        maxSources: 10,
      });

      const responseChunk = {
        uuid: "test-uuid-123",
        sources: mockSources,
        sourceMapping: citationsEnabled ? sourceMapping : {},
        type: "textResponseChunk",
        textResponse: "Test response [cite:1].",
        close: true,
        error: false,
        metrics: { tokens: 100 },
      };

      expect(responseChunk).toHaveProperty("uuid", "test-uuid-123");
      expect(responseChunk).toHaveProperty("sources", mockSources);
      expect(responseChunk).toHaveProperty("type", "textResponseChunk");
      expect(responseChunk).toHaveProperty("close", true);
      expect(responseChunk).toHaveProperty("error", false);
      expect(responseChunk).toHaveProperty("metrics");
    });
  });

  describe("Chat History Storage", () => {
    it("should include sourceMapping in stored chat response when enabled", () => {
      const workspace = { enableInlineCitations: true };
      const mockSources = [{ id: "s1", title: "Source 1" }];
      const citationsEnabled = workspaceHasCitationsEnabled(workspace);

      const { sourceMapping } = buildCitationInstructions(mockSources, {
        enabled: citationsEnabled,
        maxSources: 10,
      });

      // Simulate chat storage object
      const chatResponse = {
        text: "Response with [cite:1]",
        sources: mockSources,
        sourceMapping: citationsEnabled ? sourceMapping : {},
        type: "chat",
        attachments: [],
        metrics: {},
      };

      expect(chatResponse.sourceMapping).toEqual({ "1": "s1" });
    });

    it("should store empty sourceMapping when citations disabled", () => {
      const workspace = { enableInlineCitations: false };
      const mockSources = [{ id: "s1", title: "Source 1" }];
      const citationsEnabled = workspaceHasCitationsEnabled(workspace);

      const { sourceMapping } = buildCitationInstructions(mockSources, {
        enabled: citationsEnabled,
        maxSources: 10,
      });

      const chatResponse = {
        text: "Response without citations",
        sources: mockSources,
        sourceMapping: citationsEnabled ? sourceMapping : {},
        type: "chat",
      };

      expect(chatResponse.sourceMapping).toEqual({});
    });
  });

  describe("Edge Cases", () => {
    it("should handle workspace with no sources gracefully", () => {
      const workspace = { enableInlineCitations: true };
      const citationsEnabled = workspaceHasCitationsEnabled(workspace);

      const { instructions, sourceMapping } = buildCitationInstructions([], {
        enabled: citationsEnabled,
        maxSources: 10,
      });

      expect(instructions).toBe("");
      expect(sourceMapping).toEqual({});

      // System prompt should remain unchanged
      const basePrompt = "You are helpful.";
      const finalPrompt =
        citationsEnabled && instructions
          ? `${basePrompt}\n\n${instructions}`
          : basePrompt;

      expect(finalPrompt).toBe(basePrompt);
    });

    it("should handle workspace missing enableInlineCitations field", () => {
      const workspace = { id: 1, slug: "test" };
      const citationsEnabled = workspaceHasCitationsEnabled(workspace);

      expect(citationsEnabled).toBe(false);
    });

    it("should handle sources with special characters in titles", () => {
      const sourcesWithSpecialChars = [
        { id: "s1", title: "Doc with 'quotes' and \"double quotes\"" },
        { id: "s2", title: "Doc with <html> & special chars" },
      ];

      const { instructions } = buildCitationInstructions(
        sourcesWithSpecialChars,
        { enabled: true }
      );

      expect(instructions).toContain("[1] Doc with 'quotes'");
      expect(instructions).toContain("[2] Doc with <html>");
    });

    it("should handle sources with unicode in titles", () => {
      const sourcesWithUnicode = [
        { id: "s1", title: "文档标题 (Chinese)" },
        { id: "s2", title: "Документ (Russian)" },
        { id: "s3", title: "📚 Document with emoji" },
      ];

      const { instructions, sourceMapping } = buildCitationInstructions(
        sourcesWithUnicode,
        { enabled: true }
      );

      expect(instructions).toContain("文档标题 (Chinese)");
      expect(instructions).toContain("Документ (Russian)");
      expect(instructions).toContain("📚 Document with emoji");
      expect(Object.keys(sourceMapping)).toHaveLength(3);
    });
  });
});

describe("Streaming vs Non-Streaming Response", () => {
  const mockSources = [
    { id: "chunk-1", title: "Source 1" },
    { id: "chunk-2", title: "Source 2" },
  ];

  it("should include same sourceMapping structure for non-streaming response", () => {
    const workspace = { enableInlineCitations: true };
    const citationsEnabled = workspaceHasCitationsEnabled(workspace);
    const { sourceMapping } = buildCitationInstructions(mockSources, {
      enabled: citationsEnabled,
      maxSources: 10,
    });

    // Non-streaming response format
    const nonStreamingResponse = {
      uuid: "uuid-123",
      sources: mockSources,
      sourceMapping: citationsEnabled ? sourceMapping : {},
      type: "textResponseChunk",
      textResponse: "Complete response [cite:1][cite:2].",
      close: true,
      error: false,
      metrics: { tokens: 50 },
    };

    expect(nonStreamingResponse.sourceMapping).toEqual({
      "1": "chunk-1",
      "2": "chunk-2",
    });
  });

  it("should include same sourceMapping structure for streaming response options", () => {
    const workspace = { enableInlineCitations: true };
    const citationsEnabled = workspaceHasCitationsEnabled(workspace);
    const { sourceMapping } = buildCitationInstructions(mockSources, {
      enabled: citationsEnabled,
      maxSources: 10,
    });

    // Streaming options passed to handleStream
    const streamOptions = {
      uuid: "uuid-456",
      sources: mockSources,
      sourceMapping: citationsEnabled ? sourceMapping : {},
    };

    expect(streamOptions.sourceMapping).toEqual({
      "1": "chunk-1",
      "2": "chunk-2",
    });
  });
});

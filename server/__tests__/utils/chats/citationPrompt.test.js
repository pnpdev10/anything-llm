/* eslint-env jest, node */
const {
  buildCitationInstructions,
  workspaceHasCitationsEnabled,
} = require("../../../utils/chats/citationPrompt");

describe("Citation Prompt Builder", () => {
  describe("buildCitationInstructions", () => {
    const mockSources = [
      { id: "doc-1", title: "Authentication Guide", text: "JWT tokens are..." },
      { id: "doc-2", title: "API Reference", text: "REST endpoints..." },
      { id: "doc-3", title: "Security Best Practices", text: "Always use..." },
    ];

    describe("when enabled with sources", () => {
      it("should build instructions with source list", () => {
        const { instructions, sourceMapping } = buildCitationInstructions(
          mockSources,
          { enabled: true }
        );

        expect(instructions).toContain("## CITATION INSTRUCTIONS");
        expect(instructions).toContain("[1] Authentication Guide");
        expect(instructions).toContain("[2] API Reference");
        expect(instructions).toContain("[3] Security Best Practices");
        expect(instructions).toContain("[cite:N]");
      });

      it("should create correct source mapping", () => {
        const { sourceMapping } = buildCitationInstructions(mockSources, {
          enabled: true,
        });

        expect(sourceMapping["1"]).toBe("doc-1");
        expect(sourceMapping["2"]).toBe("doc-2");
        expect(sourceMapping["3"]).toBe("doc-3");
      });

      it("should include citation rules in instructions", () => {
        const { instructions } = buildCitationInstructions(mockSources, {
          enabled: true,
        });

        expect(instructions).toContain("### Citation Rules:");
        expect(instructions).toContain(
          "Place [cite:N] immediately after the statement"
        );
        expect(instructions).toContain("Multiple citations: [cite:1][cite:2]");
      });

      it("should include examples in instructions", () => {
        const { instructions } = buildCitationInstructions(mockSources, {
          enabled: true,
        });

        expect(instructions).toContain("### Examples:");
        expect(instructions).toContain(
          'The system uses JWT authentication [cite:1]'
        );
      });

      it("should include importance note", () => {
        const { instructions } = buildCitationInstructions(mockSources, {
          enabled: true,
        });

        expect(instructions).toContain(
          "IMPORTANT: Every factual claim from the context SHOULD have a citation"
        );
      });
    });

    describe("when disabled", () => {
      it("should return empty instructions when disabled", () => {
        const { instructions, sourceMapping } = buildCitationInstructions(
          mockSources,
          { enabled: false }
        );

        expect(instructions).toBe("");
        expect(sourceMapping).toEqual({});
      });

      it("should default enabled to true when not specified", () => {
        const { instructions } = buildCitationInstructions(mockSources);

        expect(instructions).toContain("## CITATION INSTRUCTIONS");
      });
    });

    describe("with empty or null sources", () => {
      it("should return empty for empty sources array", () => {
        const { instructions, sourceMapping } = buildCitationInstructions([], {
          enabled: true,
        });

        expect(instructions).toBe("");
        expect(sourceMapping).toEqual({});
      });

      it("should return empty for null sources", () => {
        const { instructions, sourceMapping } = buildCitationInstructions(
          null,
          { enabled: true }
        );

        expect(instructions).toBe("");
        expect(sourceMapping).toEqual({});
      });

      it("should return empty for undefined sources", () => {
        const { instructions, sourceMapping } = buildCitationInstructions(
          undefined,
          { enabled: true }
        );

        expect(instructions).toBe("");
        expect(sourceMapping).toEqual({});
      });
    });

    describe("maxSources option", () => {
      it("should limit sources to maxSources (default 10)", () => {
        const manySources = Array.from({ length: 15 }, (_, i) => ({
          id: `doc-${i + 1}`,
          title: `Source ${i + 1}`,
          text: `Content ${i + 1}`,
        }));

        const { sourceMapping } = buildCitationInstructions(manySources, {
          enabled: true,
        });

        expect(Object.keys(sourceMapping)).toHaveLength(10);
        expect(sourceMapping["1"]).toBe("doc-1");
        expect(sourceMapping["10"]).toBe("doc-10");
        expect(sourceMapping["11"]).toBeUndefined();
      });

      it("should respect custom maxSources option", () => {
        const manySources = Array.from({ length: 15 }, (_, i) => ({
          id: `doc-${i + 1}`,
          title: `Source ${i + 1}`,
          text: `Content ${i + 1}`,
        }));

        const { sourceMapping } = buildCitationInstructions(manySources, {
          enabled: true,
          maxSources: 5,
        });

        expect(Object.keys(sourceMapping)).toHaveLength(5);
        expect(sourceMapping["5"]).toBe("doc-5");
        expect(sourceMapping["6"]).toBeUndefined();
      });

      it("should handle maxSources larger than available sources", () => {
        const { sourceMapping } = buildCitationInstructions(mockSources, {
          enabled: true,
          maxSources: 100,
        });

        expect(Object.keys(sourceMapping)).toHaveLength(3);
      });
    });

    describe("source ID handling", () => {
      it("should generate fallback ID when source has no id", () => {
        const sourcesWithoutId = [
          { title: "Doc Without ID", text: "Content..." },
          { id: "has-id", title: "Doc With ID", text: "Content..." },
        ];

        const { sourceMapping } = buildCitationInstructions(sourcesWithoutId, {
          enabled: true,
        });

        expect(sourceMapping["1"]).toBe("source-1");
        expect(sourceMapping["2"]).toBe("has-id");
      });
    });

    describe("title handling", () => {
      it("should generate fallback title when source has no title", () => {
        const sourcesWithoutTitle = [
          { id: "doc-1", text: "Content..." },
          { id: "doc-2", title: "", text: "Content..." },
        ];

        const { instructions } = buildCitationInstructions(sourcesWithoutTitle, {
          enabled: true,
        });

        expect(instructions).toContain("[1] Source 1");
        expect(instructions).toContain("[2] Source 2");
      });

      it("should truncate long titles to 100 characters", () => {
        const longTitle = "A".repeat(150);
        const sourcesWithLongTitle = [
          { id: "doc-1", title: longTitle, text: "Content..." },
        ];

        const { instructions } = buildCitationInstructions(
          sourcesWithLongTitle,
          { enabled: true }
        );

        expect(instructions).toContain("[1] " + "A".repeat(100));
        expect(instructions).not.toContain("[1] " + "A".repeat(101));
      });
    });

    describe("instruction format", () => {
      it("should trim the final instructions string", () => {
        const { instructions } = buildCitationInstructions(mockSources, {
          enabled: true,
        });

        expect(instructions).not.toMatch(/^\s/);
        expect(instructions).not.toMatch(/\s$/);
      });

      it("should include Available Sources header", () => {
        const { instructions } = buildCitationInstructions(mockSources, {
          enabled: true,
        });

        expect(instructions).toContain("### Available Sources:");
      });
    });
  });

  describe("workspaceHasCitationsEnabled", () => {
    it("should return true when enableInlineCitations is true", () => {
      const workspace = { enableInlineCitations: true };
      expect(workspaceHasCitationsEnabled(workspace)).toBe(true);
    });

    it("should return false when enableInlineCitations is false", () => {
      const workspace = { enableInlineCitations: false };
      expect(workspaceHasCitationsEnabled(workspace)).toBe(false);
    });

    it("should return false when enableInlineCitations is undefined", () => {
      const workspace = {};
      expect(workspaceHasCitationsEnabled(workspace)).toBe(false);
    });

    it("should return false when enableInlineCitations is null", () => {
      const workspace = { enableInlineCitations: null };
      expect(workspaceHasCitationsEnabled(workspace)).toBe(false);
    });

    it("should return false for string 'true' (strict boolean check)", () => {
      const workspace = { enableInlineCitations: "true" };
      expect(workspaceHasCitationsEnabled(workspace)).toBe(false);
    });

    it("should return false for truthy non-boolean values", () => {
      expect(workspaceHasCitationsEnabled({ enableInlineCitations: 1 })).toBe(
        false
      );
      expect(
        workspaceHasCitationsEnabled({ enableInlineCitations: "yes" })
      ).toBe(false);
    });

    it("should return false for null workspace", () => {
      expect(workspaceHasCitationsEnabled(null)).toBe(false);
    });

    it("should return false for undefined workspace", () => {
      expect(workspaceHasCitationsEnabled(undefined)).toBe(false);
    });
  });
});

describe("Citation Instructions Content Verification", () => {
  const sources = [
    { id: "s1", title: "Source One" },
    { id: "s2", title: "Source Two" },
  ];

  it("should produce deterministic output for same input", () => {
    const result1 = buildCitationInstructions(sources, { enabled: true });
    const result2 = buildCitationInstructions(sources, { enabled: true });

    expect(result1.instructions).toBe(result2.instructions);
    expect(result1.sourceMapping).toEqual(result2.sourceMapping);
  });

  it("should maintain source order in mapping", () => {
    const orderedSources = [
      { id: "z-last", title: "Z Title" },
      { id: "a-first", title: "A Title" },
      { id: "m-middle", title: "M Title" },
    ];

    const { sourceMapping } = buildCitationInstructions(orderedSources, {
      enabled: true,
    });

    // Order should be based on array position, not alphabetical
    expect(sourceMapping["1"]).toBe("z-last");
    expect(sourceMapping["2"]).toBe("a-first");
    expect(sourceMapping["3"]).toBe("m-middle");
  });
});

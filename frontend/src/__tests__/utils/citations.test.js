/**
 * Unit Tests for Citation Parsing Utilities
 *
 * These tests verify the citation parsing functionality for the inline
 * citations feature. Run with Vitest or Jest.
 *
 * To run these tests, add a testing framework to the project:
 *   npm install -D vitest
 *
 * Then add to package.json scripts:
 *   "test": "vitest run",
 *   "test:watch": "vitest"
 *
 * @module __tests__/utils/citations.test
 */

import { describe, it, expect } from "vitest";
import {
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
} from "@/utils/citations";

describe("Citation Parser", () => {
  describe("parseInlineCitations", () => {
    it("should parse single citation", () => {
      const result = parseInlineCitations("Hello [cite:1] world");
      expect(result).toHaveLength(1);
      expect(result[0].number).toBe(1);
      expect(result[0].fullMatch).toBe("[cite:1]");
      expect(result[0].index).toBe(6);
    });

    it("should parse multiple citations", () => {
      const result = parseInlineCitations("See [cite:1] and [cite:2].");
      expect(result).toHaveLength(2);
      expect(result[0].number).toBe(1);
      expect(result[1].number).toBe(2);
    });

    it("should parse adjacent citations", () => {
      const result = parseInlineCitations("Sources [cite:1][cite:2][cite:3]");
      expect(result).toHaveLength(3);
      expect(result[0].number).toBe(1);
      expect(result[1].number).toBe(2);
      expect(result[2].number).toBe(3);
    });

    it("should handle repeated citations", () => {
      const result = parseInlineCitations("[cite:1] and again [cite:1]");
      expect(result).toHaveLength(2);
      expect(result[0].number).toBe(1);
      expect(result[1].number).toBe(1);
    });

    it("should parse double-digit citations", () => {
      const result = parseInlineCitations("Reference [cite:10] and [cite:25]");
      expect(result).toHaveLength(2);
      expect(result[0].number).toBe(10);
      expect(result[1].number).toBe(25);
    });

    it("should return empty array for no citations", () => {
      expect(parseInlineCitations("No citations here")).toEqual([]);
    });

    it("should handle null/undefined input", () => {
      expect(parseInlineCitations(null)).toEqual([]);
      expect(parseInlineCitations(undefined)).toEqual([]);
    });

    it("should handle empty string", () => {
      expect(parseInlineCitations("")).toEqual([]);
    });

    it("should not match invalid citation formats", () => {
      expect(parseInlineCitations("[cite:]")).toEqual([]);
      expect(parseInlineCitations("[cite:abc]")).toEqual([]);
      expect(parseInlineCitations("cite:1")).toEqual([]);
      expect(parseInlineCitations("[CITE:1]")).toEqual([]);
    });
  });

  describe("hasCitations", () => {
    it("should return true when citations exist", () => {
      expect(hasCitations("Test [cite:1]")).toBe(true);
      expect(hasCitations("Multiple [cite:1] and [cite:2]")).toBe(true);
    });

    it("should return false when no citations", () => {
      expect(hasCitations("No citations")).toBe(false);
      expect(hasCitations("Almost [cite:] but not")).toBe(false);
    });

    it("should handle edge cases", () => {
      expect(hasCitations("")).toBe(false);
      expect(hasCitations(null)).toBe(false);
      expect(hasCitations(undefined)).toBe(false);
    });
  });

  describe("getUniqueCitationNumbers", () => {
    it("should return unique numbers sorted", () => {
      const result = getUniqueCitationNumbers(
        "[cite:3] [cite:1] [cite:2] [cite:1]"
      );
      expect(result).toEqual([1, 2, 3]);
    });

    it("should handle single citation", () => {
      expect(getUniqueCitationNumbers("[cite:5]")).toEqual([5]);
    });

    it("should return empty array for no citations", () => {
      expect(getUniqueCitationNumbers("No citations")).toEqual([]);
    });
  });

  describe("convertCitationsToMarkdownLinks", () => {
    it("should convert citation to markdown link", () => {
      const result = convertCitationsToMarkdownLinks("Test [cite:1]");
      expect(result).toBe("Test [¹](#cite-1)");
    });

    it("should convert multiple citations", () => {
      const result = convertCitationsToMarkdownLinks("[cite:1] and [cite:2]");
      expect(result).toBe("[¹](#cite-1) and [²](#cite-2)");
    });

    it("should handle adjacent citations", () => {
      const result = convertCitationsToMarkdownLinks("[cite:1][cite:2]");
      expect(result).toBe("[¹](#cite-1)[²](#cite-2)");
    });

    it("should handle double-digit citations", () => {
      const result = convertCitationsToMarkdownLinks("[cite:12]");
      expect(result).toBe("[¹²](#cite-12)");
    });

    it("should return original text when no citations", () => {
      const text = "No citations here";
      expect(convertCitationsToMarkdownLinks(text)).toBe(text);
    });

    it("should handle null/undefined", () => {
      expect(convertCitationsToMarkdownLinks(null)).toBe(null);
      expect(convertCitationsToMarkdownLinks(undefined)).toBe(undefined);
    });
  });

  describe("convertCitationsToHtmlSpans", () => {
    it("should convert citation to HTML span", () => {
      const result = convertCitationsToHtmlSpans("Test [cite:1]");
      expect(result).toBe(
        'Test <span class="inline-citation" data-citation-num="1">¹</span>'
      );
    });

    it("should include correct data attribute", () => {
      const result = convertCitationsToHtmlSpans("[cite:5]");
      expect(result).toContain('data-citation-num="5"');
    });
  });

  describe("toSuperscript", () => {
    it("should convert single digit", () => {
      expect(toSuperscript(0)).toBe("⁰");
      expect(toSuperscript(1)).toBe("¹");
      expect(toSuperscript(5)).toBe("⁵");
      expect(toSuperscript(9)).toBe("⁹");
    });

    it("should convert multi-digit numbers", () => {
      expect(toSuperscript(12)).toBe("¹²");
      expect(toSuperscript(123)).toBe("¹²³");
      expect(toSuperscript(1234567890)).toBe("¹²³⁴⁵⁶⁷⁸⁹⁰");
    });

    it("should handle string input", () => {
      expect(toSuperscript("42")).toBe("⁴²");
    });
  });

  describe("getSourceByCitationNumber", () => {
    const sources = [
      { id: "a", title: "Source A" },
      { id: "b", title: "Source B" },
      { id: "c", title: "Source C" },
    ];

    it("should get source by index (1-indexed)", () => {
      expect(getSourceByCitationNumber(1, sources).title).toBe("Source A");
      expect(getSourceByCitationNumber(2, sources).title).toBe("Source B");
      expect(getSourceByCitationNumber(3, sources).title).toBe("Source C");
    });

    it("should use sourceMapping when provided", () => {
      const mapping = { "1": "c", "2": "a" };
      expect(getSourceByCitationNumber(1, sources, mapping).title).toBe(
        "Source C"
      );
      expect(getSourceByCitationNumber(2, sources, mapping).title).toBe(
        "Source A"
      );
    });

    it("should fallback to index when mapping source not found", () => {
      const mapping = { "1": "nonexistent" };
      expect(getSourceByCitationNumber(1, sources, mapping).title).toBe(
        "Source A"
      );
    });

    it("should return null for invalid number", () => {
      expect(getSourceByCitationNumber(0, sources)).toBeNull();
      expect(getSourceByCitationNumber(99, sources)).toBeNull();
      expect(getSourceByCitationNumber(-1, sources)).toBeNull();
    });

    it("should return null for empty/null sources", () => {
      expect(getSourceByCitationNumber(1, [])).toBeNull();
      expect(getSourceByCitationNumber(1, null)).toBeNull();
      expect(getSourceByCitationNumber(1, undefined)).toBeNull();
    });
  });

  describe("buildReferencesSection", () => {
    const sources = [
      { id: "a", title: "First Source" },
      { id: "b", title: "Second Source" },
    ];

    it("should build references section", () => {
      const result = buildReferencesSection("[cite:1] and [cite:2]", sources);
      expect(result).toContain("References:");
      expect(result).toContain("[1] First Source");
      expect(result).toContain("[2] Second Source");
    });

    it("should only include used sources", () => {
      const result = buildReferencesSection("[cite:1]", sources);
      expect(result).toContain("[1] First Source");
      expect(result).not.toContain("[2]");
    });

    it("should return empty string for no sources", () => {
      expect(buildReferencesSection("[cite:1]", [])).toBe("");
      expect(buildReferencesSection("[cite:1]", null)).toBe("");
    });

    it("should return empty string for no citations", () => {
      expect(buildReferencesSection("No citations", sources)).toBe("");
    });
  });

  describe("processTextWithCitations", () => {
    const sources = [{ id: "a", title: "Test Source" }];

    it("should convert citations without references", () => {
      const result = processTextWithCitations("Test [cite:1]", sources);
      expect(result).toBe("Test [¹](#cite-1)");
    });

    it("should add references when option is set", () => {
      const result = processTextWithCitations("Test [cite:1]", sources, {
        addReferences: true,
      });
      expect(result).toContain("[¹](#cite-1)");
      expect(result).toContain("References:");
      expect(result).toContain("[1] Test Source");
    });
  });

  describe("stripCitations", () => {
    it("should remove all citations", () => {
      const result = stripCitations("Test [cite:1] and [cite:2] here");
      expect(result).toBe("Test and here");
    });

    it("should normalize whitespace", () => {
      const result = stripCitations("[cite:1]  multiple   spaces [cite:2]");
      expect(result).toBe("multiple spaces");
    });

    it("should handle edge cases", () => {
      expect(stripCitations("")).toBe("");
      expect(stripCitations(null)).toBe(null);
      expect(stripCitations(undefined)).toBe(undefined);
    });
  });

  describe("checkIncompleteCitation", () => {
    it("should detect incomplete citation [cite", () => {
      const result = checkIncompleteCitation("Some text [cite");
      expect(result.hasIncomplete).toBe(true);
      expect(result.completeText).toBe("Some text ");
      expect(result.buffer).toBe("[cite");
    });

    it("should detect incomplete citation [cite:", () => {
      const result = checkIncompleteCitation("Some text [cite:");
      expect(result.hasIncomplete).toBe(true);
      expect(result.completeText).toBe("Some text ");
      expect(result.buffer).toBe("[cite:");
    });

    it("should detect incomplete citation [cite:1", () => {
      const result = checkIncompleteCitation("Some text [cite:1");
      expect(result.hasIncomplete).toBe(true);
      expect(result.completeText).toBe("Some text ");
      expect(result.buffer).toBe("[cite:1");
    });

    it("should not flag complete citations", () => {
      const result = checkIncompleteCitation("Some text [cite:1]");
      expect(result.hasIncomplete).toBe(false);
      expect(result.completeText).toBe("Some text [cite:1]");
      expect(result.buffer).toBe("");
    });

    it("should handle empty/null input", () => {
      expect(checkIncompleteCitation("").hasIncomplete).toBe(false);
      expect(checkIncompleteCitation(null).hasIncomplete).toBe(false);
    });
  });

  describe("validateCitations", () => {
    const sources = [{ id: "a" }, { id: "b" }, { id: "c" }];

    it("should categorize valid citations", () => {
      const result = validateCitations("[cite:1] [cite:2]", sources);
      expect(result.valid).toEqual([1, 2]);
      expect(result.invalid).toEqual([]);
    });

    it("should categorize invalid citations", () => {
      const result = validateCitations("[cite:1] [cite:5] [cite:10]", sources);
      expect(result.valid).toEqual([1]);
      expect(result.invalid).toEqual([5, 10]);
    });

    it("should handle zero and negative numbers as invalid", () => {
      const result = validateCitations("[cite:0]", sources);
      expect(result.invalid).toContain(0);
    });
  });

  describe("countCitations", () => {
    it("should count total citations including duplicates", () => {
      expect(countCitations("[cite:1] [cite:1] [cite:2]")).toBe(3);
    });

    it("should return 0 for no citations", () => {
      expect(countCitations("No citations")).toBe(0);
    });
  });

  describe("getCitationStats", () => {
    const sources = [{ id: "a" }, { id: "b" }];

    it("should return comprehensive stats", () => {
      const result = getCitationStats(
        "[cite:1] [cite:1] [cite:2] [cite:5]",
        sources
      );
      expect(result.total).toBe(4);
      expect(result.unique).toBe(3);
      expect(result.valid).toBe(2);
      expect(result.invalid).toBe(1);
    });
  });
});

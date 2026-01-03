import { memo, useCallback, useRef, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import InlineCitationModal from "./index";
import { getSourceByCitationNumber } from "@/utils/citations";

/**
 * Citation Renderer Component
 *
 * A wrapper component that handles click events on inline citations rendered
 * as HTML links. Uses event delegation to catch clicks on citation links
 * (elements with data-citation attribute) and opens the citation modal.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children - Content containing citation links
 * @param {Array} props.sources - Array of source objects
 * @param {Object} props.sourceMapping - Mapping of citation number to source ID
 * @param {string} props.className - Additional CSS classes
 */
function CitationRenderer({
  children,
  sources = [],
  sourceMapping = {},
  className = "",
}) {
  const containerRef = useRef(null);
  const [selectedCitation, setSelectedCitation] = useState(null);

  // Handle citation click via event delegation
  const handleClick = useCallback(
    (event) => {
      const target = event.target.closest("[data-citation]");
      if (!target) return;

      event.preventDefault();
      event.stopPropagation();

      const citationNum = parseInt(target.dataset.citation, 10);
      if (isNaN(citationNum)) return;

      const source = getSourceByCitationNumber(citationNum, sources, sourceMapping);
      if (source) {
        setSelectedCitation({ source, number: citationNum });
      }
    },
    [sources, sourceMapping]
  );

  // Close modal handler
  const closeCitationModal = useCallback(() => {
    setSelectedCitation(null);
  }, []);

  // Keyboard navigation support
  const handleKeyDown = useCallback(
    (event) => {
      const target = event.target.closest("[data-citation]");
      if (!target) return;

      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        handleClick(event);
      }
    },
    [handleClick]
  );

  // Add tooltip behavior to citation links
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const citationLinks = container.querySelectorAll("[data-citation]");

    citationLinks.forEach((link) => {
      const citationNum = parseInt(link.dataset.citation, 10);
      if (isNaN(citationNum)) return;

      const source = getSourceByCitationNumber(citationNum, sources, sourceMapping);
      const title = source?.title || `Source ${citationNum}`;
      const truncatedTitle = title.length > 60 ? title.substring(0, 57) + "..." : title;

      // Set native tooltip
      link.title = truncatedTitle;
      link.setAttribute("aria-label", `Citation ${citationNum}: ${truncatedTitle}`);

      // Ensure focusability for keyboard navigation
      if (!link.hasAttribute("tabindex")) {
        link.setAttribute("tabindex", "0");
      }
    });
  }, [sources, sourceMapping, children]);

  return (
    <>
      <div
        ref={containerRef}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        className={className}
        role="presentation"
      >
        {children}
      </div>

      {/* Citation Detail Modal - rendered via portal */}
      {selectedCitation &&
        createPortal(
          <InlineCitationModal
            source={selectedCitation.source}
            citationNumber={selectedCitation.number}
            onClose={closeCitationModal}
          />,
          document.body
        )}
    </>
  );
}

/**
 * Citation Content Wrapper Component
 *
 * A simplified wrapper for dangerouslySetInnerHTML content that contains
 * citation links. Handles the event delegation for citation clicks.
 *
 * @param {Object} props
 * @param {string} props.html - HTML content with citation links
 * @param {Array} props.sources - Array of source objects
 * @param {Object} props.sourceMapping - Mapping of citation number to source ID
 * @param {string} props.className - Additional CSS classes
 */
export function CitationContentWrapper({
  html,
  sources = [],
  sourceMapping = {},
  className = "",
}) {
  return (
    <CitationRenderer
      sources={sources}
      sourceMapping={sourceMapping}
      className={className}
    >
      <span
        className="flex flex-col gap-y-1"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </CitationRenderer>
  );
}

export default memo(CitationRenderer);

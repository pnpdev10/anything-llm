import { memo, useState } from "react";
import { X, ArrowSquareOut, FileText } from "@phosphor-icons/react";
import { decode as HTMLDecode } from "he";
import truncate from "truncate";
import ModalWrapper from "@/components/ModalWrapper";
import { toPercentString } from "@/utils/numbers";
import { toSuperscript } from "@/utils/citations";

/**
 * Inline Citation Detail Modal Component
 *
 * Displays detailed information about a citation when clicked.
 * Shows the source title, text content, and similarity score.
 *
 * @param {Object} props
 * @param {Object} props.source - Source object with title, text, etc.
 * @param {number} props.citationNumber - The citation number (1-indexed)
 * @param {Function} props.onClose - Callback to close the modal
 */
function InlineCitationModal({ source, citationNumber, onClose }) {
  if (!source) return null;

  const { title, text, score, chunkSource } = source;
  const isUrl = chunkSource?.startsWith("link://") ||
                chunkSource?.startsWith("http://") ||
                chunkSource?.startsWith("https://");

  let linkTo = null;
  if (isUrl) {
    try {
      // Extract URL from chunkSource
      if (chunkSource.startsWith("link://")) {
        linkTo = chunkSource.replace("link://", "");
      } else {
        linkTo = chunkSource;
      }
      // Validate URL
      new URL(linkTo);
    } catch {
      linkTo = null;
    }
  }

  return (
    <ModalWrapper isOpen={!!source}>
      <div className="w-full max-w-2xl bg-theme-bg-secondary rounded-lg shadow border-2 border-theme-modal-border overflow-hidden">
        {/* Header */}
        <div className="relative p-6 border-b rounded-t border-theme-modal-border">
          <div className="w-full flex gap-x-2 items-center">
            <div className="flex items-center gap-x-2 w-[90%]">
              <span className="flex-shrink-0 text-blue-400 font-bold text-lg">
                [{citationNumber}]
              </span>
              {linkTo ? (
                <a
                  href={linkTo}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xl font-semibold text-white whitespace-nowrap hover:underline hover:text-blue-300 flex items-center gap-x-1 overflow-hidden"
                >
                  <h3 className="truncate text-ellipsis whitespace-nowrap overflow-hidden">
                    {truncate(title || "Untitled Source", 45)}
                  </h3>
                  <ArrowSquareOut className="flex-shrink-0" />
                </a>
              ) : (
                <h3 className="text-xl font-semibold text-white overflow-hidden overflow-ellipsis whitespace-nowrap flex items-center gap-x-2">
                  <FileText size={20} className="flex-shrink-0" />
                  {truncate(title || "Untitled Source", 45)}
                </h3>
              )}
            </div>
          </div>
          {score && (
            <p className="text-xs text-gray-400 mt-2">
              {toPercentString(score)} similarity match
            </p>
          )}
          <button
            onClick={onClose}
            type="button"
            className="absolute top-4 right-4 transition-all duration-300 bg-transparent rounded-lg text-sm p-1 inline-flex items-center hover:bg-theme-modal-border hover:border-theme-modal-border hover:border-opacity-50 border-transparent border"
          >
            <X size={24} weight="bold" className="text-white" />
          </button>
        </div>

        {/* Content */}
        <div
          className="h-full w-full overflow-y-auto"
          style={{ maxHeight: "calc(100vh - 200px)" }}
        >
          <div className="py-7 px-9">
            <div className="text-white">
              <p className="text-white whitespace-pre-line leading-relaxed">
                {HTMLDecode(omitChunkHeader(text || "No content available"))}
              </p>
            </div>
          </div>
        </div>
      </div>
    </ModalWrapper>
  );
}

/**
 * Omit document metadata header from chunk text
 * @param {string} text - Text that may contain metadata header
 * @returns {string} - Text without metadata header
 */
function omitChunkHeader(text) {
  if (!text.includes("<document_metadata>")) return text;
  return text.split("</document_metadata>")[1]?.trim() || text;
}

/**
 * Inline Citation Badge Component
 *
 * Renders a superscript citation badge that can be rendered via React.
 * This is primarily used for programmatic rendering, while the markdown-it
 * plugin handles inline rendering in markdown content.
 *
 * @param {Object} props
 * @param {number} props.number - Citation number (1-indexed)
 * @param {Object} props.source - Source object
 * @param {Function} props.onClick - Click handler
 */
export function InlineCitationBadge({ number, source, onClick }) {
  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onClick?.(source, number);
  };

  const title = source?.title || `Source ${number}`;
  const truncatedTitle = title.length > 60 ? title.substring(0, 57) + "..." : title;

  return (
    <button
      type="button"
      onClick={handleClick}
      className="inline-citation-badge text-blue-400 hover:text-blue-300 font-semibold text-xs cursor-pointer transition-colors duration-150 hover:underline focus:outline-none focus:ring-1 focus:ring-blue-400 focus:ring-offset-1 rounded px-0.5"
      aria-label={`Citation ${number}: ${truncatedTitle}`}
      title={truncatedTitle}
    >
      <sup>{toSuperscript(number)}</sup>
    </button>
  );
}

export { InlineCitationModal };
export default memo(InlineCitationModal);

import { useTranslation } from "react-i18next";

export default function InlineCitationsSettings({ workspace, setHasChanges }) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="flex flex-col gap-y-1 mb-4">
        <label htmlFor="enableInlineCitations" className="block mb-2 input-label">
          {t("chat.inline_citations.title")}
        </label>
        <p className="text-white text-opacity-60 text-xs font-medium">
          {t("chat.inline_citations.description")}
        </p>
      </div>

      <div className="flex items-center gap-x-4">
        <label className="relative inline-flex cursor-pointer items-center">
          <input
            id="enableInlineCitations"
            name="enableInlineCitations"
            type="checkbox"
            defaultChecked={workspace?.enableInlineCitations ?? false}
            onChange={() => setHasChanges(true)}
            className="peer sr-only"
          />
          <div
            className="pointer-events-none peer h-6 w-11 rounded-full bg-[#CFCFD0]
              after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5
              after:rounded-full after:shadow-xl after:border-none after:bg-white
              after:box-shadow-md after:transition-all after:content-['']
              peer-checked:bg-[#32D583] peer-checked:after:translate-x-full
              peer-checked:after:border-white peer-focus:outline-none
              peer-focus:ring-4 peer-focus:ring-transparent"
          />
        </label>
        <span className="text-white text-sm">
          {workspace?.enableInlineCitations
            ? t("common.yes")
            : t("common.no")}
        </span>
      </div>

      {/* Preview section when enabled */}
      {workspace?.enableInlineCitations && (
        <div className="mt-4 p-3 bg-theme-bg-secondary rounded-lg border border-theme-modal-border">
          <p className="text-white text-opacity-60 text-xs mb-2">
            {t("chat.inline_citations.preview_label")}
          </p>
          <p className="text-white text-opacity-80 text-sm italic">
            "{t("chat.inline_citations.preview_text")}
            <sup className="text-[#32D583] font-semibold">1</sup>
            {t("chat.inline_citations.preview_text_end")}
            <sup className="text-[#32D583] font-semibold">2</sup>."
          </p>
        </div>
      )}
    </div>
  );
}

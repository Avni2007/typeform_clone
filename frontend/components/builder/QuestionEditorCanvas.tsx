"use client";

import { motion } from "framer-motion";
import { Plus, X } from "lucide-react";
import { Question } from "@/types/form";

interface QuestionEditorCanvasProps {
  question: Question;
  index: number;
  onChange: (updates: Partial<Question>, immediate?: boolean) => void;
}

export function QuestionEditorCanvas({
  question,
  index,
  onChange,
}: QuestionEditorCanvasProps) {
  const hasOptions =
    question.type === "multiple_choice" || question.type === "dropdown";
  const options = question.options || [];

  const handleOptionChange = (optIndex: number, value: string) => {
    const next = [...options];
    next[optIndex] = value;
    onChange({ options: next });
  };

  const handleAddOption = () => {
    const next = [...options, `Option ${options.length + 1}`];
    onChange({ options: next }, true);
  };

  const handleRemoveOption = (optIndex: number) => {
    const next = options.filter((_, i) => i !== optIndex);
    onChange({ options: next }, true);
  };

  return (
    <motion.div
      key={question.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className="w-full max-w-xl mx-auto bg-white border border-[#E5E3DF] rounded-2xl p-8 shadow-sm"
    >
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#F3F0FF] text-[#6B4EFF] text-xs font-semibold">
            {index + 1}
          </span>
          <span className="text-xs font-medium uppercase tracking-wider text-[#6B6B6B]">
            {question.type.replace("_", " ")}
          </span>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-[#4A4A4A] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={question.required}
            onChange={(e) => onChange({ required: e.target.checked }, true)}
            className="w-4 h-4 rounded border-[#D6D3CD] text-[#6B4EFF] focus:ring-[#6B4EFF] cursor-pointer accent-[#6B4EFF]"
          />
          <span>Required</span>
        </label>
      </div>

      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[#6B6B6B] mb-1.5">
            Question title
          </label>
          <input
            type="text"
            value={question.title}
            onChange={(e) => onChange({ title: e.target.value })}
            placeholder="Type your question here..."
            className="w-full text-lg font-medium text-[#191919] placeholder:text-[#B0ADA7] border-b border-[#E5E3DF] focus:border-[#6B4EFF] pb-2 focus:outline-none transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-[#6B6B6B] mb-1.5">
            Description (optional)
          </label>
          <input
            type="text"
            value={question.description || ""}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Add help text or instructions..."
            className="w-full text-sm text-[#4A4A4A] placeholder:text-[#B0ADA7] border-b border-[#E5E3DF] focus:border-[#6B4EFF] pb-2 focus:outline-none transition-colors"
          />
        </div>

        {hasOptions && (
          <div className="pt-4">
            <div className="flex items-center justify-between mb-2.5">
              <label className="text-xs font-medium text-[#6B6B6B]">
                Answer choices
              </label>
              <button
                type="button"
                onClick={handleAddOption}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#6B4EFF] hover:text-[#583CE6] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add choice</span>
              </button>
            </div>
            <div className="space-y-2">
              {options.map((opt, optIdx) => (
                <div key={optIdx} className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded border border-[#E5E3DF] bg-[#FAF9F7] text-[11px] font-medium text-[#6B6B6B] flex items-center justify-center shrink-0">
                    {String.fromCharCode(65 + optIdx)}
                  </span>
                  <input
                    type="text"
                    value={opt}
                    onChange={(e) => handleOptionChange(optIdx, e.target.value)}
                    placeholder={`Choice ${optIdx + 1}`}
                    className="flex-1 text-sm text-[#191919] px-3 py-1.5 rounded-lg border border-[#E5E3DF] focus:border-[#6B4EFF] focus:outline-none"
                  />
                  {options.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveOption(optIdx)}
                      className="p-1.5 text-[#8C8A85] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                      aria-label="Remove choice"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {question.type === "number" && (
          <div className="pt-4 grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                Min value (optional)
              </label>
              <input
                type="number"
                value={
                  question.settings?.min !== undefined
                    ? String(question.settings.min)
                    : ""
                }
                onChange={(e) => {
                  const next = { ...(question.settings || {}) };
                  if (e.target.value === "") delete next.min;
                  else next.min = Number(e.target.value);
                  onChange({ settings: next });
                }}
                placeholder="No min"
                className="w-full text-sm text-[#191919] px-3 py-1.5 rounded-lg border border-[#E5E3DF] focus:border-[#6B4EFF] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
                Max value (optional)
              </label>
              <input
                type="number"
                value={
                  question.settings?.max !== undefined
                    ? String(question.settings.max)
                    : ""
                }
                onChange={(e) => {
                  const next = { ...(question.settings || {}) };
                  if (e.target.value === "") delete next.max;
                  else next.max = Number(e.target.value);
                  onChange({ settings: next });
                }}
                placeholder="No max"
                className="w-full text-sm text-[#191919] px-3 py-1.5 rounded-lg border border-[#E5E3DF] focus:border-[#6B4EFF] focus:outline-none"
              />
            </div>
          </div>
        )}

        {question.type === "rating" && (
          <div className="pt-4">
            <label className="block text-xs font-medium text-[#6B6B6B] mb-1">
              Rating scale (max stars)
            </label>
            <select
              value={Number(question.settings?.max) || 5}
              onChange={(e) =>
                onChange(
                  {
                    settings: {
                      ...(question.settings || {}),
                      max: Number(e.target.value),
                    },
                  },
                  true
                )
              }
              className="w-36 text-sm text-[#191919] px-3 py-1.5 rounded-lg border border-[#E5E3DF] focus:border-[#6B4EFF] focus:outline-none bg-white"
            >
              {[3, 4, 5, 7, 10].map((n) => (
                <option key={n} value={n}>
                  1 to {n}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </motion.div>
  );
}

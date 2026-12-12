"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { Question } from "@/types/form";

interface LivePreviewPanelProps {
  question: Question | null;
  index: number;
}

export function LivePreviewPanel({ question, index }: LivePreviewPanelProps) {
  const [selectedChoice, setSelectedChoice] = useState<string>("");
  const [ratingValue, setRatingValue] = useState<number>(0);

  if (!question) {
    return (
      <div className="h-full flex items-center justify-center p-6 text-center text-xs text-[#8C8A85]">
        Select or add a question to see the live respondent preview.
      </div>
    );
  }

  const renderInput = () => {
    switch (question.type) {
      case "short_text":
        return (
          <input
            type="text"
            placeholder="Type your answer here..."
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-2 text-base text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none"
          />
        );
      case "long_text":
        return (
          <textarea
            rows={3}
            placeholder="Type your detailed answer here..."
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-2 text-base text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none resize-none"
          />
        );
      case "email":
        return (
          <input
            type="email"
            placeholder="name@example.com"
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-2 text-base text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none"
          />
        );
      case "number":
        return (
          <input
            type="number"
            placeholder="0"
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-2 text-base text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none"
          />
        );
      case "multiple_choice":
        return (
          <div className="space-y-2">
            {(question.options || []).map((opt, idx) => {
              const active = selectedChoice === opt;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedChoice(opt)}
                  className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border text-sm text-left transition-colors cursor-pointer ${
                    active
                      ? "border-[#6B4EFF] bg-[#F3F0FF] text-[#191919] font-medium"
                      : "border-[#D6D3CD] bg-white hover:bg-[#FAF9F7] text-[#191919]"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded border text-[11px] font-semibold flex items-center justify-center shrink-0 ${
                      active
                        ? "bg-[#6B4EFF] border-[#6B4EFF] text-white"
                        : "border-[#D6D3CD] text-[#6B6B6B]"
                    }`}
                  >
                    {String.fromCharCode(65 + idx)}
                  </span>
                  <span className="truncate">{opt || `Option ${idx + 1}`}</span>
                </button>
              );
            })}
          </div>
        );
      case "dropdown":
        return (
          <select className="w-full rounded-lg border border-[#D6D3CD] bg-white px-3.5 py-2.5 text-sm text-[#191919] focus:border-[#6B4EFF] focus:outline-none">
            <option value="">Select an option...</option>
            {(question.options || []).map((opt, idx) => (
              <option key={idx} value={opt}>
                {opt || `Choice ${idx + 1}`}
              </option>
            ))}
          </select>
        );
      case "yes_no":
        return (
          <div className="flex gap-2.5">
            {["Yes", "No"].map((choice) => {
              const active = selectedChoice === choice;
              return (
                <button
                  key={choice}
                  type="button"
                  onClick={() => setSelectedChoice(choice)}
                  className={`flex-1 py-2.5 px-4 rounded-lg border text-sm font-medium transition-colors cursor-pointer ${
                    active
                      ? "border-[#6B4EFF] bg-[#F3F0FF] text-[#6B4EFF]"
                      : "border-[#D6D3CD] bg-white hover:bg-[#FAF9F7] text-[#191919]"
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        );
      case "rating":
        return (
          <div className="flex items-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRatingValue(star)}
                className="p-1.5 rounded-lg hover:bg-[#F3F0FF] transition-colors cursor-pointer"
                aria-label={`Rate ${star}`}
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= ratingValue
                      ? "fill-[#6B4EFF] text-[#6B4EFF]"
                      : "text-[#D6D3CD]"
                  }`}
                />
              </button>
            ))}
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="h-full flex flex-col">
      <div className="px-5 py-3 border-b border-[#E5E3DF] flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-[#6B6B6B]">
          Live Preview
        </span>
        <span className="text-[11px] text-[#8C8A85]">Respondent view</span>
      </div>

      <div className="flex-1 p-6 flex flex-col justify-center bg-[#FAF9F7]">
        <div className="rounded-2xl border border-[#E5E3DF] bg-white p-6 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6B4EFF] mb-2">
            <span>{index + 1}</span>
            <span>&rarr;</span>
          </div>
          <h4 className="text-lg font-medium text-[#191919] mb-1">
            {question.title || "Untitled question"}
            {question.required && (
              <span className="text-red-500 ml-1" title="Required">
                *
              </span>
            )}
          </h4>
          {question.description && (
            <p className="text-xs text-[#6B6B6B] mb-5">
              {question.description}
            </p>
          )}
          <div className="mt-4">{renderInput()}</div>

          <div className="mt-6">
            <button
              type="button"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B4EFF] text-white text-xs font-medium px-4 py-2"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

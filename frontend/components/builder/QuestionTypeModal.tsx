"use client";

import {
  AlignLeft,
  CheckSquare,
  ChevronDownSquare,
  Hash,
  Mail,
  Star,
  ToggleLeft,
  Type,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { QUESTION_TYPES } from "@/components/builder/questionTypes";
import { QuestionType } from "@/types/form";

const TYPE_ICONS: Record<QuestionType, React.ReactNode> = {
  short_text: <Type className="w-4 h-4" />,
  long_text: <AlignLeft className="w-4 h-4" />,
  multiple_choice: <CheckSquare className="w-4 h-4" />,
  dropdown: <ChevronDownSquare className="w-4 h-4" />,
  email: <Mail className="w-4 h-4" />,
  number: <Hash className="w-4 h-4" />,
  yes_no: <ToggleLeft className="w-4 h-4" />,
  rating: <Star className="w-4 h-4" />,
};

interface QuestionTypeModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (type: QuestionType) => void;
}

export function QuestionTypeModal({
  open,
  onClose,
  onSelect,
}: QuestionTypeModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add a question"
      description="Choose a question type to add to your form."
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-2">
        {QUESTION_TYPES.map((item) => (
          <button
            key={item.type}
            type="button"
            onClick={() => onSelect(item.type)}
            className="flex items-start gap-3 p-3 rounded-xl border border-[#E5E3DF] bg-[#FAF9F7] hover:bg-[#F3F0FF] hover:border-[#6B4EFF] text-left transition-colors cursor-pointer group"
          >
            <div className="w-8 h-8 rounded-lg bg-white border border-[#E5E3DF] group-hover:border-[#6B4EFF]/30 text-[#6B4EFF] flex items-center justify-center shrink-0">
              {TYPE_ICONS[item.type]}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium text-[#191919]">
                {item.label}
              </div>
              <div className="text-xs text-[#6B6B6B] line-clamp-1">
                {item.description}
              </div>
            </div>
          </button>
        ))}
      </div>
    </Modal>
  );
}

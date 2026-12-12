"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Copy, GripVertical, Trash2 } from "lucide-react";
import { Question } from "@/types/form";

interface SortableQuestionItemProps {
  question: Question;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

export function SortableQuestionItem({
  question,
  index,
  selected,
  onSelect,
  onDuplicate,
  onDelete,
}: SortableQuestionItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: question.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      onClick={onSelect}
      className={`group flex items-center gap-2 rounded-xl px-2.5 py-2.5 text-sm transition-colors cursor-pointer border ${
        selected
          ? "bg-[#F3F0FF] border-[#6B4EFF]/40 text-[#191919]"
          : "bg-white border-transparent hover:bg-[#FAF9F7] hover:border-[#E5E3DF] text-[#4A4A4A]"
      } ${isDragging ? "opacity-60 shadow-md z-20" : ""}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        onClick={(e) => e.stopPropagation()}
        className="p-1 text-[#A09E99] hover:text-[#191919] cursor-grab active:cursor-grabbing shrink-0"
        aria-label="Drag to reorder"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      <span
        className={`text-xs font-semibold w-5 shrink-0 ${
          selected ? "text-[#6B4EFF]" : "text-[#8C8A85]"
        }`}
      >
        {index + 1}
      </span>

      <div className="flex-1 min-w-0">
        <div className="truncate font-medium text-xs text-[#191919]">
          {question.title || "Untitled question"}
        </div>
        <div className="text-[10px] uppercase tracking-wider text-[#8C8A85]">
          {question.type.replace("_", " ")}
        </div>
      </div>

      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDuplicate();
          }}
          className="p-1 rounded hover:bg-white text-[#6B6B6B] hover:text-[#191919] cursor-pointer"
          title="Duplicate question"
          aria-label="Duplicate question"
        >
          <Copy className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="p-1 rounded hover:bg-red-50 text-[#6B6B6B] hover:text-red-600 cursor-pointer"
          title="Delete question"
          aria-label="Delete question"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import {
  ArrowLeft,
  Check,
  Eye,
  Globe,
  Loader2,
  Lock,
  Plus,
  AlertCircle,
  BarChart3,
  Link2,
  Settings,
} from "lucide-react";
import {
  addQuestion,
  deleteQuestion,
  getForm,
  publishForm,
  reorderQuestions,
  unpublishForm,
  updateForm,
  updateQuestion,
} from "@/lib/api";
import { FormDetail, Question, QuestionType } from "@/types/form";
import { QUESTION_TYPES } from "@/components/builder/questionTypes";
import { QuestionTypeModal } from "@/components/builder/QuestionTypeModal";
import { SortableQuestionItem } from "@/components/builder/SortableQuestionItem";
import { QuestionEditorCanvas } from "@/components/builder/QuestionEditorCanvas";
import { LivePreviewPanel } from "@/components/builder/LivePreviewPanel";
import { ToastContainer, ToastMessage } from "@/components/Toast";

function FormEditorContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const formId = Number(params.id);

  const [form, setForm] = useState<FormDetail | null>(null);
  const [selectedQuestionId, setSelectedQuestionId] = useState<number | null>(
    null
  );
  const [selectionRestored, setSelectionRestored] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"saved" | "saving">("saved");
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const titleSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const questionSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const addToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3000);
    },
    []
  );

  useEffect(() => {
    if (!params.id || Number.isNaN(formId)) {
      setError("Invalid form ID.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setSelectionRestored(false);

    getForm(formId)
      .then((data) => {
        if (!cancelled) {
          setForm(data);
          if (data.questions.length > 0) {
            const savedIdRaw = localStorage.getItem(
              `typeform_selected_question_${formId}`
            );
            const savedId = savedIdRaw !== null ? Number(savedIdRaw) : NaN;
            const exists =
              !Number.isNaN(savedId) &&
              data.questions.some((q) => Number(q.id) === savedId);
            setSelectedQuestionId(
              exists ? savedId : data.questions[0].id
            );
          } else {
            setSelectedQuestionId(null);
          }
          setSelectionRestored(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load form");
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [params.id, formId]);

  useEffect(() => {
    if (!selectionRestored || Number.isNaN(formId)) return;
    if (selectedQuestionId !== null) {
      localStorage.setItem(
        `typeform_selected_question_${formId}`,
        String(selectedQuestionId)
      );
    } else {
      localStorage.removeItem(`typeform_selected_question_${formId}`);
    }
  }, [formId, selectedQuestionId, selectionRestored]);

  const handleFormTitleChange = (newTitle: string) => {
    if (!form) return;
    setForm({ ...form, title: newTitle });
    setSaveState("saving");

    if (titleSaveTimer.current) clearTimeout(titleSaveTimer.current);
    titleSaveTimer.current = setTimeout(async () => {
      try {
        await updateForm(form.id, {
          title: newTitle.trim() || "Untitled form",
        });
        setSaveState("saved");
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : "Failed to save title",
          "error"
        );
        setSaveState("saved");
      }
    }, 500);
  };

  const handleTogglePublish = async () => {
    if (!form) return;
    setSaveState("saving");
    try {
      const updated =
        form.status === "published"
          ? await unpublishForm(form.id)
          : await publishForm(form.id);
      setForm(updated);
      addToast(
        updated.status === "published"
          ? "Form published"
          : "Form moved to drafts"
      );
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to update status",
        "error"
      );
    } finally {
      setSaveState("saved");
    }
  };

  const handleAddQuestion = async (type: QuestionType) => {
    if (!form) return;
    setShowTypeModal(false);
    setSaveState("saving");

    const meta = QUESTION_TYPES.find((t) => t.type === type);
    try {
      const created = await addQuestion(form.id, {
        title: meta?.defaultTitle || "Untitled question",
        description: "",
        type,
        required: false,
        options: meta?.defaultOptions || [],
        settings: meta?.defaultSettings || {},
      });
      setForm((prev) =>
        prev ? { ...prev, questions: [...prev.questions, created] } : prev
      );
      setSelectedQuestionId(created.id);
      addToast(`Added ${meta?.label || type} question`);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to add question",
        "error"
      );
    } finally {
      setSaveState("saved");
    }
  };

  const handleQuestionChange = (
    questionId: number,
    updates: Partial<Question>,
    immediate = false
  ) => {
    if (!form) return;
    setForm((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) =>
              q.id === questionId ? { ...q, ...updates } : q
            ),
          }
        : prev
    );
    setSaveState("saving");

    const persist = async () => {
      try {
        await updateQuestion(questionId, updates);
        setSaveState("saved");
      } catch (err) {
        addToast(
          err instanceof Error ? err.message : "Failed to save question",
          "error"
        );
        setSaveState("saved");
      }
    };

    if (questionSaveTimer.current) clearTimeout(questionSaveTimer.current);
    if (immediate) {
      persist();
    } else {
      questionSaveTimer.current = setTimeout(persist, 450);
    }
  };

  const handleDuplicateQuestion = async (question: Question) => {
    if (!form) return;
    setSaveState("saving");
    try {
      const created = await addQuestion(form.id, {
        title: `${question.title} (Copy)`,
        description: question.description,
        type: question.type,
        required: question.required,
        options: [...(question.options || [])],
        settings: { ...(question.settings || {}) },
      });
      setForm((prev) =>
        prev ? { ...prev, questions: [...prev.questions, created] } : prev
      );
      setSelectedQuestionId(created.id);
      addToast("Question duplicated");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to duplicate question",
        "error"
      );
    } finally {
      setSaveState("saved");
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    if (!form) return;
    setSaveState("saving");
    try {
      await deleteQuestion(questionId);
      const remaining = form.questions.filter((q) => q.id !== questionId);
      setForm({ ...form, questions: remaining });
      if (selectedQuestionId === questionId) {
        setSelectedQuestionId(remaining.length > 0 ? remaining[0].id : null);
      }
      addToast("Question deleted");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to delete question",
        "error"
      );
    } finally {
      setSaveState("saved");
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    if (!form) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = form.questions.findIndex((q) => q.id === active.id);
    const newIndex = form.questions.findIndex((q) => q.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(form.questions, oldIndex, newIndex).map(
      (q, idx) => ({ ...q, position: idx })
    );
    setForm({ ...form, questions: reordered });
    setSaveState("saving");

    try {
      await reorderQuestions(
        form.id,
        reordered.map((q) => q.id)
      );
      setSaveState("saved");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to reorder questions",
        "error"
      );
      setSaveState("saved");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] text-[#191919] flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-[#6B6B6B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6B4EFF]" />
          <span>Loading form builder...</span>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] text-[#191919] flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E3DF] bg-white p-8 text-center shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-[#191919] mb-1">
            Unable to load form
          </h1>
          <p className="text-sm text-[#6B6B6B] mb-6">
            {error || "The requested form could not be found."}
          </p>
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-2 rounded-lg bg-[#6B4EFF] hover:bg-[#583CE6] text-white text-sm font-medium px-4 py-2 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </button>
        </div>
      </div>
    );
  }

  const selectedIndex = form.questions.findIndex(
    (q) => q.id === selectedQuestionId
  );
  const selectedQuestion =
    selectedIndex >= 0 ? form.questions[selectedIndex] : null;

  return (
    <div className="h-screen flex flex-col bg-[#FAF9F7] text-[#191919] overflow-hidden">
      {/* Top Navigation */}
      <header className="h-14 border-b border-[#E5E3DF] bg-white px-4 md:px-6 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.push("/")}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A5A5A] hover:text-[#191919] px-2.5 py-1.5 rounded-lg hover:bg-[#F3F1ED] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>

          <span className="text-[#D6D3CD]">/</span>

          <input
            type="text"
            value={form.title}
            onChange={(e) => handleFormTitleChange(e.target.value)}
            aria-label="Form title"
            className="text-sm font-semibold text-[#191919] bg-transparent border-b border-transparent hover:border-[#E5E3DF] focus:border-[#6B4EFF] focus:outline-none px-1 py-0.5 min-w-[140px] max-w-xs truncate"
          />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#6B6B6B]">
            {saveState === "saving" ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6B4EFF]" />
                <span>Saving...</span>
              </>
            ) : (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span>Saved</span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={() => setShowSettingsModal(true)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[#E5E3DF] bg-white text-[#4A4A4A] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Settings</span>
          </button>

          <button
            type="button"
            onClick={() => router.push(`/forms/${form.id}/results`)}
            className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[#E5E3DF] bg-white text-[#4A4A4A] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Results</span>
          </button>

          {form.status === "published" && (
            <button
              type="button"
              onClick={() => {
                const url = `${window.location.origin}/form/${form.public_id}`;
                navigator.clipboard.writeText(url);
                addToast("Public link copied");
              }}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-[#E5E3DF] bg-white text-[#4A4A4A] hover:bg-[#FAF9F7] transition-colors cursor-pointer"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Copy link</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors cursor-pointer ${
              showPreview
                ? "border-[#6B4EFF]/40 bg-[#F3F0FF] text-[#6B4EFF]"
                : "border-[#E5E3DF] bg-white text-[#4A4A4A] hover:bg-[#FAF9F7]"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <button
            type="button"
            onClick={handleTogglePublish}
            className={`inline-flex items-center gap-1.5 text-xs font-medium px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer ${
              form.status === "published"
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-[#6B4EFF] hover:bg-[#583CE6] text-white"
            }`}
          >
            {form.status === "published" ? (
              <>
                <Globe className="w-3.5 h-3.5" />
                <span>Published</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5" />
                <span>Publish</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Three-Panel Builder */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Sidebar: Questions */}
        <aside className="w-64 md:w-72 border-r border-[#E5E3DF] bg-white flex flex-col shrink-0">
          <div className="p-3 border-b border-[#E5E3DF] flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-[#6B6B6B]">
              Questions ({form.questions.length})
            </span>
            <button
              type="button"
              onClick={() => setShowTypeModal(true)}
              className="inline-flex items-center gap-1 text-xs font-medium text-white bg-[#6B4EFF] hover:bg-[#583CE6] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {form.questions.length === 0 ? (
              <div className="text-center py-10 px-4">
                <p className="text-xs text-[#6B6B6B] mb-3">
                  No questions yet.
                </p>
                <button
                  type="button"
                  onClick={() => setShowTypeModal(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6B4EFF] hover:text-[#583CE6] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add your first question</span>
                </button>
              </div>
            ) : (
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={form.questions.map((q) => q.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {form.questions.map((q, idx) => (
                    <SortableQuestionItem
                      key={q.id}
                      question={q}
                      index={idx}
                      selected={q.id === selectedQuestionId}
                      onSelect={() => setSelectedQuestionId(q.id)}
                      onDuplicate={() => handleDuplicateQuestion(q)}
                      onDelete={() => handleDeleteQuestion(q.id)}
                    />
                  ))}
                </SortableContext>
              </DndContext>
            )}
          </div>
        </aside>

        {/* Center: Question Editor Canvas */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10 flex items-start justify-center">
          {selectedQuestion ? (
            <QuestionEditorCanvas
              question={selectedQuestion}
              index={selectedIndex}
              onChange={(updates, immediate) =>
                handleQuestionChange(selectedQuestion.id, updates, immediate)
              }
            />
          ) : (
            <div className="max-w-md w-full rounded-2xl border border-dashed border-[#D6D3CD] bg-white p-10 text-center my-auto">
              <h2 className="text-base font-semibold text-[#191919] mb-1">
                Start building your form
              </h2>
              <p className="text-xs text-[#6B6B6B] mb-5">
                Add a question from the left panel to begin editing.
              </p>
              <button
                type="button"
                onClick={() => setShowTypeModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B4EFF] hover:bg-[#583CE6] text-white text-xs font-medium px-4 py-2 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add question</span>
              </button>
            </div>
          )}
        </main>

        {/* Right Sidebar: Live Preview */}
        {showPreview && (
          <aside className="fixed inset-y-14 right-0 z-30 w-full max-w-sm lg:static lg:inset-auto lg:z-auto lg:w-80 xl:w-96 border-l border-[#E5E3DF] bg-white flex flex-col shrink-0 shadow-xl lg:shadow-none">
            <LivePreviewPanel
              question={selectedQuestion}
              index={selectedIndex >= 0 ? selectedIndex : 0}
            />
          </aside>
        )}
      </div>

      <QuestionTypeModal
        open={showTypeModal}
        onClose={() => setShowTypeModal(false)}
        onSelect={handleAddQuestion}
      />

      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            onClick={() => setShowSettingsModal(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-[1px]"
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E5E3DF] bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#191919]">
                Form Settings
              </h2>
              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="text-xs text-[#6B6B6B] hover:text-[#191919] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="space-y-3">
              <div className="rounded-xl border border-[#E5E3DF] bg-[#FAF9F7] p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-[#191919]">
                    Theme Settings
                  </span>
                  <span className="text-[10px] font-medium bg-white border border-[#E5E3DF] px-2 py-0.5 rounded">
                    Default
                  </span>
                </div>
                <p className="text-xs text-[#6B6B6B]">
                  Warm neutral background (#FAF9F7) with Typeform purple accent
                  (#6B4EFF). Custom themes coming soon.
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E3DF] bg-[#FAF9F7] p-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold text-[#191919]">
                    Thank-You Screen
                  </span>
                  <span className="text-[10px] font-medium bg-white border border-[#E5E3DF] px-2 py-0.5 rounded">
                    Active
                  </span>
                </div>
                <p className="text-xs text-[#6B6B6B]">
                  Displays &ldquo;Thank you! Your response has been
                  recorded.&rdquo; upon submission. Custom redirects coming soon.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </div>
  );
}

export default function FormEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F7] text-[#191919] flex items-center justify-center p-6">
          <p className="text-sm text-[#6B6B6B]">Loading form builder...</p>
        </div>
      }
    >
      <FormEditorContent />
    </Suspense>
  );
}

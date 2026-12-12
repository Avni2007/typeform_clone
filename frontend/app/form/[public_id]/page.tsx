"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  Loader2,
  Star,
} from "lucide-react";
import { getPublicForm, submitPublicResponse } from "@/lib/api";
import { FormDetail, Question } from "@/types/form";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isEmptyValue(val: unknown): boolean {
  if (val === undefined || val === null) return true;
  if (typeof val === "string" && val.trim() === "") return true;
  return false;
}

function PublicFormContent() {
  const params = useParams<{ public_id: string }>();
  const publicId = params.public_id;

  const [form, setForm] = useState<FormDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, unknown>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!publicId) {
      setError("Invalid form link.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getPublicForm(publicId)
      .then((data) => {
        if (!cancelled) {
          setForm(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "This form is unavailable or unpublished."
          );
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
  }, [publicId]);

  const validateQuestion = useCallback(
    (q: Question, val: unknown): string | null => {
      if (q.required && isEmptyValue(val)) {
        return "This question is required.";
      }
      if (!isEmptyValue(val)) {
        if (q.type === "email") {
          if (typeof val !== "string" || !EMAIL_REGEX.test(val.trim())) {
            return "Please enter a valid email address.";
          }
        } else if (q.type === "number") {
          const num = Number(val);
          if (Number.isNaN(num)) {
            return "Please enter a valid number.";
          }
        }
      }
      return null;
    },
    []
  );

  const handleSubmit = useCallback(async () => {
    if (!form || submitting || submitted) return;
    const currentQ = form.questions[currentIndex];
    if (currentQ) {
      const err = validateQuestion(currentQ, answers[currentQ.id]);
      if (err) {
        setValidationError(err);
        return;
      }
    }

    setSubmitting(true);
    setValidationError(null);
    try {
      const payload = form.questions.map((q) => ({
        question_id: q.id,
        value: answers[q.id] ?? null,
      }));
      await submitPublicResponse(form.public_id, payload);
      setSubmitted(true);
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : "Failed to submit response."
      );
    } finally {
      setSubmitting(false);
    }
  }, [form, submitting, submitted, currentIndex, answers, validateQuestion]);

  const handleNext = useCallback(() => {
    if (!form) return;
    const currentQ = form.questions[currentIndex];
    if (currentQ) {
      const err = validateQuestion(currentQ, answers[currentQ.id]);
      if (err) {
        setValidationError(err);
        return;
      }
    }
    setValidationError(null);

    if (currentIndex < form.questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      handleSubmit();
    }
  }, [form, currentIndex, answers, validateQuestion, handleSubmit]);

  const handlePrevious = useCallback(() => {
    setValidationError(null);
    setCurrentIndex((i) => Math.max(0, i - 1));
  }, []);

  useEffect(() => {
    if (!form || submitted || loading || error) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const activeTag = (activeEl?.tagName || "").toLowerCase();
      const isNumberInput =
        activeTag === "input" &&
        (activeEl as HTMLInputElement).type === "number";
      const currentQ = form.questions[currentIndex];

      if (e.key === "Enter") {
        if (currentQ?.type === "long_text" && activeTag === "textarea") {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            handleNext();
          }
          return;
        }
        if (activeTag === "select" || activeTag === "button" || activeTag === "a") {
          return;
        }
        e.preventDefault();
        handleNext();
      } else if (
        e.key === "ArrowDown" &&
        activeTag !== "textarea" &&
        activeTag !== "select" &&
        !isNumberInput
      ) {
        e.preventDefault();
        handleNext();
      } else if (
        e.key === "ArrowUp" &&
        activeTag !== "textarea" &&
        activeTag !== "select" &&
        !isNumberInput
      ) {
        e.preventDefault();
        handlePrevious();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [form, submitted, loading, error, currentIndex, handleNext, handlePrevious]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm text-[#6B6B6B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6B4EFF]" />
          <span>Loading form...</span>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E3DF] bg-white p-8 text-center shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-[#191919] mb-1">
            Form unavailable
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            {error || "This form does not exist or is not currently published."}
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="max-w-lg w-full rounded-2xl border border-[#E5E3DF] bg-white p-10 text-center shadow-sm"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#191919] mb-2">
            Thank you!
          </h1>
          <p className="text-sm text-[#5A5A5A]">
            Your response to <span className="font-medium">{form.title}</span>{" "}
            has been recorded.
          </p>
        </motion.div>
      </div>
    );
  }

  if (form.questions.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E3DF] bg-white p-8 text-center shadow-sm">
          <h1 className="text-lg font-semibold text-[#191919] mb-1">
            {form.title}
          </h1>
          <p className="text-sm text-[#6B6B6B]">
            This form doesn&apos;t have any questions yet.
          </p>
        </div>
      </div>
    );
  }

  const question = form.questions[currentIndex];
  const total = form.questions.length;
  const progress = ((currentIndex + 1) / total) * 100;
  const currentVal = answers[question.id];
  const isLast = currentIndex === total - 1;

  const setAnswer = (val: unknown) => {
    setValidationError(null);
    setAnswers((prev) => ({ ...prev, [question.id]: val }));
  };

  const renderInput = () => {
    switch (question.type) {
      case "short_text":
        return (
          <input
            type="text"
            autoFocus
            value={(currentVal as string) || ""}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Type your answer here..."
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-3 text-xl text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none transition-colors"
          />
        );
      case "long_text":
        return (
          <textarea
            rows={4}
            autoFocus
            value={(currentVal as string) || ""}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Type your detailed answer here..."
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-3 text-lg text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none resize-none transition-colors"
          />
        );
      case "email":
        return (
          <input
            type="email"
            autoFocus
            value={(currentVal as string) || ""}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="name@example.com"
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-3 text-xl text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none transition-colors"
          />
        );
      case "number":
        return (
          <input
            type="number"
            autoFocus
            value={currentVal !== undefined && currentVal !== null ? String(currentVal) : ""}
            onChange={(e) =>
              setAnswer(e.target.value === "" ? "" : Number(e.target.value))
            }
            placeholder="0"
            className="w-full bg-transparent border-b-2 border-[#D6D3CD] focus:border-[#6B4EFF] py-3 text-xl text-[#191919] placeholder:text-[#B0ADA7] focus:outline-none transition-colors"
          />
        );
      case "multiple_choice":
        return (
          <div className="space-y-2.5">
            {(question.options || []).map((opt, idx) => {
              const active = currentVal === opt;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAnswer(opt)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl border text-base text-left transition-all cursor-pointer ${
                    active
                      ? "border-[#6B4EFF] bg-[#F3F0FF] text-[#191919] font-medium shadow-xs"
                      : "border-[#D6D3CD] bg-white hover:bg-[#FAF9F7] text-[#191919]"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-md border text-xs font-semibold flex items-center justify-center shrink-0 ${
                        active
                          ? "bg-[#6B4EFF] border-[#6B4EFF] text-white"
                          : "border-[#D6D3CD] text-[#6B6B6B]"
                      }`}
                    >
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span className="truncate">{opt}</span>
                  </div>
                  {active && <Check className="w-4 h-4 text-[#6B4EFF] shrink-0" />}
                </button>
              );
            })}
          </div>
        );
      case "dropdown":
        return (
          <select
            value={(currentVal as string) || ""}
            onChange={(e) => setAnswer(e.target.value)}
            className="w-full rounded-xl border border-[#D6D3CD] bg-white px-4 py-3.5 text-base text-[#191919] focus:border-[#6B4EFF] focus:outline-none"
          >
            <option value="">Select an option...</option>
            {(question.options || []).map((opt, idx) => (
              <option key={idx} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );
      case "yes_no":
        return (
          <div className="flex gap-3 max-w-sm">
            {[
              { label: "Yes", val: true },
              { label: "No", val: false },
            ].map((item) => {
              const active = currentVal === item.val;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setAnswer(item.val)}
                  className={`flex-1 py-3.5 px-5 rounded-xl border text-base font-medium transition-all cursor-pointer ${
                    active
                      ? "border-[#6B4EFF] bg-[#F3F0FF] text-[#6B4EFF]"
                      : "border-[#D6D3CD] bg-white hover:bg-[#FAF9F7] text-[#191919]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        );
      case "rating": {
        const maxRating = Number(question.settings?.max) || 5;
        const ratingVal = Number(currentVal) || 0;
        return (
          <div className="flex items-center gap-2.5">
            {Array.from({ length: maxRating }, (_, i) => i + 1).map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setAnswer(star)}
                className="p-2 rounded-xl hover:bg-[#F3F0FF] transition-colors cursor-pointer"
                aria-label={`Rate ${star}`}
              >
                <Star
                  className={`w-8 h-8 ${
                    star <= ratingVal
                      ? "fill-[#6B4EFF] text-[#6B4EFF]"
                      : "text-[#D6D3CD]"
                  }`}
                />
              </button>
            ))}
          </div>
        );
      }
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#191919] flex flex-col">
      {/* Top Progress Bar */}
      <div className="fixed top-0 left-0 right-0 h-1 bg-[#E5E3DF] z-30">
        <motion.div
          className="h-full bg-[#6B4EFF]"
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 0.25 }}
        />
      </div>

      {/* Header */}
      <header className="px-6 py-4 flex items-center justify-between text-xs text-[#6B6B6B]">
        <span className="font-medium text-[#191919] truncate">{form.title}</span>
        <span>
          {currentIndex + 1} of {total}
        </span>
      </header>

      {/* Question Area */}
      <main className="flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-2xl">
          <AnimatePresence mode="wait">
            <motion.div
              key={question.id}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -18 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold text-[#6B4EFF] mb-3">
                <span>{currentIndex + 1}</span>
                <span>&rarr;</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#191919] mb-2">
                {question.title}
                {question.required && (
                  <span className="text-red-500 ml-1" title="Required">
                    *
                  </span>
                )}
              </h1>

              {question.description && (
                <p className="text-base text-[#5A5A5A] mb-8">
                  {question.description}
                </p>
              )}

              <div className="mt-6">{renderInput()}</div>

              {validationError && (
                <p className="mt-3 text-sm text-red-600 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{validationError}</span>
                </p>
              )}

              <div className="mt-8 flex items-center gap-4">
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#6B4EFF] hover:bg-[#583CE6] disabled:opacity-60 text-white text-sm font-medium px-6 py-3 transition-colors cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : isLast ? (
                    <span>Submit</span>
                  ) : (
                    <span>OK</span>
                  )}
                </button>

                <span className="hidden sm:inline text-xs text-[#8C8A85]">
                  press{" "}
                  <kbd className="px-1.5 py-0.5 rounded border border-[#D6D3CD] bg-white text-[#191919] font-sans">
                    {question.type === "long_text" ? "Ctrl + Enter" : "Enter"}
                  </kbd>
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Bottom Navigation */}
      <footer className="px-6 py-4 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={handlePrevious}
          disabled={currentIndex === 0}
          className="p-2 rounded-lg border border-[#E5E3DF] bg-white text-[#191919] disabled:opacity-40 hover:bg-[#F3F1ED] transition-colors cursor-pointer"
          aria-label="Previous question"
          title="Previous (Arrow Up)"
        >
          <ArrowUp className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleNext}
          disabled={submitting}
          className="p-2 rounded-lg border border-[#E5E3DF] bg-white text-[#191919] disabled:opacity-40 hover:bg-[#F3F1ED] transition-colors cursor-pointer"
          aria-label="Next question"
          title="Next (Arrow Down)"
        >
          <ArrowDown className="w-4 h-4" />
        </button>
      </footer>
    </div>
  );
}

export default function PublicFormPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
          <p className="text-sm text-[#6B6B6B]">Loading form...</p>
        </div>
      }
    >
      <PublicFormContent />
    </Suspense>
  );
}

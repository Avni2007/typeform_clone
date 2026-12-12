"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Inbox,
  Loader2,
  Pencil,
  Star,
  Download,
  Search,
} from "lucide-react";
import { getFormResults } from "@/lib/api";
import { FormResults, ResponseDetail } from "@/types/form";
import { Modal } from "@/components/Modal";

function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatAnswerValue(val: unknown): string {
  if (val === null || val === undefined || val === "") return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  return String(val);
}

function FormResultsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const formId = Number(params.id);

  const [results, setResults] = useState<FormResults | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedResponse, setSelectedResponse] =
    useState<ResponseDetail | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!params.id || Number.isNaN(formId)) {
      setError("Invalid form ID.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getFormResults(formId)
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to load results"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [params.id, formId]);

  const handleExportCsv = () => {
    if (!results || results.responses.length === 0) return;
    const headers = [
      "Response ID",
      "Submitted At",
      ...results.analytics.map((q) => q.title),
    ];
    const rows = results.responses.map((resp) => {
      const ansMap = new Map(
        resp.answers.map((a) => [a.question_id, formatAnswerValue(a.value)])
      );
      return [
        String(resp.id),
        resp.submitted_at,
        ...results.analytics.map((q) => ansMap.get(q.question_id) ?? ""),
      ];
    });
    const csv = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${results.form_title.toLowerCase().replace(/\s+/g, "-")}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredResponses = results
    ? results.responses.filter((resp) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return resp.answers.some((a) =>
          formatAnswerValue(a.value).toLowerCase().includes(q)
        );
      })
    : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm text-[#6B6B6B]">
          <Loader2 className="w-4 h-4 animate-spin text-[#6B4EFF]" />
          <span>Loading results...</span>
        </div>
      </div>
    );
  }

  if (error || !results) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E3DF] bg-white p-8 text-center shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-5 h-5" />
          </div>
          <h1 className="text-lg font-semibold text-[#191919] mb-1">
            Unable to load results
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

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#191919] flex flex-col">
      {/* Top Bar */}
      <header className="h-14 border-b border-[#E5E3DF] bg-white px-4 md:px-6 flex items-center justify-between gap-4">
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
          <h1 className="text-sm font-semibold text-[#191919] truncate">
            {results.form_title} &mdash; Results
          </h1>
        </div>

        <button
          type="button"
          onClick={() => router.push(`/forms/${results.form_id}/edit`)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4A4A4A] hover:text-[#191919] border border-[#E5E3DF] bg-white hover:bg-[#FAF9F7] px-3 py-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
        >
          <Pencil className="w-3.5 h-3.5" />
          <span>Edit form</span>
        </button>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto p-6 md:p-10 space-y-8">
        {/* Summary Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#191919]">
              {results.form_title}
            </h2>
            <p className="text-sm text-[#6B6B6B] mt-1">
              Question-level analytics and individual submissions.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-[#E5E3DF] bg-white px-4 py-2.5 self-start">
            <BarChart3 className="w-4 h-4 text-[#6B4EFF]" />
            <span className="text-sm font-semibold text-[#191919]">
              {results.total_responses}
            </span>
            <span className="text-xs text-[#6B6B6B]">
              {results.total_responses === 1 ? "Response" : "Responses"}
            </span>
          </div>
        </div>

        {results.total_responses === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D6D3CD] bg-white p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#F3F0FF] text-[#6B4EFF] flex items-center justify-center mx-auto mb-4">
              <Inbox className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-[#191919] mb-1">
              No responses yet
            </h3>
            <p className="text-sm text-[#6B6B6B] max-w-sm mx-auto">
              Share your published form link to start collecting responses.
            </p>
          </div>
        ) : (
          <>
            {/* Question-Level Analytics */}
            <section>
              <h3 className="text-sm font-semibold text-[#191919] mb-4">
                Question Summary
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {results.analytics.map((item, idx) => (
                  <div
                    key={item.question_id}
                    className="rounded-2xl border border-[#E5E3DF] bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div>
                        <span className="text-[11px] font-semibold text-[#6B4EFF] uppercase tracking-wider">
                          Q{idx + 1} &middot; {item.type.replace("_", " ")}
                        </span>
                        <h4 className="text-sm font-semibold text-[#191919] mt-0.5">
                          {item.title}
                        </h4>
                      </div>
                      <span className="text-xs text-[#6B6B6B] shrink-0">
                        {item.total_answered} answered
                      </span>
                    </div>

                    {item.type === "rating" && item.average !== null && (
                      <div className="flex items-center gap-2 mb-3 text-sm font-medium text-[#191919]">
                        <Star className="w-4 h-4 fill-[#6B4EFF] text-[#6B4EFF]" />
                        <span>Average: {item.average} / 5</span>
                      </div>
                    )}

                    {item.counts && (
                      <div className="space-y-2 mt-2">
                        {Object.entries(item.counts).map(([label, count]) => {
                          const pct =
                            item.total_answered > 0
                              ? Math.round((count / item.total_answered) * 100)
                              : 0;
                          return (
                            <div key={label} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-[#191919] truncate">
                                  {item.type === "rating"
                                    ? `${label} ★`
                                    : label}
                                </span>
                                <span className="text-[#6B6B6B] shrink-0">
                                  {count} ({pct}%)
                                </span>
                              </div>
                              <div className="h-1.5 rounded-full bg-[#F3F1ED] overflow-hidden">
                                <div
                                  className="h-full bg-[#6B4EFF] rounded-full"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Responses Table */}
            <section>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <h3 className="text-sm font-semibold text-[#191919]">
                  Individual Responses ({filteredResponses.length})
                </h3>
                <div className="flex items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#8C8A85] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Filter answers..."
                      className="pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E5E3DF] rounded-lg focus:outline-none focus:border-[#6B4EFF]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleExportCsv}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#191919] border border-[#E5E3DF] bg-white hover:bg-[#FAF9F7] px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export CSV</span>
                  </button>
                </div>
              </div>
              <div className="rounded-2xl border border-[#E5E3DF] bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[#E5E3DF] bg-[#FAF9F7] text-xs font-medium text-[#6B6B6B]">
                        <th className="py-3 px-4">Response</th>
                        <th className="py-3 px-4">Submitted</th>
                        <th className="py-3 px-4">Answers</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EEEA] text-sm">
                      {filteredResponses.map((resp, idx) => (
                        <tr
                          key={resp.id}
                          onClick={() => setSelectedResponse(resp)}
                          className="hover:bg-[#FAF9F7] transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4 font-medium text-[#6B4EFF]">
                            #{results.responses.length - idx}
                          </td>
                          <td className="py-3.5 px-4 text-[#5A5A5A] whitespace-nowrap">
                            {formatDateTime(resp.submitted_at)}
                          </td>
                          <td className="py-3.5 px-4 text-[#191919] truncate max-w-md">
                            {resp.answers
                              .slice(0, 2)
                              .map((a) => formatAnswerValue(a.value))
                              .join(" · ") || "No answers"}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      {/* Individual Response Modal */}
      <Modal
        open={selectedResponse !== null}
        onClose={() => setSelectedResponse(null)}
        title={`Response #${selectedResponse?.id ?? ""}`}
        description={
          selectedResponse
            ? `Submitted on ${formatDateTime(selectedResponse.submitted_at)}`
            : undefined
        }
      >
        <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
          {selectedResponse?.answers.map((ans) => (
            <div
              key={ans.id}
              className="rounded-xl border border-[#E5E3DF] bg-[#FAF9F7] p-3.5"
            >
              <div className="text-xs font-medium text-[#6B6B6B] mb-1">
                {ans.question_title}
              </div>
              <div className="text-sm font-medium text-[#191919]">
                {formatAnswerValue(ans.value)}
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}

export default function FormResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#FAF9F7] flex items-center justify-center p-6">
          <p className="text-sm text-[#6B6B6B]">Loading results...</p>
        </div>
      }
    >
      <FormResultsContent />
    </Suspense>
  );
}

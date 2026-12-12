"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FileText,
  FolderKanban,
  Globe,
  Lock,
  MoreHorizontal,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Copy,
  Pencil,
  Users,
  MessageSquare,
  BarChart3,
  Link2,
  ExternalLink,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import {
  createForm,
  deleteForm,
  duplicateForm,
  getMe,
  listForms,
  logout,
  publishForm,
  unpublishForm,
  updateForm,
} from "@/lib/api";
import { FormSummary } from "@/types/form";
import { ToastContainer, ToastMessage } from "@/components/Toast";
import { Modal } from "@/components/Modal";

type FilterTab = "all" | "draft" | "published";

function formatRelativeDate(isoDate: string): string {
  const date = new Date(isoDate);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function DashboardPage() {
  const router = useRouter();
  const [forms, setForms] = useState<FormSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [creating, setCreating] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // Modals
  const [renameTarget, setRenameTarget] = useState<FormSummary | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);
  const [submittingModal, setSubmittingModal] = useState(false);

  // Toasts
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = useCallback(
    (message: string, type: "success" | "error" = "success") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3500);
    },
    []
  );

  const fetchForms = useCallback(async () => {
    try {
      const me = await getMe();
      setUserEmail(me.email);
      const data = await listForms();
      setForms(data);
    } catch (err) {
      const status = (err as Error & { status?: number })?.status;
      if (status === 401) {
        router.push("/login");
        return;
      }
      addToast(
        err instanceof Error ? err.message : "Failed to load forms",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [addToast, router]);

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  useEffect(() => {
    fetchForms();
  }, [fetchForms]);

  useEffect(() => {
    const handleClickOutside = () => setOpenMenuId(null);
    if (openMenuId !== null) {
      window.addEventListener("click", handleClickOutside);
      return () => window.removeEventListener("click", handleClickOutside);
    }
  }, [openMenuId]);

  const stats = useMemo(() => {
    const published = forms.filter((f) => f.status === "published").length;
    const drafts = forms.length - published;
    const totalResponses = forms.reduce((sum, f) => sum + f.response_count, 0);
    return { total: forms.length, published, drafts, totalResponses };
  }, [forms]);

  const filteredForms = useMemo(() => {
    return forms.filter((form) => {
      const matchesFilter = filter === "all" || form.status === filter;
      const matchesSearch =
        !searchQuery.trim() ||
        form.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (form.description || "")
          .toLowerCase()
          .includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [forms, filter, searchQuery]);

  const handleCreateForm = async () => {
    setCreating(true);
    try {
      const created = await createForm("Untitled form", "");
      setForms((prev) => [
        {
          id: created.id,
          title: created.title,
          description: created.description,
          status: created.status,
          public_id: created.public_id,
          created_at: created.created_at,
          updated_at: created.updated_at,
          response_count: created.response_count,
          question_count: created.questions.length,
        },
        ...prev,
      ]);
      addToast("New form created");
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to create form",
        "error"
      );
    } finally {
      setCreating(false);
    }
  };

  const handleDuplicate = async (form: FormSummary) => {
    setOpenMenuId(null);
    try {
      const copy = await duplicateForm(form.id);
      setForms((prev) => [
        {
          id: copy.id,
          title: copy.title,
          description: copy.description,
          status: copy.status,
          public_id: copy.public_id,
          created_at: copy.created_at,
          updated_at: copy.updated_at,
          response_count: copy.response_count,
          question_count: copy.questions.length,
        },
        ...prev,
      ]);
      addToast(`Duplicated "${form.title}"`);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to duplicate form",
        "error"
      );
    }
  };

  const handleTogglePublish = async (form: FormSummary) => {
    setOpenMenuId(null);
    try {
      const updated =
        form.status === "published"
          ? await unpublishForm(form.id)
          : await publishForm(form.id);
      setForms((prev) =>
        prev.map((f) =>
          f.id === form.id
            ? {
                ...f,
                status: updated.status,
                updated_at: updated.updated_at,
              }
            : f
        )
      );
      addToast(
        updated.status === "published"
          ? `"${form.title}" is now published`
          : `"${form.title}" moved to drafts`
      );
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to update status",
        "error"
      );
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget) return;
    setSubmittingModal(true);
    try {
      const updated = await updateForm(renameTarget.id, {
        title: renameValue.trim() || "Untitled form",
      });
      setForms((prev) =>
        prev.map((f) =>
          f.id === renameTarget.id
            ? { ...f, title: updated.title, updated_at: updated.updated_at }
            : f
        )
      );
      addToast("Form renamed");
      setRenameTarget(null);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to rename form",
        "error"
      );
    } finally {
      setSubmittingModal(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setSubmittingModal(true);
    try {
      await deleteForm(deleteTarget.id);
      setForms((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      addToast(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
    } catch (err) {
      addToast(
        err instanceof Error ? err.message : "Failed to delete form",
        "error"
      );
    } finally {
      setSubmittingModal(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#191919] flex">
      {/* Minimal Sidebar */}
      <aside className="hidden md:flex w-60 flex-col border-r border-[#E5E3DF] bg-white px-4 py-6 shrink-0">
        <div className="flex items-center gap-2.5 px-2 mb-8">
          <div className="w-7 h-7 rounded-lg bg-[#6B4EFF] flex items-center justify-center text-white font-semibold text-sm">
            T
          </div>
          <span className="font-semibold tracking-tight text-base text-[#191919]">
            Typeform
          </span>
        </div>

        <nav className="flex-1 space-y-1">
          <div className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#8C8A85]">
            Workspace
          </div>
          <button
            type="button"
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F3F0FF] text-[#6B4EFF] font-medium text-sm"
          >
            <FolderKanban className="w-4 h-4" />
            <span>My Forms</span>
          </button>

          <div className="pt-6 px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#8C8A85]">
            Coming Soon
          </div>
          <div className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[#8C8A85] text-sm cursor-not-allowed">
            <span className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4" />
              <span>Integrations</span>
            </span>
            <span className="text-[10px] font-medium bg-[#F3F1ED] px-1.5 py-0.5 rounded">
              Soon
            </span>
          </div>
          <div className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[#8C8A85] text-sm cursor-not-allowed">
            <span className="flex items-center gap-2.5">
              <Users className="w-4 h-4" />
              <span>Team</span>
            </span>
            <span className="text-[10px] font-medium bg-[#F3F1ED] px-1.5 py-0.5 rounded">
              Soon
            </span>
          </div>
        </nav>

        <div className="pt-4 border-t border-[#E5E3DF] px-2 space-y-2">
          <div className="text-xs font-medium text-[#191919] truncate">
            {userEmail || "Creator Workspace"}
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 text-xs text-[#6B6B6B] hover:text-red-600 py-1 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-black/30"
          />
          <aside className="relative z-10 w-64 bg-white h-full flex flex-col px-4 py-6 border-r border-[#E5E3DF]">
            <div className="flex items-center justify-between px-2 mb-8">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-[#6B4EFF] flex items-center justify-center text-white font-semibold text-sm">
                  T
                </div>
                <span className="font-semibold tracking-tight text-base text-[#191919]">
                  Typeform
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1 text-[#6B6B6B] hover:text-[#191919]"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#F3F0FF] text-[#6B4EFF] font-medium text-sm"
              >
                <FolderKanban className="w-4 h-4" />
                <span>My Forms</span>
              </button>
            </nav>
            <div className="pt-4 border-t border-[#E5E3DF] px-2 space-y-2">
              <div className="text-xs font-medium text-[#191919] truncate">
                {userEmail || "Creator Workspace"}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-2 text-xs text-[#6B6B6B] hover:text-red-600 py-1"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="h-16 border-b border-[#E5E3DF] bg-white px-4 md:px-6 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="md:hidden p-2 rounded-lg text-[#5A5A5A] hover:bg-[#F3F1ED]"
            aria-label="Open navigation"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="relative w-full max-w-md">
            <Search className="w-4 h-4 text-[#8C8A85] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search forms..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-[#FAF9F7] border border-[#E5E3DF] rounded-lg focus:outline-none focus:border-[#6B4EFF] focus:bg-white transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleCreateForm}
            disabled={creating}
            className="inline-flex items-center gap-2 rounded-lg bg-[#6B4EFF] hover:bg-[#583CE6] disabled:opacity-60 text-white text-sm font-medium px-4 py-2 transition-colors shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{creating ? "Creating..." : "Create new form"}</span>
          </button>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-6 md:p-10 max-w-6xl w-full mx-auto">
          {/* Analytics Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="rounded-2xl border border-[#E5E3DF] bg-white p-4">
              <div className="text-xs text-[#6B6B6B]">Total forms</div>
              <div className="text-2xl font-semibold text-[#191919] mt-1">
                {stats.total}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E5E3DF] bg-white p-4">
              <div className="text-xs text-[#6B6B6B]">Published</div>
              <div className="text-2xl font-semibold text-emerald-600 mt-1">
                {stats.published}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E5E3DF] bg-white p-4">
              <div className="text-xs text-[#6B6B6B]">Drafts</div>
              <div className="text-2xl font-semibold text-[#5A5A5A] mt-1">
                {stats.drafts}
              </div>
            </div>
            <div className="rounded-2xl border border-[#E5E3DF] bg-white p-4">
              <div className="text-xs text-[#6B6B6B]">Total responses</div>
              <div className="text-2xl font-semibold text-[#6B4EFF] mt-1">
                {stats.totalResponses}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#191919]">
                My Forms
              </h1>
              <p className="text-sm text-[#6B6B6B] mt-1">
                Create, manage, and publish your conversational forms.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="inline-flex items-center rounded-lg border border-[#E5E3DF] bg-white p-1 self-start">
              {(["all", "draft", "published"] as FilterTab[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer ${
                    filter === tab
                      ? "bg-[#6B4EFF] text-white"
                      : "text-[#5A5A5A] hover:text-[#191919]"
                  }`}
                >
                  {tab === "all"
                    ? "All"
                    : tab === "draft"
                    ? "Drafts"
                    : "Published"}
                </button>
              ))}
            </div>
          </div>

          {/* Forms Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-44 rounded-2xl border border-[#E5E3DF] bg-white p-6 animate-pulse"
                >
                  <div className="h-5 w-2/3 bg-[#F3F1ED] rounded mb-3" />
                  <div className="h-4 w-full bg-[#F3F1ED] rounded mb-2" />
                  <div className="h-4 w-1/2 bg-[#F3F1ED] rounded" />
                </div>
              ))}
            </div>
          ) : filteredForms.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D6D3CD] bg-white p-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-[#F3F0FF] text-[#6B4EFF] flex items-center justify-center mx-auto mb-4">
                <FileText className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-[#191919] mb-1">
                {searchQuery || filter !== "all"
                  ? "No matching forms"
                  : "No forms yet"}
              </h2>
              <p className="text-sm text-[#6B6B6B] max-w-sm mx-auto mb-6">
                {searchQuery || filter !== "all"
                  ? "Try adjusting your search or filter to find what you're looking for."
                  : "Get started by creating your first conversational form."}
              </p>
              {!searchQuery && filter === "all" && (
                <button
                  type="button"
                  onClick={handleCreateForm}
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#6B4EFF] hover:bg-[#583CE6] text-white text-sm font-medium px-4 py-2 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create new form</span>
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredForms.map((form) => (
                <div
                  key={form.id}
                  onClick={() => router.push(`/forms/${form.id}/edit`)}
                  className="group relative rounded-2xl border border-[#E5E3DF] bg-white p-6 hover:border-[#C9C5BD] hover:shadow-sm transition-all flex flex-col justify-between min-h-[180px] cursor-pointer"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          form.status === "published"
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                            : "bg-[#F3F1ED] text-[#5A5A5A] border border-[#E5E3DF]"
                        }`}
                      >
                        {form.status === "published" ? (
                          <Globe className="w-3 h-3" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                        <span className="capitalize">{form.status}</span>
                      </span>

                      {/* Context Menu Trigger */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(
                              openMenuId === form.id ? null : form.id
                            );
                          }}
                          className="p-1.5 rounded-lg text-[#6B6B6B] hover:bg-[#F3F1ED] hover:text-[#191919] transition-colors cursor-pointer"
                          aria-label={`Actions for ${form.title}`}
                        >
                          <MoreHorizontal className="w-4 h-4" />
                        </button>

                        {openMenuId === form.id && (
                          <div
                            onClick={(e) => e.stopPropagation()}
                            className="absolute right-0 mt-1 w-44 rounded-xl border border-[#E5E3DF] bg-white py-1.5 shadow-lg z-20"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                router.push(`/forms/${form.id}/edit`);
                              }}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] hover:bg-[#FAF9F7] text-left cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#6B6B6B]" />
                              <span>Edit</span>
                            </button>
                            {form.status === "published" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  window.open(
                                    `/form/${form.public_id}`,
                                    "_blank"
                                  );
                                }}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] hover:bg-[#FAF9F7] text-left cursor-pointer"
                              >
                                <ExternalLink className="w-3.5 h-3.5 text-[#6B6B6B]" />
                                <span>Preview</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                router.push(`/forms/${form.id}/results`);
                              }}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] hover:bg-[#FAF9F7] text-left cursor-pointer"
                            >
                              <BarChart3 className="w-3.5 h-3.5 text-[#6B6B6B]" />
                              <span>View responses</span>
                            </button>
                            {form.status === "published" && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  const url = `${window.location.origin}/form/${form.public_id}`;
                                  navigator.clipboard.writeText(url);
                                  addToast("Public link copied");
                                }}
                                className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] hover:bg-[#FAF9F7] text-left cursor-pointer"
                              >
                                <Link2 className="w-3.5 h-3.5 text-[#6B6B6B]" />
                                <span>Copy link</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setRenameTarget(form);
                                setRenameValue(form.title);
                              }}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] hover:bg-[#FAF9F7] text-left cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5 text-[#6B6B6B]" />
                              <span>Rename</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDuplicate(form)}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] hover:bg-[#FAF9F7] text-left cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5 text-[#6B6B6B]" />
                              <span>Duplicate</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleTogglePublish(form)}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-[#191919] hover:bg-[#FAF9F7] text-left cursor-pointer"
                            >
                              {form.status === "published" ? (
                                <>
                                  <Lock className="w-3.5 h-3.5 text-[#6B6B6B]" />
                                  <span>Unpublish</span>
                                </>
                              ) : (
                                <>
                                  <Globe className="w-3.5 h-3.5 text-[#6B6B6B]" />
                                  <span>Publish</span>
                                </>
                              )}
                            </button>
                            <div className="my-1 border-t border-[#E5E3DF]" />
                            <button
                              type="button"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDeleteTarget(form);
                              }}
                              className="w-full flex items-center gap-2.5 px-3.5 py-2 text-sm text-red-600 hover:bg-red-50 text-left cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <h3 className="text-base font-semibold text-[#191919] line-clamp-1 mb-1">
                      {form.title}
                    </h3>
                    <p className="text-xs text-[#6B6B6B] line-clamp-2">
                      {form.description || "No description"}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-[#F0EEEA] flex items-center justify-between text-xs text-[#6B6B6B]">
                    <span className="inline-flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>
                        {form.response_count}{" "}
                        {form.response_count === 1 ? "response" : "responses"}
                      </span>
                    </span>
                    <span>Edited {formatRelativeDate(form.updated_at)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Rename Modal */}
      <Modal
        open={renameTarget !== null}
        onClose={() => setRenameTarget(null)}
        title="Rename form"
        description="Enter a new title for this form."
      >
        <form onSubmit={handleRenameSubmit} className="space-y-4">
          <input
            type="text"
            value={renameValue}
            onChange={(e) => setRenameValue(e.target.value)}
            placeholder="Form title"
            autoFocus
            className="w-full px-3.5 py-2 text-sm border border-[#E5E3DF] rounded-lg focus:outline-none focus:border-[#6B4EFF]"
          />
          <div className="flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setRenameTarget(null)}
              className="px-4 py-2 text-sm font-medium text-[#5A5A5A] hover:text-[#191919] rounded-lg hover:bg-[#F3F1ED] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submittingModal}
              className="px-4 py-2 text-sm font-medium text-white bg-[#6B4EFF] hover:bg-[#583CE6] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
            >
              {submittingModal ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Delete form"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This will permanently remove all questions and responses.`}
      >
        <div className="flex items-center justify-end gap-2.5 mt-2">
          <button
            type="button"
            onClick={() => setDeleteTarget(null)}
            className="px-4 py-2 text-sm font-medium text-[#5A5A5A] hover:text-[#191919] rounded-lg hover:bg-[#F3F1ED] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeleteConfirm}
            disabled={submittingModal}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
          >
            {submittingModal ? "Deleting..." : "Delete form"}
          </button>
        </div>
      </Modal>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </div>
  );
}

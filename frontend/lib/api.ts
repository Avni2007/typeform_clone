import {
  AnswerSubmit,
  FormDetail,
  FormResults,
  FormSummary,
  Question,
  QuestionType,
  ResponseSubmitOut,
} from "@/types/form";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface HealthResponse {
  status: string;
  database: string;
}

export async function apiFetch<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;
  const token =
    typeof window !== "undefined"
      ? localStorage.getItem("typeform_creator_token")
      : null;

  const response = await fetch(url, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options?.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null);
    const err = new Error(
      errorData?.detail || `API error: ${response.status} ${response.statusText}`
    ) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  return response.json() as Promise<T>;
}

export async function login(
  email: string,
  password: string
): Promise<{ email: string; token: string }> {
  const res = await apiFetch<{ email: string; token: string }>(
    "/api/auth/login",
    {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }
  );
  if (typeof window !== "undefined" && res.token) {
    localStorage.setItem("typeform_creator_token", res.token);
  }
  return res;
}

export async function logout(): Promise<void> {
  await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => {});
  if (typeof window !== "undefined") {
    localStorage.removeItem("typeform_creator_token");
  }
}

export async function getMe(): Promise<{ email: string }> {
  return apiFetch<{ email: string }>("/api/auth/me", { cache: "no-store" });
}

export async function checkHealth(): Promise<HealthResponse> {
  return apiFetch<HealthResponse>("/api/health", { cache: "no-store" });
}

export async function listForms(): Promise<FormSummary[]> {
  return apiFetch<FormSummary[]>("/api/forms", { cache: "no-store" });
}

export async function createForm(
  title = "Untitled form",
  description = ""
): Promise<FormDetail> {
  return apiFetch<FormDetail>("/api/forms", {
    method: "POST",
    body: JSON.stringify({ title, description }),
  });
}

export async function getForm(id: number): Promise<FormDetail> {
  return apiFetch<FormDetail>(`/api/forms/${id}`, { cache: "no-store" });
}

export async function updateForm(
  id: number,
  data: { title?: string; description?: string }
): Promise<FormDetail> {
  return apiFetch<FormDetail>(`/api/forms/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteForm(
  id: number
): Promise<{ deleted: boolean; id: number }> {
  return apiFetch<{ deleted: boolean; id: number }>(`/api/forms/${id}`, {
    method: "DELETE",
  });
}

export async function duplicateForm(id: number): Promise<FormDetail> {
  return apiFetch<FormDetail>(`/api/forms/${id}/duplicate`, {
    method: "POST",
  });
}

export async function publishForm(id: number): Promise<FormDetail> {
  return apiFetch<FormDetail>(`/api/forms/${id}/publish`, {
    method: "POST",
  });
}

export async function unpublishForm(id: number): Promise<FormDetail> {
  return apiFetch<FormDetail>(`/api/forms/${id}/unpublish`, {
    method: "POST",
  });
}

export async function addQuestion(
  formId: number,
  data: {
    title: string;
    description?: string;
    type: QuestionType;
    required?: boolean;
    options?: string[];
    settings?: Record<string, unknown>;
  }
): Promise<Question> {
  return apiFetch<Question>(`/api/forms/${formId}/questions`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateQuestion(
  questionId: number,
  data: {
    title?: string;
    description?: string;
    type?: QuestionType;
    required?: boolean;
    position?: number;
    options?: string[];
    settings?: Record<string, unknown>;
  }
): Promise<Question> {
  return apiFetch<Question>(`/api/questions/${questionId}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
}

export async function deleteQuestion(
  questionId: number
): Promise<{ deleted: boolean; id: number }> {
  return apiFetch<{ deleted: boolean; id: number }>(
    `/api/questions/${questionId}`,
    {
      method: "DELETE",
    }
  );
}

export async function reorderQuestions(
  formId: number,
  questionIds: number[]
): Promise<Question[]> {
  return apiFetch<Question[]>(`/api/forms/${formId}/questions/reorder`, {
    method: "PUT",
    body: JSON.stringify({ question_ids: questionIds }),
  });
}

export async function getPublicForm(publicId: string): Promise<FormDetail> {
  return apiFetch<FormDetail>(`/api/public/forms/${publicId}`, {
    cache: "no-store",
  });
}

export async function submitPublicResponse(
  publicId: string,
  answers: AnswerSubmit[]
): Promise<ResponseSubmitOut> {
  return apiFetch<ResponseSubmitOut>(
    `/api/public/forms/${publicId}/responses`,
    {
      method: "POST",
      body: JSON.stringify({ answers }),
    }
  );
}

export async function getFormResults(formId: number): Promise<FormResults> {
  return apiFetch<FormResults>(`/api/forms/${formId}/results`, {
    cache: "no-store",
  });
}

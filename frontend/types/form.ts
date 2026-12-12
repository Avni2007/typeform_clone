export type FormStatus = "draft" | "published";

export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating";

export interface Question {
  id: number;
  form_id: number;
  title: string;
  description: string;
  type: QuestionType;
  required: boolean;
  position: number;
  options: string[];
  settings: Record<string, unknown>;
}

export interface FormSummary {
  id: number;
  title: string;
  description: string;
  status: FormStatus;
  public_id: string;
  created_at: string;
  updated_at: string;
  response_count: number;
  question_count: number;
}

export interface FormDetail extends FormSummary {
  questions: Question[];
}

export interface AnswerSubmit {
  question_id: number;
  value: unknown;
}

export interface ResponseSubmitOut {
  id: number;
  form_id: number;
  submitted_at: string;
}

export interface AnswerDetail {
  id: number;
  question_id: number;
  question_title: string;
  question_type: QuestionType | string;
  value: unknown;
}

export interface ResponseDetail {
  id: number;
  form_id: number;
  submitted_at: string;
  answers: AnswerDetail[];
}

export interface QuestionAnalytics {
  question_id: number;
  title: string;
  type: QuestionType | string;
  total_answered: number;
  counts?: Record<string, number> | null;
  average?: number | null;
}

export interface FormResults {
  form_id: number;
  form_title: string;
  total_responses: number;
  responses: ResponseDetail[];
  analytics: QuestionAnalytics[];
}

import { QuestionType } from "@/types/form";

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  description: string;
  defaultTitle: string;
  defaultOptions?: string[];
  defaultSettings?: Record<string, unknown>;
}

export const QUESTION_TYPES: QuestionTypeMeta[] = [
  {
    type: "short_text",
    label: "Short text",
    description: "Single-line text answer",
    defaultTitle: "Your short answer",
    defaultSettings: { placeholder: "Type your answer here..." },
  },
  {
    type: "long_text",
    label: "Long text",
    description: "Multi-line paragraph response",
    defaultTitle: "Tell us more",
    defaultSettings: { placeholder: "Write your detailed response..." },
  },
  {
    type: "multiple_choice",
    label: "Multiple choice",
    description: "Select one option from a list",
    defaultTitle: "Choose an option",
    defaultOptions: ["Option 1", "Option 2", "Option 3"],
  },
  {
    type: "dropdown",
    label: "Dropdown",
    description: "Select from a dropdown menu",
    defaultTitle: "Select from the list",
    defaultOptions: ["Choice A", "Choice B", "Choice C"],
  },
  {
    type: "email",
    label: "Email",
    description: "Validated email address",
    defaultTitle: "What is your email address?",
    defaultSettings: { placeholder: "name@example.com" },
  },
  {
    type: "number",
    label: "Number",
    description: "Numeric input",
    defaultTitle: "Enter a number",
    defaultSettings: { placeholder: "0" },
  },
  {
    type: "yes_no",
    label: "Yes/No",
    description: "Simple binary choice",
    defaultTitle: "Do you agree?",
  },
  {
    type: "rating",
    label: "Rating",
    description: "1 to 5 star/number scale",
    defaultTitle: "How would you rate this?",
    defaultSettings: { max: 5 },
  },
];

from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, ConfigDict, Field


QuestionType = Literal[
    "short_text",
    "long_text",
    "multiple_choice",
    "dropdown",
    "email",
    "number",
    "yes_no",
    "rating",
]


class QuestionBase(BaseModel):
    title: str = Field(default="Untitled question", max_length=500)
    description: Optional[str] = ""
    type: QuestionType = "short_text"
    required: bool = False
    position: Optional[int] = None
    options: List[str] = Field(default_factory=list)
    settings: Dict[str, Any] = Field(default_factory=dict)


class QuestionCreate(QuestionBase):
    pass


class QuestionUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=500)
    description: Optional[str] = None
    type: Optional[QuestionType] = None
    required: Optional[bool] = None
    position: Optional[int] = None
    options: Optional[List[str]] = None
    settings: Optional[Dict[str, Any]] = None


class QuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    form_id: int
    title: str
    description: Optional[str] = ""
    type: str
    required: bool
    position: int
    options: List[str] = Field(default_factory=list)
    settings: Dict[str, Any] = Field(default_factory=dict)


class QuestionReorder(BaseModel):
    question_ids: List[int]


class AnswerSubmit(BaseModel):
    question_id: int
    value: Any = None


class ResponseSubmit(BaseModel):
    answers: List[AnswerSubmit]


class ResponseSubmitOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    form_id: int
    submitted_at: datetime


class AnswerDetailOut(BaseModel):
    id: int
    question_id: int
    question_title: str
    question_type: str
    value: Any = None


class ResponseDetailOut(BaseModel):
    id: int
    form_id: int
    submitted_at: datetime
    answers: List[AnswerDetailOut] = Field(default_factory=list)


class QuestionAnalyticsOut(BaseModel):
    question_id: int
    title: str
    type: str
    total_answered: int
    counts: Optional[Dict[str, int]] = None
    average: Optional[float] = None


class FormResultsOut(BaseModel):
    form_id: int
    form_title: str
    total_responses: int
    responses: List[ResponseDetailOut] = Field(default_factory=list)
    analytics: List[QuestionAnalyticsOut] = Field(default_factory=list)


class PublicFormOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    title: str
    description: Optional[str] = ""
    public_id: str
    questions: List[QuestionOut] = Field(default_factory=list)


class FormCreate(BaseModel):
    title: str = Field(default="Untitled form", max_length=255)
    description: Optional[str] = ""


class FormUpdate(BaseModel):
    title: Optional[str] = Field(default=None, max_length=255)
    description: Optional[str] = None


class FormSummaryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str] = ""
    status: str
    public_id: str
    created_at: datetime
    updated_at: datetime
    response_count: int = 0
    question_count: int = 0


class FormDetailOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: Optional[str] = ""
    status: str
    public_id: str
    created_at: datetime
    updated_at: datetime
    response_count: int = 0
    questions: List[QuestionOut] = Field(default_factory=list)

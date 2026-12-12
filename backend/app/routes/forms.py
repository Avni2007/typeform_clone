from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Form, Question
from app.models.models import generate_public_id, utcnow
from app.schemas.schemas import (
    AnswerDetailOut,
    FormCreate,
    FormDetailOut,
    FormResultsOut,
    FormSummaryOut,
    FormUpdate,
    QuestionAnalyticsOut,
    QuestionCreate,
    QuestionOut,
    QuestionReorder,
    ResponseDetailOut,
)
from database import get_db

router = APIRouter(prefix="/forms", tags=["Forms"])


def _get_form_or_404(db: Session, form_id: int) -> Form:
    form = db.query(Form).filter(Form.id == form_id).first()
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="Form not found"
        )
    return form


def _to_summary(form: Form) -> FormSummaryOut:
    return FormSummaryOut(
        id=form.id,
        title=form.title,
        description=form.description or "",
        status=form.status,
        public_id=form.public_id,
        created_at=form.created_at,
        updated_at=form.updated_at,
        response_count=len(form.responses),
        question_count=len(form.questions),
    )


def _to_detail(form: Form) -> FormDetailOut:
    return FormDetailOut(
        id=form.id,
        title=form.title,
        description=form.description or "",
        status=form.status,
        public_id=form.public_id,
        created_at=form.created_at,
        updated_at=form.updated_at,
        response_count=len(form.responses),
        questions=[QuestionOut.model_validate(q) for q in form.questions],
    )


@router.get("", response_model=List[FormSummaryOut])
def list_forms(db: Session = Depends(get_db)):
    forms = db.query(Form).order_by(Form.updated_at.desc()).all()
    return [_to_summary(f) for f in forms]


@router.post("", response_model=FormDetailOut, status_code=status.HTTP_201_CREATED)
def create_form(payload: FormCreate, db: Session = Depends(get_db)):
    form = Form(
        title=payload.title.strip() or "Untitled form",
        description=payload.description or "",
        status="draft",
        public_id=generate_public_id(),
    )
    db.add(form)
    db.commit()
    db.refresh(form)
    return _to_detail(form)


@router.get("/{form_id}", response_model=FormDetailOut)
def get_form(form_id: int, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    return _to_detail(form)


@router.patch("/{form_id}", response_model=FormDetailOut)
def update_form(form_id: int, payload: FormUpdate, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    if payload.title is not None:
        form.title = payload.title.strip() or "Untitled form"
    if payload.description is not None:
        form.description = payload.description
    form.updated_at = utcnow()
    db.commit()
    db.refresh(form)
    return _to_detail(form)


@router.delete("/{form_id}")
def delete_form(form_id: int, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    db.delete(form)
    db.commit()
    return {"deleted": True, "id": form_id}


@router.post(
    "/{form_id}/duplicate",
    response_model=FormDetailOut,
    status_code=status.HTTP_201_CREATED,
)
def duplicate_form(form_id: int, db: Session = Depends(get_db)):
    source = _get_form_or_404(db, form_id)
    copy_form = Form(
        title=f"{source.title} (Copy)",
        description=source.description or "",
        status="draft",
        public_id=generate_public_id(),
    )
    db.add(copy_form)
    db.flush()

    for q in source.questions:
        db.add(
            Question(
                form_id=copy_form.id,
                title=q.title,
                description=q.description,
                type=q.type,
                required=q.required,
                position=q.position,
                options=list(q.options or []),
                settings=dict(q.settings or {}),
            )
        )

    db.commit()
    db.refresh(copy_form)
    return _to_detail(copy_form)


@router.post("/{form_id}/publish", response_model=FormDetailOut)
def publish_form(form_id: int, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    if not form.questions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot publish a form with no questions",
        )
    for q in form.questions:
        if q.type in ("multiple_choice", "dropdown"):
            valid_opts = [o for o in (q.options or []) if isinstance(o, str) and o.strip()]
            if not valid_opts:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Question '{q.title}' must have at least one non-empty option",
                )
    form.status = "published"
    form.updated_at = utcnow()
    db.commit()
    db.refresh(form)
    return _to_detail(form)


@router.post("/{form_id}/unpublish", response_model=FormDetailOut)
def unpublish_form(form_id: int, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    form.status = "draft"
    form.updated_at = utcnow()
    db.commit()
    db.refresh(form)
    return _to_detail(form)


@router.post(
    "/{form_id}/questions",
    response_model=QuestionOut,
    status_code=status.HTTP_201_CREATED,
)
def add_question(
    form_id: int, payload: QuestionCreate, db: Session = Depends(get_db)
):
    form = _get_form_or_404(db, form_id)
    next_position = (
        payload.position
        if payload.position is not None
        else len(form.questions)
    )
    question = Question(
        form_id=form.id,
        title=payload.title.strip() or "Untitled question",
        description=payload.description or "",
        type=payload.type,
        required=payload.required,
        position=next_position,
        options=payload.options,
        settings=payload.settings,
    )
    form.updated_at = utcnow()
    db.add(question)
    db.commit()
    db.refresh(question)
    return QuestionOut.model_validate(question)


@router.put("/{form_id}/questions/reorder", response_model=List[QuestionOut])
def reorder_questions(
    form_id: int, payload: QuestionReorder, db: Session = Depends(get_db)
):
    form = _get_form_or_404(db, form_id)
    question_map = {q.id: q for q in form.questions}
    if len(payload.question_ids) != len(question_map) or set(payload.question_ids) != set(question_map.keys()):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="question_ids must be an exact permutation of the form's questions",
        )
    for index, q_id in enumerate(payload.question_ids):
        question_map[q_id].position = index
    form.updated_at = utcnow()
    db.commit()
    db.refresh(form)
    return [QuestionOut.model_validate(q) for q in form.questions]


@router.get("/{form_id}/results", response_model=FormResultsOut)
def get_form_results(form_id: int, db: Session = Depends(get_db)):
    form = _get_form_or_404(db, form_id)
    question_map = {q.id: q for q in form.questions}

    responses_out = []
    for resp in form.responses:
        answers_out = []
        for ans in resp.answers:
            q = question_map.get(ans.question_id)
            answers_out.append(
                AnswerDetailOut(
                    id=ans.id,
                    question_id=ans.question_id,
                    question_title=q.title if q else "Deleted question",
                    question_type=q.type if q else "short_text",
                    value=ans.value,
                )
            )
        responses_out.append(
            ResponseDetailOut(
                id=resp.id,
                form_id=resp.form_id,
                submitted_at=resp.submitted_at,
                answers=answers_out,
            )
        )

    analytics_out = []
    for q in form.questions:
        q_answers = [
            ans.value
            for resp in form.responses
            for ans in resp.answers
            if ans.question_id == q.id and ans.value is not None and ans.value != ""
        ]
        counts = None
        average = None

        if q.type in ("multiple_choice", "dropdown"):
            counts = {opt: 0 for opt in (q.options or [])}
            for val in q_answers:
                key = str(val)
                counts[key] = counts.get(key, 0) + 1
        elif q.type == "yes_no":
            counts = {"Yes": 0, "No": 0}
            for val in q_answers:
                if val is True or str(val).lower() == "yes" or str(val).lower() == "true":
                    counts["Yes"] += 1
                else:
                    counts["No"] += 1
        elif q.type == "rating":
            counts = {str(i): 0 for i in range(1, 6)}
            numeric_vals = []
            for val in q_answers:
                try:
                    num = int(val)
                    numeric_vals.append(num)
                    counts[str(num)] = counts.get(str(num), 0) + 1
                except (TypeError, ValueError):
                    pass
            if numeric_vals:
                average = round(sum(numeric_vals) / len(numeric_vals), 2)

        analytics_out.append(
            QuestionAnalyticsOut(
                question_id=q.id,
                title=q.title,
                type=q.type,
                total_answered=len(q_answers),
                counts=counts,
                average=average,
            )
        )

    return FormResultsOut(
        form_id=form.id,
        form_title=form.title,
        total_responses=len(form.responses),
        responses=responses_out,
        analytics=analytics_out,
    )

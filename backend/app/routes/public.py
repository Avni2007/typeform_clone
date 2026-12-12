import re
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Answer, Form, Response
from app.schemas.schemas import (
    FormDetailOut,
    QuestionOut,
    ResponseSubmit,
    ResponseSubmitOut,
)
from database import get_db

router = APIRouter(prefix="/public/forms", tags=["Public"])

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def _get_published_form_or_404(db: Session, public_id: str) -> Form:
    form = (
        db.query(Form)
        .filter(Form.public_id == public_id, Form.status == "published")
        .first()
    )
    if not form:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Form not found or not published",
        )
    return form


def _is_empty(val) -> bool:
    if val is None:
        return True
    if isinstance(val, str) and val.strip() == "":
        return True
    return False


@router.get("/{public_id}", response_model=FormDetailOut)
def get_public_form(public_id: str, db: Session = Depends(get_db)):
    form = _get_published_form_or_404(db, public_id)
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


@router.post(
    "/{public_id}/responses",
    response_model=ResponseSubmitOut,
    status_code=status.HTTP_201_CREATED,
)
def submit_public_response(
    public_id: str, payload: ResponseSubmit, db: Session = Depends(get_db)
):
    form = _get_published_form_or_404(db, public_id)
    question_map = {q.id: q for q in form.questions}
    submitted_map = {}

    for item in payload.answers:
        if item.question_id not in question_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Question {item.question_id} does not belong to this form",
            )
        submitted_map[item.question_id] = item.value

    # Validate required fields and formats
    for q in form.questions:
        val = submitted_map.get(q.id)
        if q.required and _is_empty(val):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Question '{q.title}' is required",
            )

        if not _is_empty(val):
            if q.type == "email":
                if not isinstance(val, str) or not EMAIL_REGEX.match(val.strip()):
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Invalid email address for '{q.title}'",
                    )
            elif q.type == "number":
                if isinstance(val, bool):
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Invalid number for '{q.title}'",
                    )
                try:
                    float(val)
                except (TypeError, ValueError):
                    raise HTTPException(
                        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                        detail=f"Invalid number for '{q.title}'",
                    )

    response_record = Response(form_id=form.id)
    db.add(response_record)
    db.flush()

    for item in payload.answers:
        if not _is_empty(item.value):
            db.add(
                Answer(
                    response_id=response_record.id,
                    question_id=item.question_id,
                    value=item.value,
                )
            )

    db.commit()
    db.refresh(response_record)
    return ResponseSubmitOut.model_validate(response_record)

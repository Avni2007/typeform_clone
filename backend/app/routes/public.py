import math
import re
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.models import Answer, Form, Response
from app.services.rate_limit import rate_limit
from app.schemas.schemas import (
    PublicFormOut,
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


@router.get("/{public_id}", response_model=PublicFormOut)
def get_public_form(public_id: str, db: Session = Depends(get_db)):
    form = _get_published_form_or_404(db, public_id)
    return PublicFormOut(
        title=form.title,
        description=form.description or "",
        public_id=form.public_id,
        questions=[QuestionOut.model_validate(q) for q in form.questions],
    )


@router.post(
    "/{public_id}/responses",
    response_model=ResponseSubmitOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(max_requests=20, window_seconds=60))],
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
        if item.question_id in submitted_map:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Duplicate answer for question {item.question_id}",
            )
        submitted_map[item.question_id] = item.value

    # Validate required fields and type-specific formats
    for q in form.questions:
        val = submitted_map.get(q.id)
        if q.required and _is_empty(val):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Question '{q.title}' is required",
            )

        if _is_empty(val):
            continue

        settings = q.settings or {}
        if q.type == "short_text":
            if not isinstance(val, str) or len(val) > 500:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid short text for '{q.title}'",
                )
        elif q.type == "long_text":
            if not isinstance(val, str) or len(val) > 5000:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid long text for '{q.title}'",
                )
        elif q.type == "email":
            if (
                not isinstance(val, str)
                or len(val) > 254
                or not EMAIL_REGEX.match(val.strip())
            ):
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
                num = float(val)
            except (TypeError, ValueError):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid number for '{q.title}'",
                )
            if not math.isfinite(num):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Number must be finite for '{q.title}'",
                )
            if "min" in settings and num < float(settings["min"]):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Value for '{q.title}' must be at least {settings['min']}",
                )
            if "max" in settings and num > float(settings["max"]):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Value for '{q.title}' must be at most {settings['max']}",
                )
        elif q.type in ("multiple_choice", "dropdown"):
            allowed = q.options or []
            if not isinstance(val, str) or val not in allowed:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid choice for '{q.title}'",
                )
        elif q.type == "yes_no":
            valid_yes_no = (True, False, "Yes", "No", "yes", "no", "true", "false")
            if val not in valid_yes_no:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid Yes/No value for '{q.title}'",
                )
        elif q.type == "rating":
            if isinstance(val, bool):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid rating for '{q.title}'",
                )
            try:
                rating = int(val)
            except (TypeError, ValueError):
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Invalid rating for '{q.title}'",
                )
            max_rating = int(settings.get("max", 5))
            if rating < 1 or rating > max_rating:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Rating for '{q.title}' must be between 1 and {max_rating}",
                )

    response_record = Response(form_id=form.id)
    db.add(response_record)
    db.flush()

    for q_id, val in submitted_map.items():
        if not _is_empty(val):
            db.add(
                Answer(
                    response_id=response_record.id,
                    question_id=q_id,
                    value=val,
                )
            )

    db.commit()
    db.refresh(response_record)
    return ResponseSubmitOut.model_validate(response_record)

from sqlalchemy.orm import Session

from app.models import Answer, Form, Question, Response


def seed_database(db: Session) -> None:
    if db.query(Form).count() > 0:
        return

    # Form 1: Customer Feedback
    feedback_form = Form(
        title="Customer Feedback",
        description="Help us improve our product by sharing your experience.",
        status="published",
        public_id="customer-feedback-01",
    )
    db.add(feedback_form)
    db.flush()

    fb_q1 = Question(
        form_id=feedback_form.id,
        title="What is your name?",
        description="We'd love to know who we're speaking with.",
        type="short_text",
        required=True,
        position=0,
        options=[],
        settings={"placeholder": "Type your name here..."},
    )
    fb_q2 = Question(
        form_id=feedback_form.id,
        title="What is your email address?",
        description="We'll only use this if we need to follow up.",
        type="email",
        required=True,
        position=1,
        options=[],
        settings={"placeholder": "name@example.com"},
    )
    fb_q3 = Question(
        form_id=feedback_form.id,
        title="How would you rate your overall experience?",
        description="1 is poor, 5 is excellent.",
        type="rating",
        required=True,
        position=2,
        options=[],
        settings={"max": 5},
    )
    fb_q4 = Question(
        form_id=feedback_form.id,
        title="Which feature do you use the most?",
        description="Select the one that brings you the most value.",
        type="multiple_choice",
        required=False,
        position=3,
        options=[
            "Form Builder",
            "Analytics & Results",
            "Integrations",
            "Templates",
        ],
        settings={},
    )
    fb_q5 = Question(
        form_id=feedback_form.id,
        title="What could we do better?",
        description="Share any thoughts, bugs, or feature requests.",
        type="long_text",
        required=False,
        position=4,
        options=[],
        settings={"placeholder": "Write your feedback here..."},
    )
    db.add_all([fb_q1, fb_q2, fb_q3, fb_q4, fb_q5])
    db.flush()

    fb_r1 = Response(form_id=feedback_form.id)
    fb_r2 = Response(form_id=feedback_form.id)
    db.add_all([fb_r1, fb_r2])
    db.flush()

    db.add_all(
        [
            Answer(response_id=fb_r1.id, question_id=fb_q1.id, value="Aarav Sharma"),
            Answer(response_id=fb_r1.id, question_id=fb_q2.id, value="aarav@example.com"),
            Answer(response_id=fb_r1.id, question_id=fb_q3.id, value=5),
            Answer(response_id=fb_r1.id, question_id=fb_q4.id, value="Form Builder"),
            Answer(
                response_id=fb_r1.id,
                question_id=fb_q5.id,
                value="Love the clean interface and keyboard navigation!",
            ),
            Answer(response_id=fb_r2.id, question_id=fb_q1.id, value="Maya Lin"),
            Answer(response_id=fb_r2.id, question_id=fb_q2.id, value="maya.lin@example.com"),
            Answer(response_id=fb_r2.id, question_id=fb_q3.id, value=4),
            Answer(response_id=fb_r2.id, question_id=fb_q4.id, value="Analytics & Results"),
            Answer(
                response_id=fb_r2.id,
                question_id=fb_q5.id,
                value="Would be great to export charts as PNG.",
            ),
        ]
    )

    # Form 2: Event Registration
    event_form = Form(
        title="Event Registration",
        description="Reserve your spot for the Annual Product & Design Summit.",
        status="published",
        public_id="event-registration-02",
    )
    db.add(event_form)
    db.flush()

    ev_q1 = Question(
        form_id=event_form.id,
        title="Full name",
        description="This will appear on your event badge.",
        type="short_text",
        required=True,
        position=0,
        options=[],
        settings={"placeholder": "Jane Doe"},
    )
    ev_q2 = Question(
        form_id=event_form.id,
        title="Work email",
        description="We will send your ticket and calendar invite here.",
        type="email",
        required=True,
        position=1,
        options=[],
        settings={"placeholder": "jane@company.com"},
    )
    ev_q3 = Question(
        form_id=event_form.id,
        title="Which track are you most interested in?",
        description="Choose your primary session track.",
        type="dropdown",
        required=True,
        position=2,
        options=[
            "Product Strategy",
            "UI/UX Design Systems",
            "Full-Stack Engineering",
            "AI & Automation",
        ],
        settings={},
    )
    ev_q4 = Question(
        form_id=event_form.id,
        title="How many guests are you bringing?",
        description="Enter 0 if attending solo.",
        type="number",
        required=True,
        position=3,
        options=[],
        settings={"min": 0, "max": 10},
    )
    ev_q5 = Question(
        form_id=event_form.id,
        title="Will you join the networking dinner?",
        description="Dinner starts at 7:00 PM on Day 1.",
        type="yes_no",
        required=True,
        position=4,
        options=[],
        settings={},
    )
    db.add_all([ev_q1, ev_q2, ev_q3, ev_q4, ev_q5])
    db.flush()

    ev_r1 = Response(form_id=event_form.id)
    ev_r2 = Response(form_id=event_form.id)
    ev_r3 = Response(form_id=event_form.id)
    db.add_all([ev_r1, ev_r2, ev_r3])
    db.flush()

    db.add_all(
        [
            Answer(response_id=ev_r1.id, question_id=ev_q1.id, value="Rohan Mehta"),
            Answer(response_id=ev_r1.id, question_id=ev_q2.id, value="rohan@acme.io"),
            Answer(response_id=ev_r1.id, question_id=ev_q3.id, value="AI & Automation"),
            Answer(response_id=ev_r1.id, question_id=ev_q4.id, value=1),
            Answer(response_id=ev_r1.id, question_id=ev_q5.id, value=True),
            Answer(response_id=ev_r2.id, question_id=ev_q1.id, value="Elena Rostova"),
            Answer(response_id=ev_r2.id, question_id=ev_q2.id, value="elena@designco.com"),
            Answer(response_id=ev_r2.id, question_id=ev_q3.id, value="UI/UX Design Systems"),
            Answer(response_id=ev_r2.id, question_id=ev_q4.id, value=0),
            Answer(response_id=ev_r2.id, question_id=ev_q5.id, value=True),
            Answer(response_id=ev_r3.id, question_id=ev_q1.id, value="David Kim"),
            Answer(response_id=ev_r3.id, question_id=ev_q2.id, value="david.kim@tech.org"),
            Answer(response_id=ev_r3.id, question_id=ev_q3.id, value="Full-Stack Engineering"),
            Answer(response_id=ev_r3.id, question_id=ev_q4.id, value=2),
            Answer(response_id=ev_r3.id, question_id=ev_q5.id, value=False),
        ]
    )

    db.commit()

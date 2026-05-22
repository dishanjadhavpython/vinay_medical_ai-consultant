import os
from fastapi import FastAPI, Depends, HTTPException  # type: ignore
from fastapi.middleware.cors import CORSMiddleware  # type: ignore
from fastapi.responses import StreamingResponse  # type: ignore
from pydantic import BaseModel  # type: ignore
from fastapi_clerk_auth import ClerkConfig, ClerkHTTPBearer, HTTPAuthorizationCredentials  # type: ignore
from openai import OpenAI  # type: ignore

app = FastAPI()

allowed_origins = [
    origin.strip()
    for origin in os.getenv(
        "FRONTEND_ALLOWED_ORIGINS",
        "http://localhost:3000,http://127.0.0.1:3000,http://localhost:3001,http://127.0.0.1:3001",
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["POST", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)
clerk_jwks_url = os.getenv("CLERK_JWKS_URL")
clerk_guard = None
if clerk_jwks_url:
    clerk_config = ClerkConfig(jwks_url=clerk_jwks_url)
    clerk_guard = ClerkHTTPBearer(clerk_config)


class Visit(BaseModel):
    patient_name: str
    date_of_visit: str
    notes: str


system_prompt = """
You are provided with notes written by a doctor from a patient's visit.
Your job is to create a professional clinical summary for the doctor and provide an email draft.
Reply with exactly three sections with the headings:
### Summary of visit for the doctor's records
### Next steps for the doctor
### Draft of email to patient in patient-friendly language
Use concise, clinically appropriate language. Do not invent facts that are not present in the notes.
"""


def user_prompt_for(visit: Visit) -> str:
    return f"""Create the summary, next steps and draft email for:
Patient Name: {visit.patient_name}
Date of Visit: {visit.date_of_visit}
Notes:
{visit.notes}"""


if clerk_guard:
    def resolve_user_id(
        creds: HTTPAuthorizationCredentials = Depends(clerk_guard),
    ) -> str:
        return creds.decoded["sub"]
else:
    def resolve_user_id() -> str:
        return "local-dev-user"


@app.post("/api")
def consultation_summary(
    visit: Visit,
    user_id: str = Depends(resolve_user_id),
):
    _user_id = user_id  # Available for tracking/auditing
    api_key = os.getenv("OPENAI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="Missing OPENAI_API_KEY environment variable.",
        )
    client = OpenAI(api_key=api_key)

    user_prompt = user_prompt_for(visit)
    prompt = [
        {"role": "system", "content": system_prompt},
        {"role": "user", "content": user_prompt},
    ]

    stream = client.chat.completions.create(
        model=os.getenv("OPENAI_MODEL", "gpt-5-nano"),
        messages=prompt,
        stream=True,
    )

    def event_stream():
        for chunk in stream:
            choices = getattr(chunk, "choices", None) or []
            if not choices:
                continue
            text = choices[0].delta.content
            if text:
                lines = text.split("\n")
                for line in lines[:-1]:
                    yield f"data: {line}\n\n"
                    yield "data:  \n"
                yield f"data: {lines[-1]}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")

from pydantic import BaseModel, Field


class RewriteResponse(BaseModel):
    rewritten_text: str = Field(
        description="The rewritten clause text that is neutral and low-risk."
    )
    explanation: str = Field(
        description="A brief explanation of what changes were made and why it is now lower risk."
    )

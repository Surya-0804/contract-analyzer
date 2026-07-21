from pydantic import BaseModel, Field


class ChatResponse(BaseModel):
    answer: str = Field(
        description="The answer to the user's question based on the contract context."
    )

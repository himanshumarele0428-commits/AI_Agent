from pydantic import BaseModel, HttpUrl
from typing import List, Optional

class JiraCredentials(BaseModel):
    url: str
    email: str
    token: str

class JiraIssueRequest(BaseModel):
    creds: JiraCredentials
    issue_id: str

class JiraIssueResponse(BaseModel):
    issue_id: str
    summary: str
    description: Optional[str]
    acceptance_criteria: Optional[str]
    issue_type: str
    priority: str
    components: List[str]

class TestCase(BaseModel):
    id: str
    title: str
    type: str # Positive | Negative | Edge | Boundary | Security
    priority: str # P0 | P1 | P2
    preconditions: str
    steps: List[str]
    test_data: str
    expected_result: str
    linked_jira_id: str

class GenerateRequest(BaseModel):
    issue_details: JiraIssueResponse
    template_name: str
    custom_template: Optional[str] = None
    api_key: str # API Key provided by user
    provider: Optional[str] = "Claude"

class GenerateResponse(BaseModel):
    test_cases: List[TestCase]
    latency_ms: float
    tokens_used: int

class ExportRequest(BaseModel):
    test_cases: List[TestCase]
    format: str # 'csv' | 'md'

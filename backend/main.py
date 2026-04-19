from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from schemas import JiraCredentials, JiraIssueRequest, JiraIssueResponse, GenerateRequest, GenerateResponse, ExportRequest
from jira_client import get_jira_client, fetch_issue_details
from llm_service import generate_test_cases, load_template
import os
import io
import csv
from typing import List

app = FastAPI(title="Jira Test Case Generator API")

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/api/jira/test-connection")
async def test_connection(creds: JiraCredentials):
    try:
        client = get_jira_client(creds.url, creds.email, creds.token)
        # Try to fetch current user to validate
        user = client.myself()
        return {"success": True, "user": user.get("displayName")}
    except Exception as e:
        raise HTTPException(status_code=401, detail=str(e))

@app.post("/api/jira/fetch-issue", response_model=JiraIssueResponse)
async def fetch_issue(req: JiraIssueRequest):
    try:
        client = get_jira_client(req.creds.url, req.creds.email, req.creds.token)
        details = fetch_issue_details(client, req.issue_id)
        return details
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/testcases/generate", response_model=GenerateResponse)
async def generate(req: GenerateRequest):
    try:
        # Template loading
        if req.custom_template:
            template_content = req.custom_template
        else:
            template_content = load_template(req.template_name)
            
        result = generate_test_cases(
            issue=req.issue_details,
            template_content=template_content,
            api_key=req.api_key,
            provider=req.provider
        )
        
        # Validation: check if at least 5. If not, retry once.
        if len(result["test_cases"]) < 5:
            result = generate_test_cases(
                issue=req.issue_details,
                template_content=template_content + "\nIMPORTANT: Ensure you return at least 5 test cases.",
                api_key=req.api_key,
                provider=req.provider
            )
            
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/testcases/export")
async def export(req: ExportRequest):
    if req.format == "csv":
        output = io.StringIO()
        writer = csv.DictWriter(output, fieldnames=["id", "title", "type", "priority", "preconditions", "steps", "test_data", "expected_result", "linked_jira_id"])
        writer.writeheader()
        for tc in req.test_cases:
            # Flatten steps for CSV
            row = tc.dict()
            row["steps"] = "\n".join(tc.steps)
            writer.writerow(row)
        return {"blob": output.getvalue(), "filename": "test_cases.csv"}
    
    elif req.format == "md":
        md = "# Generated Test Cases\n\n"
        for tc in req.test_cases:
            md += f"## {tc.id}: {tc.title}\n"
            md += f"- **Type:** {tc.type}\n"
            md += f"- **Priority:** {tc.priority}\n"
            md += f"- **Linked Jira:** {tc.linked_jira_id}\n"
            md += f"### Preconditions\n{tc.preconditions}\n"
            md += f"### Steps\n"
            for i, step in enumerate(tc.steps, 1):
                md += f"{i}. {step}\n"
            md += f"### Test Data\n{tc.test_data}\n"
            md += f"### Expected Result\n{tc.expected_result}\n\n"
            md += "---\n\n"
        return {"blob": md, "filename": "test_cases.md"}
    
    else:
        raise HTTPException(status_code=400, detail="Invalid format")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

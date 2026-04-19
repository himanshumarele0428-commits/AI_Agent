from atlassian import Jira
import re

def get_jira_client(url: str, email: str, token: str):
    return Jira(
        url=url,
        username=email,
        password=token,
        cloud=True
    )

def fetch_issue_details(client: Jira, issue_id: str):
    try:
        issue = client.issue(issue_id)
        fields = issue.get('fields', {})
        
        summary = fields.get('summary', '')
        description = fields.get('description', '')
        
        # In Jira v3, description can be an ADF object. 
        # For simplicity in this tool, we might need to handle strings or simple parsing if ADF comes back.
        # Often atlassian-python-api handles the mapping or returns the raw JSON.
        
        # Attempt to extract Acceptance Criteria from description or common custom fields
        # This is often subjective to how Jira is configured. 
        # I'll look for "Acceptance Criteria" header in description if it's a string.
        
        ac = ""
        desc_text = ""
        
        if isinstance(description, dict):
            # Very basic ADF to text converter (extracting text nodes)
            desc_text = parse_adf(description)
        else:
            desc_text = str(description)

        # Basic regex to find AC if explicitly labeled
        ac_match = re.search(r"(?i)Acceptance Criteria[:\-\s\n]+([\s\S]+)", desc_text)
        if ac_match:
            ac = ac_match.group(1).strip()
            desc_text = desc_text.replace(ac_match.group(0), "").strip()

        return {
            "issue_id": issue_id,
            "summary": summary,
            "description": desc_text,
            "acceptance_criteria": ac,
            "issue_type": fields.get('issuetype', {}).get('name', 'Task'),
            "priority": fields.get('priority', {}).get('name', 'Medium'),
            "components": [c.get('name') for c in fields.get('components', [])]
        }
    except Exception as e:
        raise Exception(f"Failed to fetch Jira issue: {str(e)}")

def parse_adf(adf: dict) -> str:
    """Recursively extracts text from Atlassian Document Format (ADF)"""
    text = ""
    if adf.get('type') == 'text':
        text += adf.get('text', '')
    
    content = adf.get('content', [])
    for item in content:
        text += parse_adf(item)
        if item.get('type') in ['paragraph', 'heading', 'listItem']:
            text += "\n"
    return text

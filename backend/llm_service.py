import anthropic
import json
import time
import yaml
import os
from typing import List, Dict, Any
from schemas import TestCase, JiraIssueResponse

import groq

def generate_test_cases(
    issue: JiraIssueResponse, 
    template_content: str, 
    api_key: str,
    model: str = "claude-3-5-sonnet-20240620",
    provider: str = "Claude"
) -> Dict[str, Any]:
    
    system_prompt = f"""
You are a Senior QA Engineer. Your task is to generate at least 5 high-quality, structured test cases based on the provided User Story and Template.
Return the output in a STRICT JSON format following this schema:
{{
  "test_cases": [
    {{
      "id": "TC_001",
      "title": "string",
      "type": "Positive | Negative | Edge | Boundary | Security",
      "priority": "P0 | P1 | P2",
      "preconditions": "string",
      "steps": ["step 1", "step 2"],
      "test_data": "string",
      "expected_result": "string",
      "linked_jira_id": "{issue.issue_id}"
    }}
  ]
}}

Ensure ONLY JSON is returned, without markdown wrappers.
Template Rules:
{template_content}
"""

    user_content = f"""
Jira ID: {issue.issue_id}
Summary: {issue.summary}
Description: {issue.description}
Acceptance Criteria: {issue.acceptance_criteria}
Issue Type: {issue.issue_type}
Priority: {issue.priority}
Components: {', '.join(issue.components)}

Generate at least 5 test cases.
"""

    api_key = api_key.strip()

    start_time = time.time()
    raw_text = ""
    tokens = 0
    
    if provider == "Llama":
        client = groq.Groq(api_key=api_key)
        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_content}
            ],
            response_format={"type": "json_object"}
        )
        raw_text = response.choices[0].message.content
        tokens = response.usage.total_tokens
    else:
        client = anthropic.Anthropic(api_key=api_key)
        response = client.messages.create(
            model="claude-3-5-sonnet-20240620",
            max_tokens=4000,
            system=system_prompt,
            messages=[
                {"role": "user", "content": user_content}
            ]
        )
        raw_text = response.content[0].text
        tokens = response.usage.input_tokens + response.usage.output_tokens
        
    latency = (time.time() - start_time) * 1000
    
    # Parse JSON from response
    try:
        # Find JSON block in response text if LLM adds fluff
        json_start = raw_text.find('{')
        json_end = raw_text.rfind('}') + 1
        json_str = raw_text[json_start:json_end]
        
        data = json.loads(json_str)
        test_cases = data.get("test_cases", [])
        
        return {
            "test_cases": test_cases,
            "latency_ms": latency,
            "tokens_used": tokens
        }
    except Exception as e:
        raise Exception(f"Failed to parse LLM response: {str(e)}")

def load_template(template_name: str) -> str:
    template_path = f"templates/{template_name}.yaml"
    if not os.path.exists(template_path):
        # Fallback to default
        template_path = "templates/functional.yaml"
        
    with open(template_path, 'r') as f:
        return f.read()

import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
});

export const testConnection = (creds) => api.post('/jira/test-connection', creds);
export const fetchIssue = (creds, issueId) => api.post('/jira/fetch-issue', { creds, issue_id: issueId });
export const generateTestCases = (data) => api.post('/testcases/generate', data);
export const exportTestCases = (testCases, format) => api.post('/testcases/export', { test_cases: testCases, format });

export default api;

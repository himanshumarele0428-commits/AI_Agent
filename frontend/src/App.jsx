import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { testConnection, fetchIssue, generateTestCases, exportTestCases } from './api';

// ── Inline SVG Icons (zero-dependency) ──────────────
const Icon = ({ d, size = 16, stroke = 'currentColor', fill = 'none', strokeWidth = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    {Array.isArray(d) ? d.map((path, i) => <path key={i} d={path} />) : <path d={d} />}
  </svg>
);

const ZapIcon    = ({ size }) => <Icon size={size} fill="currentColor" stroke="none" d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />;
const DbIcon     = ({ size }) => <Icon size={size} d={['M12 2C8.13 2 5 3.34 5 5v14c0 1.66 3.13 3 7 3s7-1.34 7-3V5c0-1.66-3.13-3-7-3z','M19 9c0 1.66-3.13 3-7 3S5 10.66 5 9','M19 14c0 1.66-3.13 3-7 3s-7-1.34-7-3']} />;
const SearchIcon = ({ size }) => <Icon size={size} d={['M11 19a8 8 0 100-16 8 8 0 000 16z','M21 21l-4.35-4.35']} />;
const EyeIcon    = ({ size }) => <Icon size={size} d={['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z','M12 9a3 3 0 100 6 3 3 0 000-6z']} />;
const EyeOffIcon = ({ size }) => <Icon size={size} d={['M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94','M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19','M1 1l22 22']} />;
const LinkIcon   = ({ size }) => <Icon size={size} d="M15 7h3a5 5 0 010 10h-3m-6 0H6A5 5 0 011 12m0 0h22" />;
const CpuIcon    = ({ size }) => <Icon size={size} d={['M18 4H6a2 2 0 00-2 2v12a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2z','M9 9h6v6H9z','M9 1v3M15 1v3M9 21v-3M15 21v-3M1 9h3M21 9h-3M1 15h3M21 15h-3']} />;
const FileIcon   = ({ size }) => <Icon size={size} d={['M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z','M14 2v6h6','M16 13H8M16 17H8M10 9H8']} />;
const CopyIcon   = ({ size }) => <Icon size={size} d={['M20 9H11a2 2 0 00-2 2v9a2 2 0 002 2h9a2 2 0 002-2v-9a2 2 0 00-2-2z','M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1']} />;
const CheckIcon  = ({ size }) => <Icon size={size} d={['M22 11.08V12a10 10 0 11-5.93-9.14','M22 4L12 14.01l-3-3']} />;
const AlertIcon  = ({ size }) => <Icon size={size} d={['M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z','M12 9v4M12 17h.01']} />;
const SpinIcon   = ({ size }) => <Icon size={size} d={['M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83']} />;
const SheetIcon  = ({ size }) => <Icon size={size} d={['M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z','M14 2v6h6','M8 13h8M8 17h8M8 9h2']} />;
const ExLinkIcon = ({ size }) => <Icon size={size} d={['M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6','M15 3h6v6','M10 14L21 3']} />;
const ContextIcon= ({ size }) => <Icon size={size} d={['M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z','M14 2v6h6']} />;

export default function App() {
  // State
  const [creds, setCreds]       = useState({ url: '', email: '', token: '' });
  const [apiKey, setApiKey]     = useState('');
  const [issueId, setIssueId]   = useState('');
  const [template, setTemplate] = useState('Functional');
  const [provider, setProvider] = useState('Claude');
  const [showToken, setShowToken] = useState(false);

  const [loading, setLoading]   = useState({ connection: false, fetch: false, generate: false });
  const [status, setStatus]     = useState({ connected: false, msg: '', type: '' });
  const [issueData, setIssueData] = useState(null);
  const [testCases, setTestCases] = useState([]);
  const [stats, setStats]       = useState(null);

  // Handlers
  const handleConnect = async () => {
    setLoading(l => ({ ...l, connection: true }));
    try {
      const res = await testConnection(creds);
      setStatus({ connected: true, msg: `Connected as ${res.data.user}`, type: 'success' });
    } catch (e) {
      setStatus({ connected: false, msg: e.response?.data?.detail || 'Connection failed', type: 'error' });
    } finally {
      setLoading(l => ({ ...l, connection: false }));
    }
  };

  const handleFetch = async () => {
    setLoading(l => ({ ...l, fetch: true }));
    try {
      const res = await fetchIssue(creds, issueId);
      setIssueData(res.data);
      setTestCases([]);
    } catch (e) {
      alert(e.response?.data?.detail || 'Fetch failed');
    } finally {
      setLoading(l => ({ ...l, fetch: false }));
    }
  };

  const handleGenerate = async () => {
    if (!issueData || !apiKey) return;
    setLoading(l => ({ ...l, generate: true }));
    try {
      const res = await generateTestCases({ issue_details: issueData, template_name: template.toLowerCase(), api_key: apiKey, provider: provider });
      setTestCases(res.data.test_cases);
      setStats({ latency: res.data.latency_ms, tokens: res.data.tokens_used });
    } catch (e) {
      alert(e.response?.data?.detail || 'Generation failed');
    } finally {
      setLoading(l => ({ ...l, generate: false }));
    }
  };

  const handleExport = async (format) => {
    try {
      const res = await exportTestCases(testCases, format);
      const blob = new Blob([res.data.blob], { type: 'text/plain' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url; a.download = res.data.filename; a.click();
    } catch { alert('Export failed'); }
  };

  const handleCopy = () => {
    const rows = testCases.map(tc =>
      [tc.id, tc.title, tc.type, tc.priority, tc.preconditions, tc.steps.join('|'), tc.test_data, tc.expected_result].join('\t')
    );
    navigator.clipboard.writeText('ID\tTitle\tType\tPrio\tPrecon\tSteps\tData\tExpected\n' + rows.join('\n'));
    alert('Copied to clipboard (TSV)');
  };

  return (
    <div className="app-shell">
      {/* ── Header ─────────────────────────────────────────── */}
      <header className="app-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 38, height: 38, background: '#5865f2', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
            <ZapIcon size={20} />
          </div>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700, color: '#e6edf3', lineHeight: 1.2 }}>AI Test Generator</div>
            <div style={{ fontSize: 10, color: '#484f58', marginTop: 2, letterSpacing: '0.05em' }}>VIBE Coding • Chapter 07</div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {stats && (
            <div style={{ fontSize: 11, color: '#484f58', background: '#161b27', border: '1px solid #1c2333', borderRadius: 8, padding: '4px 12px', fontFamily: 'monospace', display: 'flex', gap: 12 }}>
              <span style={{ color: '#388bfd' }}>{stats.latency.toFixed(0)}ms</span>
              <span>•</span>
              <span style={{ color: '#3fb950' }}>{stats.tokens} tkn</span>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#161b27', border: '1px solid #1c2333', borderRadius: 8, padding: '6px 14px' }}>
            <span style={{ fontSize: 11, color: '#6e7681' }}>Powered by {provider === 'Claude' ? 'Claude 3.5' : 'Groq · Llama 3.3'}</span>
            <span style={{ color: '#484f58' }}><ExLinkIcon size={13} /></span>
          </div>
        </div>
      </header>

      {/* ── Body ───────────────────────────────────────────── */}
      <div className="app-body">

        {/* ── LEFT PANEL ─────────────────────────────────── */}
        <aside className="left-panel">

          {/* Card 1: Jira Connection */}
          <div className="card">
            <div className="card-header">
              <div className="card-icon" style={{ background: '#1e2440' }}>
                <span style={{ color: '#5865f2' }}><DbIcon size={18} /></span>
              </div>
              <div>
                <div className="card-title">Jira Connection</div>
                <div className="card-subtitle">Configure your Jira instance</div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Base URL</label>
              <input className="form-input" placeholder="https://your-org.atlassian.net"
                value={creds.url} onChange={e => setCreds(c => ({ ...c, url: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input className="form-input" placeholder="your@email.com"
                value={creds.email} onChange={e => setCreds(c => ({ ...c, email: e.target.value }))} />
            </div>
            <div className="form-group">
              <label className="form-label">API Token</label>
              <div className="input-with-icon">
                <input className="form-input" type={showToken ? 'text' : 'password'} placeholder="••••••••••••••••••"
                  value={creds.token} onChange={e => setCreds(c => ({ ...c, token: e.target.value }))} />
                <button className="input-icon-btn" onClick={() => setShowToken(v => !v)}>
                  {showToken ? <EyeOffIcon size={15} /> : <EyeIcon size={15} />}
                </button>
              </div>
            </div>

            <button className="btn-primary" onClick={handleConnect} disabled={loading.connection}>
              {loading.connection
                ? <span className="animate-spin"><SpinIcon size={15} /></span>
                : <span style={{ color: 'rgba(255,255,255,0.8)' }}><LinkIcon size={15} /></span>}
              Test Connection
            </button>

            {status.msg && (
              <div className={`alert ${status.type === 'success' ? 'alert-success' : 'alert-error'}`}>
                {status.type === 'success' ? <CheckIcon size={13} /> : <AlertIcon size={13} />}
                {status.msg}
              </div>
            )}
          </div>

          {/* Card 2: Issue Lookup + LLM */}
          <div className="card">
            <div className="card-header">
              <div className="card-icon" style={{ background: '#1a1f35' }}>
                <span style={{ color: '#818cf8' }}><SearchIcon size={18} /></span>
              </div>
              <div>
                <div className="card-title">Issue Lookup</div>
                <div className="card-subtitle">Fetch a Jira issue and configure generation</div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Jira Issue ID</label>
              <div className="fetch-row">
                <input className="form-input" placeholder="e.g. PROJ-123" style={{ fontFamily: 'monospace', letterSpacing: '0.05em' }}
                  value={issueId} onChange={e => setIssueId(e.target.value)} />
                <button className="btn-fetch" onClick={handleFetch} disabled={loading.fetch || !status.connected}>
                  {loading.fetch ? <span className="animate-spin"><SpinIcon size={14} /></span> : <SearchIcon size={14} />}
                  Fetch
                </button>
              </div>
              {!status.connected && <div className="helper-text">Connect to Jira first</div>}
            </div>

            {/* LLM Provider */}
            <div style={{ marginBottom: 14 }}>
              <div className="section-label">
                <CpuIcon size={12} />
                LLM Provider
              </div>
              <div className="provider-grid">
                <div className={`provider-card ${provider === 'Claude' ? 'active' : ''}`} onClick={() => setProvider('Claude')}>
                  <ZapIcon size={18} />
                  <div className="provider-card-name">Claude Sonnet</div>
                  <div className="provider-card-sub">Anthropic</div>
                </div>
                <div className={`provider-card ${provider === 'Llama' ? 'active' : ''}`} onClick={() => setProvider('Llama')} style={{ position: 'relative' }}>
                  <ZapIcon size={18} />
                  <div className="provider-card-name">Llama 3.3 70B</div>
                  <div className="provider-card-sub" style={{ color: provider === 'Llama' ? '#5865f2' : undefined }}>Groq (Fast)</div>
                  {provider === 'Llama' && <div className="provider-dot" />}
                </div>
              </div>
            </div>

            {/* API Key */}
            <div className="form-group">
              <label className="form-label">{provider === 'Claude' ? 'Anthropic API Key' : 'Groq API Key'}</label>
              <input className="form-input" type="password" placeholder={provider === 'Claude' ? "sk-ant-..." : "gsk-..."} value={apiKey} onChange={e => setApiKey(e.target.value)} />
            </div>

            {/* Test Template */}
            <div style={{ marginBottom: 14 }}>
              <div className="section-label">
                <FileIcon size={12} />
                Test Template
              </div>
              <select className="form-select" value={template} onChange={e => setTemplate(e.target.value)}>
                <option>Functional</option>
                <option>Regression</option>
                <option>Smoke</option>
                <option>Edge Case</option>
                <option>Security</option>
              </select>
            </div>

            <button className="btn-primary" onClick={handleGenerate} disabled={loading.generate || !issueData || !apiKey}>
              {loading.generate
                ? <span className="animate-spin"><SpinIcon size={15} /></span>
                : <FileIcon size={15} />}
              Generate Test Cases
            </button>
          </div>
        </aside>

        {/* ── RIGHT PANEL ────────────────────────────────── */}
        <div className="right-panel">

          {/* Issue Context Card */}
          <div className="context-panel">
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginBottom: 16 }}>
              <div className="card-icon" style={{ background: '#1c2333', width: 36, height: 36 }}>
                <span style={{ color: '#484f58' }}><ContextIcon size={16} /></span>
              </div>
              <div>
                <div className="card-title" style={{ fontSize: 14 }}>Issue Context</div>
                <div className="card-subtitle">Fetch an issue to see its details</div>
              </div>
            </div>

            {issueData ? (
              <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
                <div style={{ display: 'flex', gap: 6, marginBottom: 10, alignItems: 'center' }}>
                  <span style={{ fontFamily: 'monospace', fontSize: 11, fontWeight: 700, color: '#5865f2', background: '#1e2440', padding: '2px 8px', borderRadius: 4 }}>
                    {issueData.issue_id}
                  </span>
                  <span style={{ fontSize: 11, color: '#484f58' }}>·</span>
                  <span style={{ fontSize: 11, color: '#484f58' }}>{issueData.issue_type} · {issueData.priority}</span>
                </div>
                <div style={{ fontSize: 15, fontWeight: 700, color: '#e6edf3', marginBottom: 10 }}>{issueData.summary}</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#484f58', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>DESCRIPTION</div>
                    <p style={{ fontSize: 12, color: '#6e7681', lineHeight: 1.65, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {issueData.description || '—'}
                    </p>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#484f58', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 6 }}>ACCEPTANCE CRITERIA</div>
                    <p style={{ fontSize: 12, color: '#6e7681', lineHeight: 1.65, fontStyle: 'italic', display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                      {issueData.acceptance_criteria || 'No explicit criteria found.'}
                    </p>
                  </div>
                </div>
              </motion.div>
            ) : (
              <div>
                <div style={{ height: 10, background: '#1c2333', borderRadius: 4, marginBottom: 8, width: '70%' }} />
                <div style={{ height: 10, background: '#1c2333', borderRadius: 4, marginBottom: 8, width: '100%' }} />
                <div style={{ height: 10, background: '#1c2333', borderRadius: 4, width: '85%' }} />
              </div>
            )}
          </div>

          {/* Test Cases / Output Panel */}
          <div className="output-panel">
            {loading.generate ? (
              <div className="empty-state">
                <div className="empty-state-icon" style={{ animation: 'spin 1.5s linear infinite', color: '#5865f2' }}>
                  <SpinIcon size={24} />
                </div>
                <div className="empty-state-title">Generating test cases…</div>
                <div className="empty-state-desc">
                  Claude is analyzing your user story and crafting coverage scenarios.
                </div>
              </div>
            ) : testCases.length > 0 ? (
              <>
                <div className="results-header">
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#e6edf3' }}>Generated Test Cases</div>
                    <div style={{ fontSize: 11, color: '#484f58', marginTop: 2 }}>{testCases.length} cases · {template}</div>
                  </div>
                  <div className="results-actions">
                    <button className="btn-secondary" onClick={handleCopy}><CopyIcon size={14} /> Copy TSV</button>
                    <button className="btn-secondary" onClick={() => handleExport('csv')}><SheetIcon size={14} /> Export CSV</button>
                    <button className="btn-secondary" onClick={() => handleExport('md')}><FileIcon size={14} /> Export MD</button>
                  </div>
                </div>
                <div className="results-body">
                  {testCases.map((tc, i) => (
                    <motion.div key={i} className="tc-card" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                      <div className="tc-header">
                        <span className="tc-id">{tc.id}</span>
                        <span className={`tc-badge ${tc.priority === 'P0' ? 'tc-badge-p0' : tc.priority === 'P1' ? 'tc-badge-p1' : 'tc-badge-p2'}`}>
                          {tc.priority} · {tc.type}
                        </span>
                      </div>
                      <div className="tc-title">{tc.title}</div>
                      <div className="tc-steps">
                        {tc.steps.map((s, si) => (
                          <div key={si} style={{ display: 'flex', gap: 8, marginBottom: 3 }}>
                            <span style={{ color: '#3d444d', minWidth: 18 }}>{si + 1}.</span>
                            <span>{s}</span>
                          </div>
                        ))}
                      </div>
                      <div className="tc-result">✓ {tc.expected_result}</div>
                    </motion.div>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <ZapIcon size={22} />
                </div>
                <div className="empty-state-title">No Test Cases Yet</div>
                <div className="empty-state-desc">
                  Connect to Jira, fetch an issue, and generate test cases. They'll appear here.
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

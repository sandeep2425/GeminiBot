import { useState, useRef } from 'react'
import ReactMarkdown from 'react-markdown'

import './App.css'

function App() {
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 👇 toast state
  const [copied, setCopied] = useState(false);

  const answerRef = useRef(null);

  const handleQuestionChange = (event) => {
    setQuestion(event.target.value);
  };

  const askQuestionToAPI = async (q) => {
    if (!q || !q.trim()) return;
    setLoading(true);
    setError(null);
    setAnswer('');
    try {
      const res = await fetch('http://localhost:8080/api/qna/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q })
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => res.statusText);
        throw new Error(errText || `Request failed (${res.status})`);
      }

      const data = await res.json();

      // ✅ safer parsing
      let text = 'No answer found';
      try {
        const parsed = JSON.parse(data.answer);
        text =
          parsed?.candidates?.[0]?.content?.parts?.[0]?.text ??
          data.answer ??
          'No answer found';
      } catch {
        text = data.answer || 'No answer found';
      }

      setAnswer(text);

      // ✅ scroll into view
      setTimeout(() => {
        answerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 120);
    } catch (err) {
      setError(err.message || 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event) => {
    event?.preventDefault();
    askQuestionToAPI(question);
  };

  const handleClear = () => {
    setQuestion('');
    setAnswer('');
    setError(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(answer || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000); // hide after 2s
    } catch {
      // ignore
    }
  };

  return (
    <div className="app-wrap">
      <header>
        <h1>GeminiBot</h1>
        <p className="small">
          Ask anything — answers rendered with Markdown & styled for readability.
        </p>
      </header>

      <div className="container">
        <form className="qna" onSubmit={handleSubmit}>
          <div className="question">
            <label className="small" htmlFor="question">
              Your question
            </label>
            <textarea
              id="question"
              placeholder="Type your question here (markdown supported)..."
              value={question}
              onChange={handleQuestionChange}
              rows={6}
            />
            <div className="controls">
              <button
                className="btn primary"
                type="submit"
                disabled={loading || !question.trim()}
              >
                {loading ? <span className="loader" aria-hidden /> : 'Ask'}
              </button>
              <button
                type="button"
                className="btn ghost"
                onClick={handleClear}
              >
                Clear
              </button>
              {answer && (
                <button
                  type="button"
                  className="btn ghost"
                  onClick={handleCopy}
                >
                  Copy
                </button>
              )}
            </div>
          </div>

          <div className="submit" aria-hidden>
            <div style={{ height: 12 }} />
            <div className="meta small">Server: http://localhost:8080</div>
            <div style={{ height: 8 }} />
            <button
              type="button"
              className="btn outline"
              onClick={() => askQuestionToAPI(question)}
              disabled={loading || !question.trim()}
            >
              Quick Ask
            </button>
          </div>
        </form>

        <div className="answer" ref={answerRef}>
          {error ? (
            <p className="small" style={{ color: '#ff8a80' }}>{error}</p>
          ) : (
            <div className="markdown-wrap">
              <ReactMarkdown>
                {answer || 'No answer yet.'}
              </ReactMarkdown>
            </div>
          )}
        </div>
      </div>

      {/* 👇 Toast notification */}
      {copied && (
        <div className="toast">✅ Copied to clipboard!</div>
      )}
    </div>
  );
}

export default App;

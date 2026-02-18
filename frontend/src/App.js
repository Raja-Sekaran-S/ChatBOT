import React, { useState } from 'react';
import './App.css';

function App() {
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!query.trim() || loading) return;

    const userMessage = { type: 'user', text: query };
    setMessages(prev => [...prev, userMessage]);
    
    const currentQuery = query;
    setQuery('');
    setLoading(true);

    try {
      const response = await fetch('/api/logs/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: currentQuery })
      });

      const data = await response.json();
      const logs = data.result?.data || [];
      
      const botMessage = {
        type: 'bot',
        text: `Found ${logs.length} log entries.`
      };

      setMessages(prev => [...prev, botMessage]);
      setResults(logs);
    } catch (error) {
      const errorMessage = { type: 'bot', text: 'Error processing query.' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <div className="header">
        <h1>📊 Log Chat Assistant</h1>
      </div>

      <div className="container">
        <div className="chat-section">
          <div className="messages">
            {messages.length === 0 && (
              <div className="welcome">
                <p>👋 Ask me about your logs!</p>
                <p>Try: "show me errors" or "latest warnings"</p>
              </div>
            )}
            
            {messages.map((msg, idx) => (
              <div key={idx} className={`message ${msg.type}`}>
                <div className="icon">{msg.type === 'user' ? '👤' : '🤖'}</div>
                <div className="text">{msg.text}</div>
              </div>
            ))}

            {loading && (
              <div className="message bot">
                <div className="icon">🤖</div>
                <div className="text">Thinking...</div>
              </div>
            )}
          </div>

          <form onSubmit={handleSubmit} className="input-form">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask about logs..."
              disabled={loading}
            />
            <button type="submit" disabled={loading}>
              {loading ? '⏳' : '➤'}
            </button>
          </form>
        </div>

        {results.length > 0 && (
          <div className="results-section">
            <h3>Results ({results.length})</h3>
            {results.map((log) => (
              <div key={log.id} className="log-card">
                <div className="log-header">
                  <span className={`badge ${log.level.toLowerCase()}`}>
                    {log.level}
                  </span>
                  <span className="service">{log.service}</span>
                  <span className="time">
                    {new Date(log.timestamp).toLocaleString()}
                  </span>
                </div>
                <div className="log-message">{log.message}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default App;

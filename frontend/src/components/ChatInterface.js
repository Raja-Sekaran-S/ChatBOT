import React, { useState } from 'react';
import './ChatInterface.css';

function ChatInterface({ onQuery, loading }) {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 1,
      type: 'bot',
      text: 'Hello! I can help you analyze logs. Try asking me things like:\n• Show me recent errors\n• How many log entries are there?\n• Tell me about the payment-service\n• Show me warning logs',
    },
  ]);
  const [results, setResults] = useState([]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const query = input;
    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: query,
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setResults([]);

    const response = await onQuery(query);
    
    const botMessage = {
      id: Date.now() + 1,
      type: 'bot',
      text: response.success 
        ? `Found ${response.count} log entries matching your query.`
        : 'Error processing your query. Please try again.',
    };

    setMessages((prev) => [...prev, botMessage]);
    setResults(response.data || []);
  };

  return (
    <div className="chat-interface">
      <div className="chat-messages">
        {messages.map((msg) => (
          <div key={msg.id} className={`message ${msg.type}`}>
            <div className="message-avatar">
              {msg.type === 'user' ? '👤' : '🤖'}
            </div>
            <div className="message-content">
              <p>{msg.text}</p>
            </div>
          </div>
        ))}

        {loading && (
          <div className="message bot">
            <div className="message-avatar">🤖</div>
            <div className="message-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
      </div>

      <form className="chat-input-form" onSubmit={handleSendMessage}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask me about your logs..."
          disabled={loading}
        />
        <button type="submit" disabled={loading}>
          {loading ? '⏳' : '📤'}
        </button>
      </form>

      {results.length > 0 && (
        <div className="query-results">
          <h3>Results ({results.length})</h3>
          <div className="results-preview">
            {results.slice(0, 5).map((log) => (
              <div key={log.id} className="result-item">
                <span className={`level-badge ${log.level.toLowerCase()}`}>
                  {log.level}
                </span>
                <span className="service">{log.service}</span>
                <p>{log.message.substring(0, 100)}...</p>
                <small>{new Date(log.timestamp).toLocaleString()}</small>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ChatInterface;

-- Initialize logs database and table
-- Database is already created via POSTGRES_DB environment variable, so we just initialize tables

-- Create logs table
CREATE TABLE logs (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  level VARCHAR(20) NOT NULL,
  service VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  trace_id VARCHAR(100)
);

-- Create indexes for performance
CREATE INDEX idx_logs_timestamp ON logs(timestamp DESC);
CREATE INDEX idx_logs_level ON logs(level);
CREATE INDEX idx_logs_service ON logs(service);
CREATE INDEX idx_logs_trace_id ON logs(trace_id);

-- Insert sample data
INSERT INTO logs (level, service, message, metadata, trace_id) VALUES
('INFO', 'api-service', 'Server started successfully', '{"port": 3000}', 'trace-001'),
('INFO', 'database', 'Connection pool initialized with 10 connections', '{"connections": 10}', 'trace-002'),
('DEBUG', 'auth-service', 'User authentication initiated', '{"user_id": "user123"}', 'trace-003'),
('INFO', 'api-service', 'GET /api/users completed', '{"status": 200, "duration_ms": 145}', 'trace-004'),
('WARNING', 'cache-service', 'Cache miss for key: user_preferences_123', '{"key": "user_preferences_123"}', 'trace-005'),
('ERROR', 'database', 'Query timeout after 30000ms', '{"query": "SELECT * FROM large_table", "timeout": 30000}', 'trace-006'),
('INFO', 'email-service', 'Email sent successfully', '{"recipient": "user@example.com", "template": "welcome"}', 'trace-007'),
('WARNING', 'api-service', 'High memory usage detected: 87%', '{"memory_percent": 87}', 'trace-008'),
('ERROR', 'payment-service', 'Payment processing failed: Invalid card', '{"error_code": "invalid_card", "amount": 99.99}', 'trace-009'),
('INFO', 'scheduler', 'Daily backup completed', '{"backup_size_mb": 2048, "duration_ms": 5000}', 'trace-010'),
('DEBUG', 'websocket', 'New client connected', '{"client_id": "ws-client-1"}', 'trace-011'),
('ERROR', 'api-service', 'Unhandled exception in route handler', '{"route": "/api/upload", "error": "ENOENT: no such file or directory"}', 'trace-012'),
('INFO', 'notification-service', 'Notification queued', '{"notification_id": "notif-456", "user_id": "user789"}', 'trace-013'),
('WARNING', 'storage-service', 'Disk space low: only 5GB remaining', '{"available_space_gb": 5}', 'trace-014'),
('INFO', 'auth-service', 'Token refreshed for user: user456', '{"user_id": "user456"}', 'trace-015');

-- Create a view for log statistics
CREATE VIEW log_stats AS
SELECT 
  level,
  COUNT(*) as count,
  ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM logs), 2) as percentage
FROM logs
GROUP BY level
ORDER BY count DESC;

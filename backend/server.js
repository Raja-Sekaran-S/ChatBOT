import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { Pool } from 'pg';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';

dotenv.config();

const app = express();
app.use(express.json());
app.use(cors());

// PostgreSQL Pool
const pool = new Pool({
  user: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT) || 5432,
  database: process.env.DATABASE_NAME || 'logs_db',
  max: 20, // Maximum connections
  idleTimeoutMillis: 30000, // 30 seconds
  connectionTimeoutMillis: 2000, // 2 seconds
});

// Ollama Configuration
const OLLAMA_HOST = process.env.OLLAMA_HOST || 'http://localhost:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'tinyllama';
const USE_LLM = process.env.USE_LLM !== 'false'; // Enable LLM by default

// Test database connection
pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

// Routes

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'MCP Server is running' });
});

// Get all logs
app.get('/api/logs', async (req, res) => {
  try {
    let { limit = 50, offset = 0, level, search } = req.query;
    
    // Validate input parameters
    limit = Math.min(Math.max(parseInt(limit) || 50, 1), 500); // 1-500 range
    offset = Math.max(parseInt(offset) || 0, 0);
    
    // Validate level if provided
    if (level && !['ERROR', 'WARNING', 'INFO', 'DEBUG'].includes(level.toUpperCase())) {
      return res.status(400).json({ error: 'Invalid log level' });
    }
    
    let query = 'SELECT * FROM logs WHERE 1=1';
    const params = [];

    if (level) {
      query += ` AND level = $${params.length + 1}`;
      params.push(level);
    }

    if (search) {
      query += ` AND (message ILIKE $${params.length + 1} OR service ILIKE $${params.length + 1})`;
      params.push(`%${search}%`);
    }

    query += ' ORDER BY timestamp DESC LIMIT $' + (params.length + 1) + ' OFFSET $' + (params.length + 2);
    params.push(parseInt(limit), parseInt(offset));

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching logs:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get log statistics
app.get('/api/logs/stats', async (req, res) => {
  try {
    const countResult = await pool.query('SELECT COUNT(*) as total FROM logs');
    const totalLogs = parseInt(countResult.rows[0].total);
    
    if (totalLogs === 0) {
      return res.json([]);
    }
    
    const result = await pool.query(`
      SELECT 
        level, 
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / $1, 2) as percentage
      FROM logs
      GROUP BY level
      ORDER BY count DESC
    `, [totalLogs]);
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: error.message });
  }
});

// Natural language query for logs
app.post('/api/logs/query', async (req, res) => {
  try {
    const { query, sessionId } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    // Simple natural language processing for log queries
    const result = await processNaturalLanguageQuery(query);

    res.json({
      sessionId: sessionId || uuidv4(),
      query,
      result,
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Error processing query:', error);
    res.status(500).json({ error: error.message });
  }
});

// Get logs by date range
app.get('/api/logs/range', async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
    
    // Validate date parameters
    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }
    
    // Basic date format validation
    const dateRegex = /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2})?Z?$/;
    if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
      return res.status(400).json({ error: 'Invalid date format. Use ISO 8601' });
    }

    const result = await pool.query(
      `SELECT * FROM logs 
       WHERE timestamp >= $1 AND timestamp <= $2 
       ORDER BY timestamp DESC LIMIT 500`,
      [startDate, endDate]
    );

    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching logs by range:', error);
    res.status(500).json({ error: error.message });
  }
});

// Process natural language queries with LLM
async function processNaturalLanguageQuery(userQuery) {
  try {
    // If LLM is disabled, fall back to rule-based
    if (!USE_LLM) {
      return await ruleBased(userQuery);
    }

    // Check if Ollama is available
    try {
      await axios.get(`${OLLAMA_HOST}/api/tags`, { timeout: 5000 });
    } catch (error) {
      console.warn('⚠️  Ollama not available, falling back to rule-based system');
      return await ruleBased(userQuery);
    }

    // Get database schema info
    const schemaInfo = await getSchemaInfo();

    // Create a system prompt that teaches the LLM to generate SQL
    const systemPrompt = `You are a PostgreSQL SQL query generator for analyzing logs.

Database Schema:
${schemaInfo}

Convert the user's natural language request into a SQL query.
Return ONLY the SQL query, no explanation.
Rules:
- ONLY SELECT queries are allowed - NO DROP, DELETE, INSERT, UPDATE, ALTER, TRUNCATE, EXEC, EXECUTE
- Always use parameterized queries where appropriate
- For text searches, use ILIKE with wildcards
- For counting, use COUNT(*)
- Always ORDER BY timestamp DESC for time-series queries
- Limit results to 50 unless specified otherwise
- Use appropriate WHERE conditions based on the query
- Do not attempt to modify database structure or data
- The query will be executed with strict validation`;

    // Call Ollama to generate SQL with a longer timeout
    let sqlQuery;
    try {
      sqlQuery = await Promise.race([
        generateSQLWithLLM(userQuery, systemPrompt),
        new Promise((_, reject) => setTimeout(() => reject(new Error('LLM query timeout')), 70000))
      ]);
    } catch (timeoutError) {
      console.warn('⚠️  LLM query timeout, falling back to rule-based system');
      return await ruleBased(userQuery);
    }

    // Validate and execute the query
    if (!sqlQuery || sqlQuery.trim().length === 0) {
      return { success: false, error: 'Failed to generate SQL query', using_llm: true };
    }

    // Safety checks: ensure it's a SELECT query and not dangerous
    const trimmedQuery = sqlQuery.trim();
    if (!trimmedQuery.toUpperCase().startsWith('SELECT')) {
      return { success: false, error: 'Only SELECT queries are allowed', using_llm: true };
    }
    
    // Check for dangerous keywords
    const dangerousKeywords = ['DROP', 'DELETE', 'INSERT', 'UPDATE', 'ALTER', 'TRUNCATE', 'EXEC', 'EXECUTE'];
    for (const keyword of dangerousKeywords) {
      if (trimmedQuery.toUpperCase().includes(keyword)) {
        return { success: false, error: `${keyword} statements are not allowed`, using_llm: true };
      }
    }

    try {
      // Execute with timeout
      const result = await Promise.race([
        pool.query(trimmedQuery),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Query timeout')), 60000))
      ]);
      return {
        success: true,
        data: result.rows,
        count: result.rows.length,
        sql: trimmedQuery, // Include generated SQL for debugging
        using_llm: true,
      };
    } catch (dbError) {
      // If SQL query fails, log it and try rule-based fallback
      console.error('SQL execution failed:', trimmedQuery, dbError.message);
      return await ruleBased(userQuery);
    }
  } catch (error) {
    console.error('Error in LLM processing:', error.message);
    // Fallback to rule-based
    return await ruleBased(userQuery);
  }
}

// Get database schema information
async function getSchemaInfo() {
  try {
    const result = await pool.query(`
      SELECT column_name, data_type 
      FROM information_schema.columns 
      WHERE table_name = 'logs'
      ORDER BY ordinal_position
    `);
    
    const columns = result.rows.map(row => `- ${row.column_name} (${row.data_type})`).join('\n');
    
    return `Table: logs
Columns:
${columns}

Services available: api-service, database, auth-service, cache-service, email-service, payment-service, notification-service, storage-service, scheduler, websocket
Log levels: ERROR, WARNING, INFO, DEBUG`;
  } catch (error) {
    return 'Table: logs with columns: id, timestamp, level, service, message, metadata, trace_id';
  }
}

// Call Ollama API to generate SQL
async function generateSQLWithLLM(userQuery, systemPrompt) {
  try {
    const response = await axios.post(
      `${OLLAMA_HOST}/api/generate`,
      {
        model: OLLAMA_MODEL,
        prompt: `You are a SQL generator. Generate ONLY a PostgreSQL SELECT query.

Table: logs
Columns: id, timestamp, level, service, message, metadata, trace_id
IMPORTANT: Column name is "timestamp" NOT "timesamp"

Query request: ${userQuery}

Generate SELECT query only, no explanations:`,
        stream: false,
        temperature: 0.1,
        options: {
          num_predict: 150
        }
      },
      { timeout: 60000 }  // 60 seconds timeout
    );

    const generatedText = response.data.response;
    // Extract SQL from the response (remove markdown if present)
    const sqlMatch = generatedText.match(/```sql\n?([\s\S]*?)\n?```/) || 
                     generatedText.match(/SELECT[\s\S]*?(?=;|$)/i);
    
    const sql = sqlMatch 
      ? sqlMatch[1] || sqlMatch[0] 
      : generatedText.trim();

    return sql;
  } catch (error) {
    console.error('Ollama API error:', error.message);
    throw error;
  }
}

// Fallback rule-based query processor
async function ruleBased(query) {
  const lowerQuery = query.toLowerCase();
  let sqlQuery = '';
  let params = [];
  
  // Simple pattern matching for common queries
  if (lowerQuery.includes('count') || lowerQuery.includes('how many') || lowerQuery.includes('total') || lowerQuery.includes('available logs')) {
    // Handle count/total queries
    if (lowerQuery.includes('error')) {
      sqlQuery = `SELECT * FROM logs WHERE level = 'ERROR' ORDER BY timestamp DESC LIMIT 50`;
    } else if (lowerQuery.includes('warning')) {
      sqlQuery = `SELECT * FROM logs WHERE level = 'WARNING' ORDER BY timestamp DESC LIMIT 50`;
    } else {
      sqlQuery = `SELECT * FROM logs ORDER BY timestamp DESC LIMIT 50`;
    }
  } else if (lowerQuery.includes('error')) {
    sqlQuery = `SELECT * FROM logs WHERE level = $1 ORDER BY timestamp DESC LIMIT 20`;
    params = ['ERROR'];
  } else if (lowerQuery.includes('warning')) {
    sqlQuery = `SELECT * FROM logs WHERE level = $1 ORDER BY timestamp DESC LIMIT 20`;
    params = ['WARNING'];
  } else if (lowerQuery.includes('info')) {
    sqlQuery = `SELECT * FROM logs WHERE level = $1 ORDER BY timestamp DESC LIMIT 20`;
    params = ['INFO'];
  } else if (lowerQuery.includes('debug')) {
    sqlQuery = `SELECT * FROM logs WHERE level = $1 ORDER BY timestamp DESC LIMIT 20`;
    params = ['DEBUG'];
  } else if (lowerQuery.includes('service')) {
    const serviceMatch = query.match(/service[:\s]+([a-zA-Z0-9-_]+)/i);
    if (serviceMatch) {
      sqlQuery = `SELECT * FROM logs WHERE service = $1 ORDER BY timestamp DESC LIMIT 20`;
      params = [serviceMatch[1]];
    } else {
      sqlQuery = `SELECT DISTINCT service FROM logs`;
    }
  } else if (lowerQuery.includes('last') || lowerQuery.includes('recent')) {
    sqlQuery = `SELECT * FROM logs ORDER BY timestamp DESC LIMIT 20`;
  } else {
    // Default: search in message using ILIKE with parameter
    sqlQuery = `SELECT * FROM logs WHERE message ILIKE $1 ORDER BY timestamp DESC LIMIT 20`;
    params = [`%${query}%`];
  }

  try {
    const result = params.length > 0 
      ? await pool.query(sqlQuery, params)
      : await pool.query(sqlQuery);
    return {
      success: true,
      data: result.rows,
      count: result.rows.length,
      using_llm: false,
    };
  } catch (error) {
    return {
      success: false,
      error: error.message,
      using_llm: false,
    };
  }
}

// Database status
app.get('/api/db-status', async (req, res) => {
  try {
    const result = await pool.query('SELECT NOW()');
    res.json({ status: 'connected', serverTime: result.rows[0].now });
  } catch (error) {
    res.status(500).json({ status: 'disconnected', error: error.message });
  }
});

const PORT = process.env.MCP_SERVER_PORT || 3000;

app.listen(PORT, () => {
  console.log(`MCP Log Chat Server running on http://localhost:${PORT}`);
  console.log('Database:', process.env.DATABASE_NAME);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, closing database connections...');
  await pool.end();
  process.exit(0);
});

# Log Chat MCP Server - Complete POC

A ChatGPT-like system for analyzing and interacting with PostgreSQL logs using an MCP server, Node.js backend, and a modern React UI. Everything is containerized with Docker for easy deployment.

## 🚀 Project Overview

This POC demonstrates a complete solution for:
- **Natural Language Log Queries**: Ask questions about your logs in plain English
- **Real-time Log Analysis**: View, filter, and analyze logs through an intuitive interface
- **MCP Server Integration**: Model Context Protocol server for advanced capabilities
- **Docker Containerization**: Complete production-ready setup with docker-compose
- **Modern UI**: ChatGPT-like interface built with React

## 📁 Project Structure

```
MCPServerTrials/
├── backend/                    # Node.js MCP Server
│   ├── server.js              # Main server file
│   ├── package.json           # Dependencies
│   └── .env.example           # Environment variables template
├── frontend/                  # React UI
│   ├── public/
│   │   └── index.html        # HTML entry point
│   ├── src/
│   │   ├── App.js            # Main app component
│   │   ├── App.css           # App styles
│   │   ├── index.js          # React entry point
│   │   ├── index.css         # Global styles
│   │   └── components/       # React components
│   │       ├── ChatInterface.js
│   │       ├── LogViewer.js
│   │       └── Stats.js
│   └── package.json          # React dependencies
├── database/                 # Database setup
│   ├── init.sql             # Database initialization script
│   └── init.sh              # Initialization shell script
├── docker/                   # Docker configuration
│   ├── Dockerfile.server    # Backend container
│   ├── Dockerfile.ui        # Frontend container
│   ├── docker-compose.yml   # Orchestration
│   ├── nginx.conf           # Nginx proxy configuration
│   ├── start.sh             # Start script
│   └── stop.sh              # Stop script
└── README.md                # This file
```

## ✨ Features

### 1. **AI-Powered Natural Language Queries** 🧠
- **LLM-Based Query Generation**: Uses Ollama + Mistral to understand queries semantically
- Converts natural language to dynamic SQL queries
- Fallback to rule-based system if LLM unavailable
- Examples:
  - "Show me errors from the payment service in the last 2 hours"
  - "Which services had the most warnings today?"
  - "List all debug logs for the database service"

### 2. **Chat Interface**
- Conversational AI-like experience with query history
- Real-time response generation using LLM
- Intelligent query understanding
- Fallback responses when LLM is unavailable

### 3. **Log Viewer**
- Comprehensive log table with sorting
- Color-coded log levels (ERROR, WARNING, INFO, DEBUG)
- Service and trace ID tracking
- Timestamp display with formatting
- Responsive design

### 3. **Statistics Dashboard**
- Log level distribution
- Percentage breakdown
- Visual progress bars
- Total log count

### 4. **Backend API**
- RESTful API endpoints
- **LLM-powered natural language query processing** ✨
- Log filtering and search
- Database statistics
- Health checks

## 🛠️ Technology Stack

### Backend
- **Node.js**: Server runtime
- **Express**: Web framework
- **PostgreSQL**: Database
- **pg**: PostgreSQL client
- **Ollama + Mistral**: Free local LLM for query generation
- **Axios**: HTTP client

### LLM Integration
- **Ollama**: Local LLM runtime (completely free)
- **Mistral**: 7B parameter model (fast, efficient)
- No API costs, no rate limits, private
- Runs entirely on your machine

### Frontend
- **React 18**: UI framework
- **React Scripts**: Build tooling
- **Axios**: HTTP client
- **date-fns**: Date utilities
- **CSS3**: Modern styling

### DevOps
- **Docker**: Containerization
- **Docker Compose**: Orchestration
- **PostgreSQL 15**: Database container
- **Nginx**: Reverse proxy

## 📋 Prerequisites

Before you begin, ensure you have:
- Docker Desktop installed
- Docker Compose (usually included with Docker Desktop)
- Git
- 4GB+ RAM available
- ✅ **NO need to install Ollama separately** - it runs in Docker!

**For local development (without Docker):**
- Node.js 18+ (backend)
- Node.js 18+ (frontend)
- PostgreSQL 15+ (local database)
- Ollama (optional, for LLM features)

## 🚀 Quick Start with Docker (Everything Containerized!)

### 1. Clone the repository
```bash
cd MCPServerTrials
```

### 2. Build and start all services
```bash
chmod +x docker/start.sh
./docker/start.sh
```

This will:
- ✅ Build Docker images for the backend and frontend
- ✅ Start PostgreSQL database with sample logs
- ✅ Start Ollama LLM service (pulls Mistral model automatically ~4GB on first run)
- ✅ Start the Node.js API server
- ✅ Start the React UI with Nginx

**⏳ First Run Note:** On the first run, Ollama will download the Mistral model (~4GB). This takes 5-10 minutes. Subsequent runs will start instantly.

### 3. Access the application

| Service | URL | Purpose |
|---------|-----|---------|
| 📊 Dashboard | http://localhost | Chat interface & logs |
| 🔌 API Server | http://localhost:3000 | REST API |
| 🐘 PostgreSQL | localhost:5432 | Database |
| 🤖 Ollama | http://localhost:11434 | LLM Service |

### 4. Try some queries

In the Chat tab, try:
- "Show me recent errors"
- "How many warnings are there?"
- "Tell me about payment-service"
- "What happened in the database?"
- "Show me info logs from the last hour"

### 5. Stop the services
```bash
./docker/stop.sh
```

**Note:** All services (PostgreSQL, Ollama, API, UI) run in Docker containers. Nothing is installed on your machine.

## 🏃 Local Development Setup

### Backend Setup (with local Ollama)

```bash
# Install Ollama first: https://ollama.ai
# Start Ollama: ollama serve
# Pull model: ollama pull mistral

# Navigate to backend directory
cd backend

# Install dependencies
npm install

# Create .env file from example
cp .env.example .env

# Update .env for local development:
DATABASE_HOST=localhost
OLLAMA_HOST=http://localhost:11434  # Local Ollama
OLLAMA_MODEL=mistral
USE_LLM=true

# Start the server
npm run dev
```

Server will run on `http://localhost:3000`

### Docker Compose Services

When using `docker-compose`, each service has automatic configuration:

```
Backend (Docker):
  - DATABASE_HOST=postgres (container name)
  - OLLAMA_HOST=http://ollama:11434 (container name)

Backend (Local):
  - DATABASE_HOST=localhost
  - OLLAMA_HOST=http://localhost:11434 (must be running)
```

### Frontend Setup

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start the development server
npm start
```

UI will open on `http://localhost:3000`

### Database Setup (Local)

```bash
# Install PostgreSQL if not already installed
# macOS: brew install postgresql
# Linux: sudo apt-get install postgresql-15
# Windows: Download from https://www.postgresql.org/download/windows/

# Start PostgreSQL
brew services start postgresql  # macOS

# Connect and initialize
psql -U postgres -f database/init.sql
```

## 📊 Database Schema

### Logs Table
```sql
CREATE TABLE logs (
  id SERIAL PRIMARY KEY,
  timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  level VARCHAR(20) NOT NULL,           -- ERROR, WARNING, INFO, DEBUG
  service VARCHAR(100) NOT NULL,        -- Service name
  message TEXT NOT NULL,                -- Log message
  metadata JSONB DEFAULT '{}'::jsonb,   -- Additional data
  trace_id VARCHAR(100)                 -- Distributed tracing ID
);
```

### Indexes
- `idx_logs_timestamp` - For timestamp queries
- `idx_logs_level` - For log level filtering
- `idx_logs_service` - For service filtering
- `idx_logs_trace_id` - For trace tracking

## 🔌 API Endpoints

### Health Check
```bash
GET /health
# Response: { "status": "ok", "message": "MCP Server is running" }
```

### Get All Logs
```bash
GET /api/logs?limit=50&offset=0&level=ERROR&search=payment
```

### Get Statistics
```bash
GET /api/logs/stats
# Response: [
#   { "level": "ERROR", "count": 5, "percentage": 33.33 },
#   ...
# ]
```

### Natural Language Query
```bash
POST /api/logs/query
Content-Type: application/json

{
  "query": "Show me recent errors",
  "sessionId": "optional-session-id"
}
```

### Get Logs by Date Range
```bash
GET /api/logs/range?startDate=2024-01-01&endDate=2024-01-31
```

### Database Status
```bash
GET /api/db-status
# Response: { "status": "connected", "serverTime": "2024-01-15T..." }
```

## 🔧 Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/logs_db
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=postgres
DATABASE_PASSWORD=postgres
DATABASE_NAME=logs_db
MCP_SERVER_PORT=3000
NODE_ENV=development

# LLM Configuration (Ollama)
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=mistral
USE_LLM=true  # Set to false to disable LLM and use rule-based only
```

### Frontend
```
REACT_APP_API_URL=http://localhost:3000
```

## 🧠 How LLM Query Processing Works

### Architecture
```
User Query
    ↓
LLM (Mistral via Ollama)
    ↓
Generates SQL Query
    ↓
Validates & Executes
    ↓
Returns Results
    ↓
Fallback to Rule-Based if LLM unavailable
```

### Example Flow
```
User: "Show me all errors from payment-service from today"
        ↓
LLM generates:
SELECT * FROM logs 
WHERE level = 'ERROR' 
AND service = 'payment-service' 
AND timestamp > CURRENT_DATE
ORDER BY timestamp DESC LIMIT 50
        ↓
Executes query and returns logs
```

### Query Response Includes
```json
{
  "sessionId": "unique-id",
  "query": "original user query",
  "result": {
    "success": true,
    "data": [...logs...],
    "count": 15,
    "sql": "generated SQL query",
    "using_llm": true
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

## 📦 Docker Commands

### Start all services
```bash
docker-compose -f docker/docker-compose.yml up -d
```

### View logs
```bash
docker-compose -f docker/docker-compose.yml logs -f
```

### Stop all services
```bash
docker-compose -f docker/docker-compose.yml down
```

### Remove volumes (reset database)
```bash
docker-compose -f docker/docker-compose.yml down -v
```

### View specific service logs
```bash
docker-compose -f docker/docker-compose.yml logs -f server
docker-compose -f docker/docker-compose.yml logs -f ui
docker-compose -f docker/docker-compose.yml logs -f postgres
```

## 🚀 Production Deployment

### Using Docker

The setup is already production-ready. For deployment:

1. **Build images for your registry**
```bash
docker build -f docker/Dockerfile.server -t your-registry/log-chat-server:1.0.0 .
docker build -f docker/Dockerfile.ui -t your-registry/log-chat-ui:1.0.0 .
```

2. **Push to registry**
```bash
docker push your-registry/log-chat-server:1.0.0
docker push your-registry/log-chat-ui:1.0.0
```

3. **Update docker-compose.yml** with your registry images

4. **Deploy using docker-compose or Kubernetes**

### Environment Configuration
- Update `.env` variables for production
- Use strong PostgreSQL passwords
- Enable HTTPS/SSL
- Configure backup strategies for PostgreSQL

## 🧪 Sample Queries

The database comes pre-populated with 15 sample log entries. Try these queries:

### With LLM-Powered Understanding
- ✨ "Show me errors from payment service"
- ✨ "What are the recent debug logs?"
- ✨ "How many warnings in the last hour?"
- ✨ "List errors from database service with trace ID"
- ✨ "Show me all critical issues"

### Fallback Rule-Based (when LLM unavailable)

| Query | Expected Result |
|-------|-----------------|
| "Show me errors" | All ERROR level logs |
| "How many logs?" | Total count of logs |
| "Payment service" | Logs from payment-service |
| "Database warnings" | WARNING logs from database service |
| "Recent logs" | Last 20 logs by timestamp |
| "Info messages" | INFO level logs |

**Note**: The LLM-powered queries are much more flexible and can handle complex, natural language requests!

## 🔍 Monitoring

### Check service health
```bash
curl http://localhost:3000/health
```

### Check database connection
```bash
curl http://localhost:3000/api/db-status
```

### View container status
```bash
docker ps
```

## 📝 Logs Location

All Docker containers output logs to stdout:
```bash
docker logs logs_postgres    # Database logs
docker logs log_chat_server  # API server logs
docker logs log_chat_ui      # Frontend logs
```

## 🐛 Troubleshooting

### LLM Not Working? Check Ollama Container

**Issue**: "Ollama not available" message in logs
```bash
# Check if Ollama container is running
docker ps | grep ollama

# View Ollama logs
docker logs log_chat_ollama

# If not running, restart containers
docker-compose -f docker/docker-compose.yml restart ollama
```

**Issue**: Mistral model not downloaded
```bash
# Check if model exists
docker exec log_chat_ollama ollama list

# Manually pull model if needed
docker exec log_chat_ollama ollama pull mistral
```

**Issue**: Slow query generation (first query)
```bash
# The model takes time to load on first query (~5-10 seconds)
# Subsequent queries are much faster (~1-2 seconds)
# View logs to see progress:
docker logs log_chat_ollama
```

**Issue**: Out of memory during Mistral pull
```bash
# Mistral 7B requires ~4GB RAM
# If not enough, use a smaller model:

# Use Neural Chat (2GB)
docker exec log_chat_ollama ollama pull neural-chat

# Update docker-compose.yml or .env:
OLLAMA_MODEL=neural-chat
```

**Issue**: GPU not detected
```bash
# Ollama defaults to CPU if GPU drivers not found
# To enable NVIDIA GPU, uncomment in docker-compose.yml:
# deploy:
#   resources:
#     reservations:
#       devices:
#         - driver: nvidia
#           count: 1
#           capabilities: [gpu]
```

### Container Issues

**Issue**: Containers won't start
```bash
# Check if ports are already in use
lsof -i :3000  # Check port 3000
lsof -i :80    # Check port 80
lsof -i :5432  # Check port 5432
lsof -i :11434 # Check port 11434 (Ollama)
```

**Issue**: Database connection refused
```bash
# Ensure PostgreSQL container is healthy
docker-compose -f docker/docker-compose.yml logs postgres

# Restart postgres
docker-compose -f docker/docker-compose.yml restart postgres
```

**Issue**: API not responding
```bash
# Check server logs
docker-compose -f docker/docker-compose.yml logs -f server

# Ensure dependencies are ready
docker-compose -f docker/docker-compose.yml ps
```

**Issue**: UI shows "Disconnected"
```bash
# Ensure API server is running
curl http://localhost:3000/health

# View all logs
docker-compose -f docker/docker-compose.yml logs
```

### Reset Everything

```bash
# Stop all containers
./docker/stop.sh

# Remove volumes (clears database and model cache)
docker-compose -f docker/docker-compose.yml down -v

# Rebuild and restart
./docker/start.sh
```

## 📚 Further Development

### Enhancements to consider:
- [x] AI-powered natural language queries with LLM ✨
- [ ] Fine-tune Mistral model on your log patterns
- [ ] Add authentication and authorization
- [ ] Implement real-time WebSocket updates
- [ ] Create custom alerting rules
- [ ] Build log export functionality
- [ ] Implement rate limiting
- [ ] Add user session management
- [ ] Create audit logging
- [ ] Build API documentation with Swagger
- [ ] Add comprehensive unit tests

### LLM Enhancement Ideas:
- Use more powerful models (Llama 2 70B, Code Llama)
- Implement few-shot learning with example queries
- Build a query suggestion system
- Create custom fine-tuned models for your logs
- Add semantic search capabilities
- Implement multi-turn conversations

### Integration ideas:
- Connect to real log sources (syslog, CloudWatch, Elasticsearch)
- Add Prometheus metrics
- Integrate with Slack notifications
- Connect to incident management systems
- Build Grafana dashboards
- Add Elastic Stack integration

## 📄 License

MIT License - Feel free to use this project for your needs.

## 🤝 Support

For issues or questions:
1. Check the Troubleshooting section
2. Review the Docker logs
3. Check API endpoints for status
4. Ensure all prerequisites are installed

## 🎯 Use Cases

This POC demonstrates:
- **DevOps Teams**: Quick log analysis and troubleshooting
- **Developers**: Understanding application behavior
- **SREs**: Monitoring and alerting capabilities
- **Organizations**: Cost-effective log management
- **Learning**: Understanding containerized applications

---

**Happy Log Chatting! 📊💬**

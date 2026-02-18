#!/bin/bash
set -e

echo "🐳 Building and starting all services with Docker..."
echo ""
echo "This includes:"
echo "  📊 PostgreSQL - Database"
echo "  🤖 Ollama - LLM for AI queries (pulls Mistral model ~4GB)"
echo "  🔌 Backend API Server"
echo "  💻 Frontend UI"
echo ""

echo "Building Docker images..."
docker-compose -f docker/docker-compose.yml build --no-cache

echo ""
echo "🚀 Starting containers..."
docker-compose -f docker/docker-compose.yml up -d

echo "⏳ Waiting for services to be ready..."
sleep 3

# Wait for Ollama to be ready
echo "⏳ Waiting for Ollama to initialize (downloading Mistral model on first run)..."
until docker exec log_chat_ollama curl -s http://localhost:11434/api/tags > /dev/null 2>&1; do
  echo "   ⏳ Still waiting for Ollama..."
  sleep 5
done

echo "✅ Ollama is ready!"

# Pull Mistral model if not present
echo "📥 Ensuring Mistral model is available..."
if ! docker exec log_chat_ollama curl -s http://localhost:11434/api/tags | grep -q mistral; then
  echo "   Pulling Mistral model (this may take 5-10 minutes on first run)..."
  docker exec log_chat_ollama ollama pull mistral
  echo "   ✅ Mistral model installed"
else
  echo "   ✅ Mistral model already available"
fi

echo ""
echo "✅ All services started!"
echo ""
echo "📊 Dashboard: http://localhost"
echo "🔌 API Server: http://localhost:3000"
echo "🐘 PostgreSQL: localhost:5432"
echo "🤖 Ollama: http://localhost:11434"
echo ""
echo "To view logs:"
echo "  docker-compose -f docker/docker-compose.yml logs -f"
echo ""
echo "To stop services:"
echo "  ./docker/stop.sh"
echo ""
echo "🎉 Ready to use! Try asking questions about logs in the chat!"


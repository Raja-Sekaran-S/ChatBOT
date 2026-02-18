#!/bin/bash

# This script runs inside the Ollama container to pull the Mistral model
# It checks if the model exists, and if not, pulls it

echo "🤖 Ollama is starting..."

# Wait for Ollama to be ready
until curl -s http://localhost:11434/api/tags > /dev/null 2>&1; do
  echo "⏳ Waiting for Ollama to start..."
  sleep 2
done

echo "✅ Ollama is ready!"

# Check if Mistral model exists
if curl -s http://localhost:11434/api/tags | grep -q mistral; then
  echo "✅ Mistral model already available"
else
  echo "📥 Pulling Mistral model (this may take a few minutes on first run)..."
  ollama pull mistral
  echo "✅ Mistral model installed"
fi

echo "🎉 Ollama initialization complete!"

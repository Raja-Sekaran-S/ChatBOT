#!/bin/bash

echo "🛑 Stopping containers..."
docker-compose -f docker/docker-compose.yml down

echo "✅ All containers stopped!"

# Agentic Mesh 🕸️
**A Production-Grade Autonomous Multi-Agent AI Platform**

Agentic Mesh is an intelligent orchestration platform that receives complex user requests, decomposes them into subtasks, routes them to specialized AI agents, coordinates parallel execution, evaluates results, and returns a reliable consolidated response.

## 🏗️ Architecture
- **Orchestration**: LangGraph (StateGraph, Send API for parallel fan-out, conditional routing).
- **Agents**: Supervisor, Planner, Research, Analyst, Coding, Critic, Safety, Synthesis.
- **Memory**: Short-term (LangGraph state), Episodic (PostgreSQL), Semantic (Qdrant Vector DB).
- **Tools**: Permissioned registry (Calculator, Search, Code Analyzer).
- **Real-time**: Server-Sent Events (SSE) via Redis Pub/Sub.
- **Frontend**: React + Vite + Tailwind CSS + Framer Motion + React Flow.
- **Backend**: FastAPI + SQLAlchemy + JWT Auth.

## 🚀 Quick Start (Local)
1. Ensure Docker and Docker Compose are installed.
2. Clone the repository.
3. Run the following command to build and start the entire stack:
   ```bash
   docker compose up --build -d# agentic-mesh

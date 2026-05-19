# 🧠 AI Meeting Operations Agent

An AI-powered agentic system that transforms raw meeting transcripts into structured operational insights — including decisions, action items, summaries, and risks — using multi-step reasoning and Retrieval-Augmented Generation (RAG).

---

## 🚀 Overview

The **Meeting Operations Agent** is designed to simulate a real-world operations assistant that can understand meeting discussions and convert unstructured data into actionable business intelligence.

Unlike traditional single-prompt LLM systems, this project uses a **stateful agentic workflow** to iteratively reason over meeting data and incorporate **organizational knowledge** such as company policies, project context, and domain-specific terminology.

---

## ✨ Key Features

- 📄 **Transcript Understanding**
  - Processes raw meeting transcripts and extracts meaningful insights.

- 🧠 **Agentic Workflow (LangGraph.js)**
  - Multi-step reasoning with controlled state transitions.
  - Goes beyond single-pass LLM responses.

- 🔍 **Retrieval-Augmented Generation (RAG)**
  - Injects organizational knowledge:
    - Company policies
    - Project details
    - Internal terminology
  - Enables context-aware outputs.

- 📌 **Structured Output Generation**
  - Key Decisions
  - Action Items (with ownership)
  - Risks & Concerns
  - Meeting Summary

- 🏢 **Organizational Context Awareness**
  - Adapts outputs based on internal company data.

- ⚙️ **SaaS-Ready Architecture**
  - Modular design for scaling across multiple meetings and organizations.

---

## 🏗️ Architecture
            ┌──────────────────────┐
            │  Meeting Transcript  │
            └─────────┬────────────┘
                      │
                      ▼
            ┌──────────────────────┐
            │   Preprocessing      │
            │ (Chunking / Parsing) │
            └─────────┬────────────┘
                      │
                      ▼
            ┌──────────────────────┐
            │   RAG Pipeline       │
            │ (Vector Retrieval +  │
            │  Org Knowledge)      │
            └─────────┬────────────┘
                      │
                      ▼
            ┌──────────────────────┐
            │  Agentic Workflow    │
            │   (LangGraph.js)     │
            │  - Reasoning Steps   │
            │  - Tool Calling      │
            └─────────┬────────────┘
                      │
                      ▼
            ┌──────────────────────┐
            │ Structured Outputs   │
            │ - Decisions          │
            │ - Action Items       │
            │ - Risks              │
            │ - Summary            │
            └──────────────────────┘


---

## 🛠️ Tech Stack

- **Frontend / API Layer**
  - Next.js (App Router)

- **AI & Agent Framework**
  - LangChain.js
  - LangGraph.js

- **Core Concepts**
  - Agentic Workflows
  - Retrieval-Augmented Generation (RAG)
  - Vector Search

- **Data Handling**
  - Structured + Unstructured Data Processing

---

## 🧩 How It Works

1. **Input**
   - Raw meeting transcript is provided.

2. **Context Enrichment**
   - Relevant organizational knowledge is retrieved using vector search.

3. **Agent Execution**
   - LangGraph agent processes data through multiple reasoning steps:
     - Context analysis
     - Decision extraction
     - Action item identification
     - Risk detection

4. **Output Generation**
   - Structured JSON output is generated for downstream usage.

---

## 📦 Example Output

```json
{
  "summary": "Discussion focused on infrastructure planning and budget approval.",
  "decisions": [
    "Use Kubernetes for deployment",
    "Proceed with cost estimation phase"
  ],
  "actionItems": [
    {
      "task": "Prepare cost breakdown",
      "owner": "Finance Team"
    }
  ],
  "risks": [
    "Budget may exceed approved limits"
  ]
}
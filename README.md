# IntelliStock — Intelligent Inventory & Sales Management System

IntelliStock is a production-grade MERN stack application with a Python ML microservice designed to handle real-world retail inventory problems. It implements proactive expiry alerts, FIFO shelf-rotation enforcement, and AI-driven demand forecasting.

## 🚀 Key Features

*   **Role-Based Dashboards:** Distinct interfaces for Store Managers and Cashiers.
*   **FIFO Enforcement:** Real-time checking at POS to ensure older stock is sold first.
*   **Proactive Expiry Alerts:** Severity-based alerts (Critical, Red, Orange, Yellow) with suggested action plans.
*   **Python ML Service:** 
    *   **RapidFuzz Data Cleaning:** Normalizes messy CSV uploads (e.g., "Coke .5L" -> "Coca-Cola 500ml").
    *   **Demand Forecasting:** Predicting sales velocity based on historical data, weekends, salary weeks, and weather patterns.
*   **Automated Procurement:** AI-generated reorder plans with cost estimations and context-aware reasoning.
*   **Weather Integration:** Real-time correlation between weather events (e.g., heatwaves) and product demand.

## 🛠️ Technology Stack

*   **Frontend:** React (Vite), TailwindCSS, Lucide-React, Recharts, Zustand.
*   **Backend:** Node.js, Express, Mongoose, Node-Cron (for automated sweeps).
*   **ML Microservice:** Python 3.10+, FastAPI, XGBoost, RapidFuzz, Pandas, Scikit-learn.
*   **Database:** MongoDB Atlas.

## 📁 Directory Structure

```text
IntelliStock/
├── client/         # React + Vite Frontend
├── server/         # Express Backend API
└── ml-service/     # Python FastAPI ML Service
```

## 🚥 Getting Started

### 1. Prerequisite Setup
*   Ensure **Node.js** and **Python 3.10+** are installed.
*   A MongoDB Atlas cluster or local instance.

### 2. Backend Setup
1. `cd server`
2. `npm install`
3. Configure `.env` with `MONGODB_URI` and `JWT_SECRET`.
4. Run Seeding: `node scripts/seed.js` (Seeds 20 products and 365 days of history).
5. Start: `npm run dev`

### 3. ML Service Setup
1. `cd ml-service`
2. Create virtual env: `python -m venv venv`
3. Activate: `.\venv\Scripts\activate`
4. Install: `pip install -r requirements.txt`
5. Start: `uvicorn main:app --port 8000 --reload`

### 4. Frontend Setup
1. `cd client`
2. `npm install`
3. Start: `npm run dev`

## 👤 Credentials (Post-Seed)
*   **Manager:** `manager@intellistock.in` / `Manager@123`
*   **Cashier:** `cashier@intellistock.in` / `Cashier@123`

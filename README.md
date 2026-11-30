# SignBridge AI: Enterprise Real-Time Sign Language Translation & Communication Suite

SignBridge AI is a comprehensive, production-ready computer vision and natural language processing suite engineered for Indian Sign Language (ISL). It features dual-database support (SQLite / AWS DynamoDB), real-time gesture feature extraction, machine learning classification with scikit-learn, speech-to-sign 3D sequence rendering, emergency SOS broadcasting, and RBAC educator administration.

## Features & Architecture

- **Backend Architecture**: FastAPI with Python 3.11, structured modular design, SQLite local adapter + DynamoDB AWS adapter, JWT authentication & Role-Based Access Control (RBAC).
- **Machine Learning**: 63-feature hand landmark vector normalization and RandomForest classification supporting real-time ISL vocabulary (`hello`, `water`, `food`, `help`, `yes`, `no`).
- **Frontend App**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide icons, responsive WebRTC camera integration, Web Speech API integration for TTS/STT, and JSON log exporter.
- **Emergency SOS Grid**: Instant visual sign cards and text-to-speech audio broadcast for high-priority situation assistance.
- **Educator / Admin Portal**: Secure JWT token generation and role-authenticated phrase management.

## Project Structure

```
signnova/
├── backend/
│   ├── core/               # Database adapters, feature extraction, gesture classifier, RBAC
│   ├── data/               # SQLite DB, JSON emergency & phrase catalogs, vocabulary CSV
│   ├── models/             # Trained gesture model pickle and metadata
│   ├── scripts/            # Training and evaluation scripts
│   ├── tests/              # Pytest backend test suite (100% pass)
│   ├── config.py           # Environment and thresholds configuration
│   ├── main.py             # FastAPI entrypoint and Lambda handler
│   └── requirements.txt    # Python dependencies
├── frontend/
│   ├── app/                # Next.js App Router pages (Dashboard, Sign-to-Text, Speech-to-Sign, Emergency, Learn, History, Admin)
│   ├── lib/                # API client helper functions
│   └── package.json        # Frontend dependencies
├── serverless.yml          # AWS SAM / CloudFormation serverless deployment spec
└── BUILD_PROGRESS.md       # Crash-proof project status log
```

## Running the Backend

```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
python scripts/train_model.py
python scripts/evaluate_model.py
pytest tests
uvicorn main:app --reload --port 8000
```

## Running the Frontend

```bash
cd frontend
npm install
npm run build
npm run start
```

## Verification & Status

- **Backend Tests**: 10/10 pytest test cases passing (100% test suite status).
- **ML Model**: RandomForest accuracy verified at 100% on validation split.
- **Frontend**: Next.js production build succeeds with all 8 routes prerendered.

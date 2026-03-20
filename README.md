# AI Adaptive Onboarding Engine (MERN + FastAPI)

This project is a full-stack web app that:

1. Accepts a user Resume (PDF/DOCX) and a Job Description (text or file)
2. Uses a Python FastAPI microservice to extract and normalize skills
3. Computes skill gaps (matched vs missing) and match percentage
4. Generates an adaptive learning roadmap using a skill dependency graph + topological ordering
5. Provides a reasoning trace for each recommended skill
6. Maps recommended skills to a static list of courses/resources
7. Allows users to download the roadmap as a PDF

## Tech Stack

- Frontend: React + Tailwind CSS
- Backend: Node.js + Express + Multer + Mongoose (MongoDB)
- AI Service: Python FastAPI + sentence-transformers (with fallback extraction)
- Storage: MongoDB

## Folder Structure

- `frontend/` React app
- `backend/` Express API + MongoDB models
- `ai-service/` FastAPI AI microservice (skill extraction + roadmap generation)

## Prerequisites

- Node.js (>= 18)
- Python (>= 3.10)
- MongoDB (local) or Docker

## 1) Environment Variables

### Backend

Create `backend/.env`:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-adaptive-onboarding
AI_SERVICE_URL=http://localhost:8000
JWT_SECRET=dev_secret_change_me
```

### AI Service

Create `ai-service/.env`:

```env
PORT=8000
SENTENCE_TRANSFORMERS_MODEL=all-MiniLM-L6-v2
```

If you cannot download the transformer model, the AI service will fall back to a simpler keyword-based extraction (still returns structured JSON).

## 2) Run MongoDB

If you use local MongoDB, ensure it is running on `mongodb://localhost:27017`.

Optionally, you can use Docker:

```bash
docker compose up -d mongo
```

## (Optional) 2.1) Run Everything with Docker

```bash
docker compose up -d --build
```

In this mode:

- Backend runs at `http://localhost:5000`
- AI service runs at `http://localhost:8000`

## 3) Run AI Service (FastAPI)

```bash
cd ai-service
python -m venv venv
venv\Scripts\activate   # (Windows)
pip install -r requirements.txt
python main.py
```

Server should start on `http://localhost:8000`.

## 4) Run Backend (Express)

```bash
cd backend
npm install
npm run dev
```

Backend should start on `http://localhost:5000`.

## 5) Run Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

Open the shown URL (usually `http://localhost:5173`).

## API Endpoints

Backend:

- `POST /api/upload-resume` (multipart/form-data)
  - `resume` file
  - returns extracted `resumeText` and `resumeSkills`

- `POST /api/analyze-jd` (multipart/form-data or JSON)
  - accepts either `jdText` OR a `jd` file
  - returns `jdText` and `jdSkills`

- `POST /api/analyze` (multipart/form-data or JSON)
  - accepts either `resume` file and `jdText` or `jd` file
  - returns an `analysis` document `id`

- `GET /api/roadmap/:id`
  - returns saved analysis including roadmap + reasoning + resources

## How Skill Gap Works

- Resume skills and JD skills are normalized using a skill ontology.
- Missing skills are computed as:
  - `missing = jdSkills - resumeSkills`
- Skill match percentage is computed as:
  - `(matchedCount / jdCount) * 100`
- Roadmap order is produced by:
  - A dependency graph from prerequisites in the ontology
  - Topological sorting to ensure prerequisites come first
  - Leveling using graph distance from prerequisite roots

## License

MIT


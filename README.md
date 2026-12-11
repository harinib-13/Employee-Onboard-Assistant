# Employee Onboarding Assistant

A full-stack onboarding dashboard built with React, Express, MongoDB, Gemini and Pinecone.

## Features
- Dashboard statistics for employees and onboarding tasks.
- Employee management (add and view employees).
- Checklist CRUD: add, edit, delete, assign, complete and reopen tasks.
- Resource CRUD: add, edit, delete, search, filter and open links.
- AI handbook Q&A using Gemini with Pinecone retrieval.
- JWT authentication and password hashing.
- Jest + Supertest API tests.
- GitHub Actions CI workflow.

## Requirements
- Node.js 20+
- MongoDB local instance or MongoDB Atlas
- Gemini API key
- Pinecone API key

## 1. Configure backend
```bash
cd backend
copy .env.example .env
npm install
```
Edit `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/employee_onboarding
JWT_SECRET=replace_with_a_long_random_secret
CLIENT_URL=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key
PINECONE_API_KEY=your_pinecone_api_key
PINECONE_INDEX=employee-handbook-vectors
```
Never commit `.env` or share your API keys.

## 2. Create Pinecone index
Create a **standard dense vector index** in Pinecone:
- Name: `employee-handbook-vectors` (or the name in your `.env`)
- Dimension: `3072`
- Metric: `cosine`
- Bring your own vectors / no integrated embedding model

The index must be a standard vector index, not a document-schema index, because this project writes vectors using `index.upsert()`.

## 3. Add handbook documents
Put `.txt` handbook files in `backend/handbook/`. A sample handbook is included.

Index the documents:
```bash
npm run ingest
```
Ingestion uses Gemini `gemini-embedding-001` and writes vectors to Pinecone.

## 4. Start backend
```bash
npm run dev
```
Backend: http://localhost:5000
Health check: http://localhost:5000/api/health

Optional demo account:
```bash
npm run seed
```
Demo login: `admin@example.com` / `Onboard123!`

## 5. Start frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Frontend: http://localhost:5173

Use the demo login after running the seed command, or register a new account.

## Testing
From `backend/`:
```bash
npm test
```
Tests cover health, validation and protected API access. Database-dependent tests use an isolated test database when `MONGODB_TEST_URI` is configured. Gemini and Pinecone are not called by the test suite.

## Environment variables
| Variable | Purpose |
|---|---|
| `PORT` | Backend port |
| `MONGODB_URI` | MongoDB connection |
| `JWT_SECRET` | JWT signing secret |
| `CLIENT_URL` | Allowed frontend origin |
| `GEMINI_API_KEY` | Gemini embeddings and answer generation |
| `PINECONE_API_KEY` | Pinecone vector database |
| `PINECONE_INDEX` | Standard dense vector index name |
| `MONGODB_TEST_URI` | Optional test database |

## API overview
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/dashboard`
- `GET/POST /api/employees`
- `GET/POST/PATCH/DELETE /api/checklists`
- `GET/POST/PUT/DELETE /api/resources`
- `POST /api/ai/ask`
- `GET /api/health`

All application routes except health and auth require `Authorization: Bearer <token>`.

## Notes
- This is a learning/demo application. Configure production secrets, HTTPS, backups and access policies before real employee data is used.
- The included handbook content is synthetic sample content. Replace it with documents you are authorized to use.

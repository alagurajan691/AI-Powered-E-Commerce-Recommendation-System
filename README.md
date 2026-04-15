# AI-Powered E-Commerce Recommendation System

Full-stack recommendation platform with:

- React + Tailwind storefront UI
- Express + MongoDB backend (JWT auth, products, interactions, recommendation APIs)
- FastAPI ML microservice (Collaborative SVD + Content Similarity + Hybrid ranking)
- Real-time recommendation updates via Socket.IO

## 1) Project Structure

```text
AIML PROJECT/
  frontend/
    src/
      api/
      components/
      context/
      pages/
    .env.example
    package.json
    tailwind.config.js

  backend/
    src/
      config/
      controllers/
      middlewares/
      models/
      routes/
      services/
      sockets/
      utils/
    data/sampleProducts.json
    scripts/seed.js
    .env.example
    package.json

  ml-service/
    app/
      services/recommender.py
      main.py
      schemas.py
      config.py
    data/
      products.csv
      users.csv
      interactions.csv
    scripts/train.py
    .env.example
    requirements.txt
    Dockerfile

  docs/API.md
```

## 2) Backend (Step 1)

### Implemented

- JWT auth (`register`, `login`, `me`)
- Product APIs (`list`, `featured`, `detail`, admin CRUD)
- Interaction tracking (`view`, `click`, `add_to_cart`, `purchase`)
- Recommendation APIs:
  - `GET /api/recommendations/:userId`
  - `GET /api/recommendations/similar/:productId`
  - `GET /api/recommendations/trending`
- Error handling, logging, rate-limiting, MVC structure
- Realtime push via Socket.IO:
  - user room subscription
  - `recommendations:updated` event after interaction updates
- Cache frequent recommendation reads (NodeCache)

### Seeded credentials

- Admin: `admin@shopai.dev / Admin@123`
- User: `aarav@example.com / Pass@123`

## 3) ML Service (Step 2)

### Algorithms

- Collaborative Filtering:
  - SVD matrix factorization (`scikit-surprise`)
- Content-Based Filtering:
  - TF-IDF on `category + tags + description`
  - cosine similarity
- Hybrid:
  - weighted blend of collaborative and content scores

### Extra intelligence

- Cold start: fallback to trending/popular products
- Explanation generation:
  - `"Recommended because you viewed X"`
- Dynamic feedback ingestion:
  - `POST /feedback` appends interaction
  - retrains after configurable event threshold

## 4) Frontend (Step 3)

### Pages

- Home (featured + personalized + trending)
- Product Listing (search/filter/sort)
- Product Detail (similar products + explanation)
- Cart (purchase tracking)
- Login / Register

### UX features

- Modern card/grid layout with responsive design
- Dark mode toggle
- Loading skeletons
- Smooth animations (`framer-motion`)
- Reusable component architecture
- Real-time recommendation update banner on homepage

## 5) Integration (Step 4)

- Backend calls ML service for:
  - user recommendations
  - similar products
  - feedback ingestion
- Backend hydrates ML IDs into full Mongo product documents
- Frontend tracks behavior through interaction API
- Socket events push fresh recommendations to active user sessions

## Local Run Instructions

## Prerequisites

- Node.js 18+
- MongoDB running locally
- Python 3.11+

## A. Backend

```bash
cd backend
cp .env.example .env
npm install
npm run seed
npm run dev
```

Runs at: `http://localhost:5000`

## B. ML Service

```bash
cd ml-service
cp .env.example .env
python -m venv .venv
# Windows
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8001
```

Runs at: `http://localhost:8001`

## C. Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Runs at: `http://localhost:5173`

## Deployment Suggestions

- Frontend: Vercel or Netlify
- Backend: Render or Railway
- ML Service: Docker container (Render/Railway/Fly.io)
- Database: MongoDB Atlas

## Docker (ML Service)

```bash
cd ml-service
docker build -t shopai-ml .
docker run -p 8001:8001 shopai-ml
```

## API Reference

See [docs/API.md](./docs/API.md) for request/response examples.

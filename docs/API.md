# API Documentation

Base URL (backend): `http://localhost:5000/api`  
Base URL (ml-service): `http://localhost:8001`

## Auth

- `POST /auth/register`
  - body: `{ "name": "Aarav", "email": "aarav@example.com", "password": "Pass@123" }`
- `POST /auth/login`
  - body: `{ "email": "aarav@example.com", "password": "Pass@123" }`
- `GET /auth/me` (Bearer token)

## Products

- `GET /products?search=&category=&sort=&page=&limit=`
- `GET /products/featured`
- `GET /products/:productId`
- `POST /products` (admin)
- `PUT /products/:productId` (admin)
- `DELETE /products/:productId` (admin)

## Interactions

- `POST /interactions` (Bearer token)
  - body:
  ```json
  {
    "product_id": "64f100000000000000000001",
    "action_type": "view",
    "metadata": { "source": "detail", "device": "mobile" }
  }
  ```

## Recommendations (Backend)

- `GET /recommendations/health`
- `GET /recommendations/trending?limit=10`
- `GET /recommendations/similar/:productId?userId=<id>&limit=8`
- `GET /recommendations/:userId?limit=12` (Bearer token)

## ML Service Endpoints

- `GET /health`
- `GET /recommendations/{user_id}?limit=12`
- `GET /similar/{product_id}?user_id=<id>&limit=8`
- `GET /trending?limit=10`
- `POST /feedback`
- `POST /train`

## Example Recommendation Response

```json
{
  "success": true,
  "user_id": "64f200000000000000000002",
  "strategy": "hybrid",
  "generated_at": "2026-04-13T09:30:11.000Z",
  "recommendations": [
    {
      "product": {
        "_id": "64f10000000000000000000b",
        "title": "Ceramic Non-stick Cookware Set",
        "category": "Home & Kitchen",
        "price": 139
      },
      "source": "hybrid",
      "score": 0.89,
      "reason": "Recommended because you viewed Cold Brew Coffee Beans 1kg"
    }
  ]
}
```

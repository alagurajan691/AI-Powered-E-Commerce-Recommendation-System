from __future__ import annotations

from datetime import datetime, timezone
from pathlib import Path
from threading import RLock
import numpy as np
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

try:
    from surprise import Dataset, Reader, SVD
except Exception:  # pragma: no cover
    Dataset = Reader = SVD = None


ACTION_SCORE = {
    "view": 1.0,
    "click": 2.0,
    "add_to_cart": 3.0,
    "purchase": 5.0,
}


class HybridRecommender:
    def __init__(self, data_dir: Path, retrain_threshold: int = 8):
        self.data_dir = Path(data_dir)
        self.retrain_threshold = retrain_threshold
        self.lock = RLock()

        self.products_df = pd.DataFrame()
        self.interactions_df = pd.DataFrame()
        self.users_df = pd.DataFrame()

        self.vectorizer = TfidfVectorizer(stop_words="english")
        self.content_matrix = None
        self.product_index: dict[str, int] = {}
        self.product_lookup: dict[str, dict] = {}

        self.cf_model = None
        self.pending_events = 0

    def load(self) -> None:
        with self.lock:
            self.data_dir.mkdir(parents=True, exist_ok=True)
            self._ensure_seed_data()
            self.products_df = pd.read_csv(self.data_dir / "products.csv")
            self.interactions_df = pd.read_csv(self.data_dir / "interactions.csv")
            self.users_df = pd.read_csv(self.data_dir / "users.csv")
            self._fit_models()

    def _ensure_seed_data(self) -> None:
        products_path = self.data_dir / "products.csv"
        users_path = self.data_dir / "users.csv"
        interactions_path = self.data_dir / "interactions.csv"

        if products_path.exists() and users_path.exists() and interactions_path.exists():
            return

        sample_products = pd.DataFrame(
            [
                {
                    "product_id": "p001",
                    "title": "Noise-Canceling Wireless Headphones Pro",
                    "category": "Electronics",
                    "description": "Premium ANC headphones",
                    "tags": "audio|wireless|anc",
                },
                {
                    "product_id": "p002",
                    "title": "Smart Fitness Band X2",
                    "category": "Electronics",
                    "description": "Health tracking fitness wearable",
                    "tags": "fitness|wearable|health",
                },
                {
                    "product_id": "p003",
                    "title": "Running Shoes Velocity 3",
                    "category": "Fashion",
                    "description": "Lightweight running shoes",
                    "tags": "running|sports|shoes",
                },
                {
                    "product_id": "p004",
                    "title": "Mechanical Keyboard TKL RGB",
                    "category": "Electronics",
                    "description": "Gaming and productivity keyboard",
                    "tags": "keyboard|pc|gaming",
                },
            ]
        )

        sample_users = pd.DataFrame(
            [
                {"user_id": "u001", "name": "Alice"},
                {"user_id": "u002", "name": "Bob"},
                {"user_id": "u003", "name": "Sam"},
            ]
        )

        sample_interactions = pd.DataFrame(
            [
                {"user_id": "u001", "product_id": "p001", "action_type": "view", "timestamp": "2026-03-27T10:00:00Z"},
                {"user_id": "u001", "product_id": "p003", "action_type": "purchase", "timestamp": "2026-03-28T11:00:00Z"},
                {"user_id": "u002", "product_id": "p001", "action_type": "purchase", "timestamp": "2026-03-29T11:30:00Z"},
                {"user_id": "u002", "product_id": "p004", "action_type": "click", "timestamp": "2026-03-30T12:00:00Z"},
                {"user_id": "u003", "product_id": "p002", "action_type": "add_to_cart", "timestamp": "2026-04-01T08:20:00Z"},
            ]
        )

        sample_products.to_csv(products_path, index=False)
        sample_users.to_csv(users_path, index=False)
        sample_interactions.to_csv(interactions_path, index=False)

    def _fit_models(self) -> None:
        self.products_df["product_id"] = self.products_df["product_id"].astype(str)
        self.products_df["tags"] = self.products_df["tags"].fillna("")
        self.products_df["description"] = self.products_df["description"].fillna("")
        self.products_df["category"] = self.products_df["category"].fillna("Unknown")
        self.products_df = self.products_df.drop_duplicates(subset=["product_id"]).reset_index(drop=True)

        self.interactions_df["user_id"] = self.interactions_df["user_id"].astype(str)
        self.interactions_df["product_id"] = self.interactions_df["product_id"].astype(str)
        self.interactions_df["action_type"] = self.interactions_df["action_type"].astype(str)
        self.interactions_df["timestamp"] = pd.to_datetime(
            self.interactions_df["timestamp"], errors="coerce", utc=True
        ).fillna(pd.Timestamp.now(tz=timezone.utc))

        text_blob = (
            self.products_df["category"]
            + " "
            + self.products_df["tags"].str.replace("|", " ", regex=False)
            + " "
            + self.products_df["description"]
        )

        self.content_matrix = self.vectorizer.fit_transform(text_blob.tolist())
        self.product_index = {pid: idx for idx, pid in enumerate(self.products_df["product_id"].tolist())}
        self.product_lookup = {
            row["product_id"]: {
                "title": row["title"],
                "category": row["category"],
                "tags": row["tags"],
            }
            for _, row in self.products_df.iterrows()
        }

        self.cf_model = None
        if SVD is not None and self.interactions_df["user_id"].nunique() >= 2:
            ratings = self.interactions_df.copy()
            ratings["rating"] = ratings["action_type"].map(ACTION_SCORE).fillna(1.0)
            ratings = ratings.groupby(["user_id", "product_id"], as_index=False)["rating"].mean()
            if len(ratings) >= 5 and ratings["product_id"].nunique() >= 2:
                reader = Reader(rating_scale=(1, 5))
                dataset = Dataset.load_from_df(ratings[["user_id", "product_id", "rating"]], reader)
                trainset = dataset.build_full_trainset()
                model = SVD(n_factors=30, n_epochs=25, random_state=42)
                model.fit(trainset)
                self.cf_model = model

    def _normalize_scores(self, values: dict[str, float]) -> dict[str, float]:
        if not values:
            return {}
        arr = np.array(list(values.values()), dtype=float)
        minimum = float(arr.min())
        maximum = float(arr.max())
        if maximum == minimum:
            return {key: 1.0 for key in values}
        return {key: (value - minimum) / (maximum - minimum) for key, value in values.items()}

    def _user_history(self, user_id: str) -> pd.DataFrame:
        history = self.interactions_df[self.interactions_df["user_id"] == str(user_id)].copy()
        return history.sort_values("timestamp", ascending=False)

    def _collaborative_scores(self, user_id: str, product_ids: list[str]) -> dict[str, float]:
        if self.cf_model is None:
            return {pid: 0.0 for pid in product_ids}

        raw_scores = {pid: float(self.cf_model.predict(uid=str(user_id), iid=str(pid)).est) for pid in product_ids}
        return self._normalize_scores(raw_scores)

    def _content_scores(self, user_id: str, product_ids: list[str]) -> dict[str, float]:
        history = self._user_history(user_id)
        if history.empty:
            return {pid: 0.0 for pid in product_ids}

        history = history[history["product_id"].isin(self.product_index.keys())]
        if history.empty:
            return {pid: 0.0 for pid in product_ids}

        history["weight"] = history["action_type"].map(ACTION_SCORE).fillna(1.0)
        weighted_vectors = []
        weights = []
        for _, row in history.iterrows():
            idx = self.product_index.get(row["product_id"])
            if idx is None:
                continue
            weighted_vectors.append(self.content_matrix[idx])
            weights.append(float(row["weight"]))

        if not weighted_vectors:
            return {pid: 0.0 for pid in product_ids}

        profile = weighted_vectors[0] * weights[0]
        for idx in range(1, len(weighted_vectors)):
            profile = profile + weighted_vectors[idx] * weights[idx]

        candidate_ids = [pid for pid in product_ids if pid in self.product_index]
        if not candidate_ids:
            return {pid: 0.0 for pid in product_ids}

        candidate_indices = [self.product_index[pid] for pid in candidate_ids]
        sims = cosine_similarity(profile, self.content_matrix[candidate_indices]).ravel()

        raw = {pid: float(score) for pid, score in zip(candidate_ids, sims)}
        normalized = self._normalize_scores(raw)
        return {pid: normalized.get(pid, 0.0) for pid in product_ids}

    def _reason_for_recommendation(self, user_id: str, product_id: str, source: str) -> str:
        history = self._user_history(user_id)
        if history.empty:
            return "Trending among shoppers with similar taste"

        if source in {"content", "hybrid"} and product_id in self.product_index:
            target_idx = self.product_index[product_id]
            recent = history[history["product_id"].isin(self.product_index.keys())].head(10)
            best_title = None
            best_sim = -1.0
            for _, row in recent.iterrows():
                hist_pid = row["product_id"]
                hist_idx = self.product_index.get(hist_pid)
                if hist_idx is None:
                    continue
                score = float(cosine_similarity(self.content_matrix[target_idx], self.content_matrix[hist_idx]).ravel()[0])
                if score > best_sim:
                    best_sim = score
                    best_title = self.product_lookup.get(hist_pid, {}).get("title")
            if best_title:
                return "Recommended because you viewed " + best_title

        if source == "collaborative":
            return "Users with similar behavior engaged with this item"

        return "Recommended from your recent activity"

    def _cold_start(self, limit: int) -> list[dict]:
        trending = self.get_trending(limit=limit)
        recommendations = []
        for item in trending:
            recommendations.append(
                {
                    "product_id": item["product_id"],
                    "score": float(item["score"]),
                    "source": "cold_start",
                    "reason": "Trending among all shoppers",
                }
            )
        return recommendations

    def recommend(self, user_id: str, limit: int = 12) -> dict:
        with self.lock:
            user_id = str(user_id)
            seen = set(self._user_history(user_id)["product_id"].tolist())
            candidate_ids = [pid for pid in self.products_df["product_id"].tolist() if pid not in seen]

            if not candidate_ids:
                recommendations = self._cold_start(limit)
                return {
                    "strategy": "cold_start",
                    "generated_at": datetime.now(timezone.utc),
                    "recommendations": recommendations,
                }

            collab = self._collaborative_scores(user_id, candidate_ids)
            content = self._content_scores(user_id, candidate_ids)

            combined = {}
            for pid in candidate_ids:
                if self.cf_model is None:
                    score = content.get(pid, 0.0)
                    source = "content"
                else:
                    score = 0.6 * collab.get(pid, 0.0) + 0.4 * content.get(pid, 0.0)
                    source = "hybrid"
                combined[pid] = (score, source)

            ranked = sorted(combined.items(), key=lambda item: item[1][0], reverse=True)[:limit]
            recommendations = [
                {
                    "product_id": pid,
                    "score": float(round(score_source[0], 6)),
                    "source": score_source[1],
                    "reason": self._reason_for_recommendation(user_id, pid, score_source[1]),
                }
                for pid, score_source in ranked
            ]

            if not recommendations:
                recommendations = self._cold_start(limit)

            strategy = "hybrid" if self.cf_model is not None else "content"
            return {
                "strategy": strategy,
                "generated_at": datetime.now(timezone.utc),
                "recommendations": recommendations,
            }

    def similar(self, product_id: str, user_id: str | None = None, limit: int = 8) -> dict:
        with self.lock:
            pid = str(product_id)
            if pid not in self.product_index:
                return {
                    "strategy": "content_based",
                    "generated_at": datetime.now(timezone.utc),
                    "recommendations": [],
                }

            target_idx = self.product_index[pid]
            sim_scores = cosine_similarity(self.content_matrix[target_idx], self.content_matrix).ravel()

            ranking = []
            for other_pid, idx in self.product_index.items():
                if other_pid == pid:
                    continue
                score = float(sim_scores[idx])
                ranking.append((other_pid, score))

            if user_id:
                content_boost = self._content_scores(str(user_id), [r[0] for r in ranking])
                ranking = [(candidate_id, score * 0.7 + content_boost.get(candidate_id, 0.0) * 0.3) for candidate_id, score in ranking]

            ranking.sort(key=lambda item: item[1], reverse=True)
            recommendations = [
                {
                    "product_id": candidate_id,
                    "score": float(round(score, 6)),
                    "source": "content_based",
                    "reason": "Similar to items in the same category and tag profile",
                }
                for candidate_id, score in ranking[:limit]
            ]

            return {
                "strategy": "content_based",
                "generated_at": datetime.now(timezone.utc),
                "recommendations": recommendations,
            }

    def get_trending(self, limit: int = 10) -> list[dict]:
        with self.lock:
            if self.interactions_df.empty:
                return []

            now = pd.Timestamp.now(tz=timezone.utc)
            score_map: dict[str, float] = {}
            for _, row in self.interactions_df.iterrows():
                pid = str(row["product_id"])
                action_score = ACTION_SCORE.get(str(row["action_type"]), 1.0)
                age_days = max((now - row["timestamp"]).days, 0)
                decay = float(np.exp(-age_days / 14))
                score_map[pid] = score_map.get(pid, 0.0) + action_score * decay

            ranked = sorted(score_map.items(), key=lambda item: item[1], reverse=True)[:limit]
            return [
                {
                    "product_id": pid,
                    "score": float(round(score, 6)),
                }
                for pid, score in ranked
            ]

    def feedback(self, event: dict) -> None:
        with self.lock:
            payload = {
                "user_id": str(event["user_id"]),
                "product_id": str(event["product_id"]),
                "action_type": str(event["action_type"]),
                "timestamp": pd.to_datetime(event.get("timestamp"), utc=True, errors="coerce"),
            }
            if pd.isna(payload["timestamp"]):
                payload["timestamp"] = pd.Timestamp.now(tz=timezone.utc)

            self.interactions_df = pd.concat([self.interactions_df, pd.DataFrame([payload])], ignore_index=True)

            product_payload = event.get("product") or {}
            if product_payload and payload["product_id"] not in set(self.products_df["product_id"].astype(str)):
                new_row = {
                    "product_id": payload["product_id"],
                    "title": product_payload.get("title", "Unknown Product"),
                    "category": product_payload.get("category", "Unknown"),
                    "description": product_payload.get("description", ""),
                    "tags": "|".join(product_payload.get("tags", [])),
                }
                self.products_df = pd.concat([self.products_df, pd.DataFrame([new_row])], ignore_index=True)

            self.pending_events += 1
            if self.pending_events >= self.retrain_threshold:
                self._fit_models()
                self.pending_events = 0

    def model_stats(self) -> dict:
        with self.lock:
            return {
                "status": "ok",
                "strategy": "hybrid" if self.cf_model is not None else "content",
                "users": int(self.interactions_df["user_id"].nunique()) if not self.interactions_df.empty else 0,
                "products": int(len(self.products_df)),
                "interactions": int(len(self.interactions_df)),
            }

    def retrain(self) -> None:
        with self.lock:
            self._fit_models()
            self.pending_events = 0

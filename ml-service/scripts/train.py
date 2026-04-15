from app.config import settings
from app.services.recommender import HybridRecommender

if __name__ == "__main__":
    recommender = HybridRecommender(data_dir=settings.data_dir, retrain_threshold=settings.retrain_threshold)
    recommender.load()
    recommender.retrain()
    print("Training complete")
    print(recommender.model_stats())

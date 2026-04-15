from dataclasses import dataclass
from pathlib import Path
import os
from dotenv import load_dotenv

load_dotenv()


@dataclass(frozen=True)
class Settings:
    data_dir: Path = Path(os.getenv("DATA_DIR", "./data"))
    retrain_threshold: int = int(os.getenv("MODEL_RETRAIN_THRESHOLD", "8"))
    default_top_k: int = int(os.getenv("DEFAULT_TOP_K", "12"))


settings = Settings()

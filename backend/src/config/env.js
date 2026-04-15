import dotenv from "dotenv";

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  port: Number(process.env.PORT ?? 5000),
  mongoUri: process.env.MONGO_URI ?? "mongodb://127.0.0.1:27017/ai_ecommerce",
  jwtSecret: process.env.JWT_SECRET ?? "development_secret",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "7d",
  mlServiceUrl: process.env.ML_SERVICE_URL ?? "http://127.0.0.1:8001",
  clientOrigin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173",
  cacheTtlSeconds: Number(process.env.CACHE_TTL_SECONDS ?? 180)
};

if (!env.jwtSecret || env.jwtSecret === "development_secret") {
  console.warn("[env] JWT_SECRET is using a development fallback. Set a strong secret in production.");
}

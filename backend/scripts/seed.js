import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import { connectDB } from "../src/config/db.js";
import { User } from "../src/models/User.js";
import { Product } from "../src/models/Product.js";
import { Interaction } from "../src/models/Interaction.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const userSeeds = [
  {
    _id: "64f200000000000000000001",
    name: "Admin User",
    email: "admin@shopai.dev",
    password: "Admin@123",
    role: "admin"
  },
  {
    _id: "64f200000000000000000002",
    name: "Aarav Mehta",
    email: "aarav@example.com",
    password: "Pass@123"
  },
  {
    _id: "64f200000000000000000003",
    name: "Sara Khan",
    email: "sara@example.com",
    password: "Pass@123"
  },
  {
    _id: "64f200000000000000000004",
    name: "John Carter",
    email: "john@example.com",
    password: "Pass@123"
  },
  {
    _id: "64f200000000000000000005",
    name: "Nina Roy",
    email: "nina@example.com",
    password: "Pass@123"
  }
];

const randomAction = () => {
  const n = Math.random();
  if (n < 0.5) return "view";
  if (n < 0.75) return "click";
  if (n < 0.92) return "add_to_cart";
  return "purchase";
};

const run = async () => {
  await connectDB();

  await Promise.all([User.deleteMany({}), Product.deleteMany({}), Interaction.deleteMany({})]);

  const createdUsers = [];
  for (const payload of userSeeds) {
    const user = await User.create(payload);
    createdUsers.push(user);
  }

  const productPath = path.join(__dirname, "..", "data", "sampleProducts.json");
  const products = JSON.parse(await fs.readFile(productPath, "utf-8"));
  const createdProducts = await Product.insertMany(products);

  const interactions = [];
  for (const user of createdUsers.filter((u) => u.role !== "admin")) {
    for (let i = 0; i < 18; i += 1) {
      const product = createdProducts[Math.floor(Math.random() * createdProducts.length)];
      interactions.push({
        user_id: user._id,
        product_id: product._id,
        action_type: randomAction(),
        timestamp: new Date(Date.now() - Math.floor(Math.random() * 12 * 24 * 60 * 60 * 1000)),
        metadata: {
          source: Math.random() > 0.3 ? "home" : "detail",
          device: Math.random() > 0.4 ? "desktop" : "mobile"
        }
      });
    }
  }

  await Interaction.insertMany(interactions);

  console.log("Seed complete");
  console.log("Users created: " + createdUsers.length);
  console.log("Products created: " + createdProducts.length);
  console.log("Interactions created: " + interactions.length);
  console.log("Admin login: admin@shopai.dev / Admin@123");
};

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });

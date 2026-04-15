import mongoose from "mongoose";

const interactionSchema = new mongoose.Schema(
  {
    user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    product_id: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true, index: true },
    action_type: {
      type: String,
      enum: ["view", "click", "add_to_cart", "purchase"],
      required: true,
      index: true
    },
    metadata: {
      source: { type: String, default: "web" },
      device: { type: String, default: "unknown" }
    },
    timestamp: { type: Date, default: Date.now, index: true }
  },
  { timestamps: true }
);

interactionSchema.index({ user_id: 1, timestamp: -1 });
interactionSchema.index({ product_id: 1, timestamp: -1 });

export const Interaction = mongoose.model("Interaction", interactionSchema);

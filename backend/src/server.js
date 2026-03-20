const http = require("http");
const mongoose = require("mongoose");
const dotenv = require("dotenv");

dotenv.config();

const app = require("./app");

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("Missing MONGODB_URI in environment variables.");
}

async function start() {
  await mongoose.connect(MONGODB_URI);
  console.log("[backend] Connected to MongoDB");

  const server = http.createServer(app);
  server.listen(PORT, () => {
    console.log(`[backend] Listening on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("[backend] Fatal startup error:", err);
  process.exit(1);
});


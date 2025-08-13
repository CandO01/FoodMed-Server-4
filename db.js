import { MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

const MONGODB_URI = process.env.MONGO_URI_BOT;

if (!MONGODB_URI) {
  console.error("❌ MONGO_URI_BOT is not defined in .env file");
  process.exit(1);
}

const client = new MongoClient(MONGODB_URI);
let questionAndAnswerCollection;

export async function connectDB() {
  try {
    await client.connect();
    console.log("✅ Connected to MongoDB");

    const db = client.db("foodmed_bot"); // database name
    questionAndAnswerCollection = db.collection("bot"); // collection name
    return questionAndAnswerCollection;
  } catch (err) {
    console.error("❌ Failed to connect to MongoDB", err);
    process.exit(1);
  }
}

export { questionAndAnswerCollection };

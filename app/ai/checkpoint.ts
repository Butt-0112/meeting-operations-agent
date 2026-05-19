// app/ai/checkpointer.ts
import { MongoClient } from "mongodb";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";

const client = new MongoClient (process.env.MONGO_URI);
export const checkpointer = new MongoDBSaver({ client });

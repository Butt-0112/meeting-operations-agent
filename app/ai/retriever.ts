
import { list } from "@vercel/blob";
import { loadFromBlob } from "./utils";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

import { MongoClient } from 'mongodb'
import { MongoDBAtlasVectorSearch } from "@langchain/mongodb"
const MONGODB_URI = process.env.MONGO_URI!;
const DB_NAME = process.env.MONGODB_DB_NAME || "vector-db";
const COLLECTION_NAME = process.env.VECTOR_COLLECTION || "embeddings";
const client = new MongoClient(MONGODB_URI);
const collection = client.db(DB_NAME).collection(COLLECTION_NAME);


export const embeddings = new GoogleGenerativeAIEmbeddings({
  model: "gemini-embedding-001", // 3072 dimensions unsupported

});

export const vectorStore = new MongoDBAtlasVectorSearch(embeddings, {
  collection: collection,
  indexName: "vector_index",
  textKey: "text",
  embeddingKey: "embedding",
});

export async function loadDocs() {
  let documents = []

  const { blobs } = await list()
  for (const blob of blobs) {
    console.log(blob)
    const docs = await loadFromBlob(blob);
    documents = documents.concat(docs)
    // then embed and store

  }
  return documents
}

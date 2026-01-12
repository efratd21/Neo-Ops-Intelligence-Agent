import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import path from "path";
import fs from 'fs/promises';
import dotenv from "dotenv";
dotenv.config();

let vectorStore;
let isInitialized = false;

const CACHE_FILE = 'data/embeddings_cache.json';

export const initRAG = async () => {
  if (!process.env.GOOGLE_API_KEY) {
    throw new Error("GOOGLE_API_KEY is missing!");
  }
  console.log("API Key exists:", process.env.GOOGLE_API_KEY.substring(0, 10) + "...");

  if (isInitialized) {
    console.log("RAG already initialized, skipping...");
    return;
  }

  // ✅ נסה לטעון מהקאש קודם
  try {
    const cacheExists = await fs.access(CACHE_FILE).then(() => true).catch(() => false);

    if (cacheExists) {
      console.log("Loading embeddings from cache...");
      const cacheData = await fs.readFile(CACHE_FILE, 'utf-8');
      const { vectors, texts } = JSON.parse(cacheData);

      const embeddings = new GoogleGenerativeAIEmbeddings({
        apiKey: process.env.GOOGLE_API_KEY,
        modelName: "embedding-001",
      });

      vectorStore = await MemoryVectorStore.fromTexts(texts, [], embeddings);
      isInitialized = true;
      console.log("RAG loaded from cache successfully.");
      return;
    }
  } catch (err) {
    console.log("No cache found, creating new embeddings...");
  }

  // ✅ אם אין קאש - צור מחדש
  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GOOGLE_API_KEY,
    modelName: "embedding-001",
  });

  const loader = new TextLoader(path.join(process.cwd(), "data/procedures.txt"));
  const docs = await loader.load();

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 50,
  });
  const splitDocs = await splitter.splitDocuments(docs);

  vectorStore = await MemoryVectorStore.fromDocuments(splitDocs, embeddings);

  // ✅ שמור לקאש
  const texts = splitDocs.map(doc => doc.pageContent);
  await fs.writeFile(CACHE_FILE, JSON.stringify({ texts }, null, 2));

  isInitialized = true;
  console.log(`RAG initialized and cached with ${splitDocs.length} chunks.`);
};

export const searchRAG = async (query) => {
  if (!vectorStore) await initRAG();
  const results = await vectorStore.similaritySearch(query, 2);
  return results.map(doc => doc.pageContent).join("\n---\n");
};
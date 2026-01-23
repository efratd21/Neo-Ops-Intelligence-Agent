import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { TextLoader } from "@langchain/classic/document_loaders/fs/text";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import path from "path";
import fs from 'fs/promises';
import dotenv from "dotenv";

dotenv.config();

let vectorStore;
const CACHE_FILE = 'data/vector_cache.json';

/**
 * שלב 1: הכנה (Ingestion) 
 * קורה פעם אחת בלבד או כשהקובץ משתנה
 */
const prepareKnowledgeBase = async (embeddings) => {
  console.log("🛠️ Starting Ingestion: Preparing digital library...");
  
  // 1. Chunking
  const loader = new TextLoader(path.join(process.cwd(), "data/procedures.txt"));
  const docs = await loader.load();
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 50,
  });
  const splitDocs = await splitter.splitDocuments(docs);

  // 2. Embedding & Indexing
  // כאן כל ה-Chunks מומרים לווקטורים בבת אחת
  const store = await MemoryVectorStore.fromDocuments(splitDocs, embeddings);

  // 3. שמירה לקאש (כולל הווקטורים!) כדי שלא נצטרך את גוגל בהפעלה הבאה
  // הערה: ב-Production אמיתי נשתמש ב-Pinecone/Redis
  const cacheData = {
    // שליפת המידע הפנימי של MemoryVectorStore
    memory: store.memoryVectors 
  };
  await fs.writeFile(CACHE_FILE, JSON.stringify(cacheData));
  
  console.log(`✅ Library ready with ${splitDocs.length} chunks.`);
  return store;
};

/**
 * שלב האתחול - בודק אם יש ספרייה מוכנה או שצריך לייצר אחת
 */
export const initRAG = async () => {
  console.log("🔄 Initializing RAG...");
  if (vectorStore) return;

  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GOOGLE_API_KEY,
    modelName: "text-embedding-004", // הגרסה החדשה והמהירה יותר
  });

  try {
    const cacheExists = await fs.access(CACHE_FILE).then(() => true).catch(() => false);

    if (cacheExists) {
      console.log("⚡ Loading pre-computed vectors from cache...");
      const cacheData = JSON.parse(await fs.readFile(CACHE_FILE, 'utf-8'));
      
      vectorStore = new MemoryVectorStore(embeddings);
      // הזרקת הווקטורים המוכנים ישירות לזיכרון
      vectorStore.memoryVectors = cacheData.memory;
      return;
    }
  } catch (err) {
    console.log("No valid cache found.");
  }

  vectorStore = await prepareKnowledgeBase(embeddings);
};

/**
 * שלב 2: שאילתה (Query)
 * קורה בזמן אמת כשהמשתמש שואל שאלה
 */
export const searchRAG = async (query) => {
  console.log("🔍 searchRAG query:", query);
  
  if (!vectorStore) await initRAG();

  // 1. וקטוריזציה של השאלה + 2. חיפוש דמיון סמנטי
  // המערכת הופכת את השאלה לווקטור ומשווה מול ה-Vectors בזיכרון
  const results = await vectorStore.similaritySearch(query, 3); // Top 3

  // 3. שליפה (Retrieval)
  // מחזירים רק את הטקסטים הרלוונטיים ביותר
  return results.map(doc => doc.pageContent).join("\n---\n");
};
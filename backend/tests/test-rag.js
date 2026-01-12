import { initRAG, searchRAG } from '../src/services/rag.mjs';
import dotenv from "dotenv";

dotenv.config();

const testRAG = async () => {
  console.log("=== RAG Test Started ===\n");

  try {
    // 1. אתחול ה-RAG
    console.log("Step 1: Initializing RAG...");
    await initRAG();
    console.log("✅ RAG initialized successfully\n");

    // 2. בדיקות חיפוש
    const testQueries = [
      "מהו נוהל הטמפרטורה עבור תרופות סוכרת?",
    //   "איך מטפלים בתרופות שדורשות קירור?",
    //   "מה עושים במקרה של שבר באריזה?"
    ];

    for (const query of testQueries) {
      console.log(`\n--- Query: ${query} ---`);
      
      try {
        const result = await searchRAG(query);
        console.log("✅ Result:");
        console.log(result);
        console.log("\n" + "=".repeat(60));
      } catch (error) {
        console.error(`❌ Error for query "${query}":`, error.message);
      }
    }

  } catch (error) {
    console.error("\n❌ RAG Test Failed:");
    console.error("Error:", error.message);
    if (error.stack) {
      console.error("\nStack Trace:", error.stack);
    }
  }

  console.log("\n=== RAG Test Completed ===");
};

// הרצת הבדיקה
testRAG();
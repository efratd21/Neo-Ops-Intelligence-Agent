import { initAgent, askAgent } from '../src/services/agent.mjs';
import { initDB } from '../src/services/db.mjs';
import { initRAG } from '../src/services/rag.mjs';
import dotenv from "dotenv";

dotenv.config();


const runTests = async () => {
    console.log("--- Initializing Systems ---");
    await initDB();
    await initRAG();
    await initAgent();
    console.log("--- Systems Ready ---\n");

    const testCases = [
        {
            name: "בדיקת SQL טהורה",
            question: "מה הסטטוס של הזמנה מספר 101 ואיפה היא נמצאת?"
        },
        {
            name: "בדיקת RAG טהורה",
            question: "מהו נוהל הטמפרטורה עבור תרופות סוכרת (Diabetes)?"
        },
        {
            name: "בדיקה משולבת (The Killer Feature)",
            question: "האם הזמנה 101 (אינסולין) נמצאת בסטטוס ומיקום תקין לפי הנהלים?"
        }
    ];

    for (const test of testCases) {
        console.log(`\n[Test: ${test.name}]`);
        console.log(`Question: ${test.question}`);
        const response = await askAgent(test.question);
        console.log(`Agent Response: ${response}`);
        console.log("-----------------------");
    }
};

runTests();
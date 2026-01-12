import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import { MemorySaver } from "@langchain/langgraph"; // לניהול זיכרון
import { sqlTool } from "../tools/sqlTool.mjs";
import { ragTool } from "../tools/ragTool.mjs";
import dotenv from "dotenv";

dotenv.config();

let agentApp;

export const initAgent = async () => {

  if (!process.env.GOOGLE_API_KEY) {
    throw new Error("GOOGLE_API_KEY is missing!");
  }

  console.log("API Key exists:", process.env.GOOGLE_API_KEY.substring(0, 10) + "...");

  const model = new ChatGoogleGenerativeAI({
    apiKey: process.env.GOOGLE_API_KEY,
    model: "gemini-flash-latest",
    temperature: 0,
  });

  const tools = [sqlTool, ragTool];
  const memory = new MemorySaver();

  agentApp = createReactAgent({
    llm: model,
    tools,
    checkpointSaver: memory,
    messageModifier: "You are a Neopharm logistics assistant. Use SQL for data and RAG for procedures."
  });

  console.log("Modern LangGraph Agent Ready.");
};


export const askAgent = async (input, threadId = "default-user") => {
  console.log("askAgent");


  if (!agentApp) await initAgent();

  try {

    // ב-LangGraph אנחנו משתמשים ב-invoke עם config לניהול ה-Thread

    const response = await agentApp.invoke(

      { messages: [{ role: "user", content: input }] },

      {
        configurable: { thread_id: threadId },
        recursionLimit: 10
      }
    );
    // התשובה האחרונה בגרף היא התוצאה
    const lastMessage = response.messages[response.messages.length - 1];
    console.log("LangGraph Agent Response:", lastMessage.content);

    return lastMessage.content;

  } catch (error) {

    console.error("LangGraph Error:", error);

    return "שגיאה בעיבוד הבקשה באמצעות LangGraph.";

  }
}

// export const initAgent = async () => {
//   const model = new ChatGoogleGenerativeAI({
//     apiKey: process.env.GOOGLE_API_KEY,
//     model: "gemini-flash-latest",
//     temperature: 0,
//   });

//   const tools = [sqlTool, ragTool];
//   const memory = new MemorySaver();

//   agentApp = createReactAgent({
//     llm: model,
//     tools,
//     checkpointSaver: memory,
//     // הוספת העצירה לפני ביצוע הכלים
//     // interruptBefore: ["tools"], 
//     messageModifier: "You are a professional logistics assistant for Neopharm."
//   });
// };

// export const askAgent = async (input, threadId = "default-user") => {
//   if (!agentApp) await initAgent();

//   const config = { configurable: { thread_id: threadId } };
  
//   // שליחת ההודעה למשתמש
//   const result = await agentApp.invoke(
//     { messages: [{ role: "user", content: input }] },
//     config
//   );

//   // בדיקה האם הגרף נעצר כי הוא צריך אישור לכלי
//   const state = await agentApp.getState(config);
  
//   if (state.next && state.next.length > 0) {
//     // מצאנו עצירה! נשלח ל-Frontend את פרטי השאילתה לאישור
//     const lastMessage = result.messages[result.messages.length - 1];
//     return {
//       status: "PENDING_APPROVAL",
//       toolCall: lastMessage.tool_calls[0], // הפרמטרים של ה-SQL
//       threadId: threadId
//     };
//   }

//   return { status: "COMPLETE", reply: result.messages[result.messages.length - 1].content };
// };

// // פונקציה חדשה לאישור והמשך הריצה
// export const approveAction = async (threadId) => {
//   const config = { configurable: { thread_id: threadId } };
  
//   // "Resume" - אנחנו ממשיכים את הגרף מאיפה שהוא עצר (עם ערך null כדי להמשיך כרגיל)
//   const result = await agentApp.updateState(config, null); 
//   const finalResult = await agentApp.invoke(null, config);
//   return finalResult.messages[finalResult.messages.length - 1].content;
// };
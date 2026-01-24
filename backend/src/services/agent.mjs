// import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
// import { createReactAgent } from "@langchain/langgraph/prebuilt";
// import { MemorySaver } from "@langchain/langgraph"; // לניהול זיכרון
// import { sqlTool } from "../tools/sqlTool.mjs";
// import { ragTool } from "../tools/ragTool.mjs";
// import dotenv from "dotenv";

// dotenv.config();

// let agentApp;

// export const initAgent = async () => {

//   if (!process.env.GOOGLE_API_KEY) {
//     throw new Error("GOOGLE_API_KEY is missing!");
//   }

//   console.log("API Key exists:", process.env.GOOGLE_API_KEY.substring(0, 10) + "...");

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
//     messageModifier: "You are a Neopharm logistics assistant. Use SQL for data and RAG for procedures."
//   });

//   console.log("Modern LangGraph Agent Ready.");
// };


// export const askAgent = async (input, threadId = "default-user") => {
//   console.log("askAgent");


//   if (!agentApp) await initAgent();

//   try {

//     // ב-LangGraph אנחנו משתמשים ב-invoke עם config לניהול ה-Thread

//     const response = await agentApp.invoke(

//       { messages: [{ role: "user", content: input }] },

//       {
//         configurable: { thread_id: threadId },
//         recursionLimit: 10
//       }
//     );
//     // התשובה האחרונה בגרף היא התוצאה
//     const lastMessage = response.messages[response.messages.length - 1];
//     console.log("LangGraph Agent Response:", lastMessage.content);

//     return lastMessage.content;

//   } catch (error) {

//     console.error("LangGraph Error:", error);

//     return "שגיאה בעיבוד הבקשה באמצעות LangGraph.";

//   }
// }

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
    messageModifier: "You are a Neopharm logistics assistant. Use SQL for data and RAG for procedures.",
    interruptBefore: ["tools"],
  });

  console.log("Modern LangGraph Agent Ready.");
};


export const askAgent = async (input, threadId = "user_1") => {
  console.log("askAgent");


  if (!agentApp) await initAgent();
  const config = { configurable: { thread_id: threadId } };

  try {

    const config = { configurable: { thread_id: threadId } };

    // הרצת הגרף
    const result = await agentApp.invoke(
      { messages: [{ role: "user", content: input }] },
      config
    );

    console.log("LangGraph Agent Result:", result);


    // בדיקה האם הגרף נמצא במצב "מושעה" (מחכה לאישור)
    const state = await agentApp.getState(config);

    console.log("LangGraph Agent State:", state);

    if (state.next && state.next.length > 0) {
      const lastMsg = state.values.messages[state.values.messages.length - 1];
      const toolCall = lastMsg.tool_calls[0];
      console.log("LangGraph Agent is PENDING_APPROVAL for tool:", toolCall);


      return {
        status: "PENDING_APPROVAL",
        toolName: toolCall.name,
        query: toolCall.args.input || toolCall.args.query, // שליפת השאילתה
        threadId
      };
    }
    console.log("LangGraph Agent Final Response:", result.messages[result.messages.length - 1].content);
    return {
      status: "COMPLETE",
      reply: result.messages[result.messages.length - 1].content
    }
  } catch (error) {
    console.log("LangGraph Resume Error:", error.status); 
    return {
      status: "ERROR",
      reply: error.message
    }
  }
}

// פונקציה להמשך הריצה לאחר אישור המשתמש
export const resumeAgent = async (threadId) => {
  console.log("resumeAgent");
  try {
    const config = { configurable: { thread_id: threadId } };
    // המשך הריצה מאותה נקודה
    const result = await agentApp.invoke(null, config);
    console.log("LangGraph Agent Resumed Result:", result);
    return {
      status: "COMPLETE",
      reply: result.messages[result.messages.length - 1].content
    };
  } catch (error) {
    console.log("LangGraph Resume Error:", error.status); 
    return {
      status: "ERROR",
      reply: error.message
    };
  }
};
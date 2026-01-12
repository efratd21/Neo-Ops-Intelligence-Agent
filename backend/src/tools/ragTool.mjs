import { DynamicTool } from "@langchain/core/tools";
import { searchRAG } from "../services/rag.mjs";

export const ragTool = new DynamicTool({
  name: "search_procedures",
  description: "Searches Neopharm's official procedures and regulations. Use this when the user asks about rules, temperature requirements, or how to handle certain situations.",
  func: async (input) => {
    try {
      const context = await searchRAG(input);
      return context || "No specific procedure found for this topic.";
    } catch (error) {
      return `Error searching procedures: ${error.message}`;
    }
  },
});
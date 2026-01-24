import { db } from "../services/db.mjs";
import { DynamicTool } from "@langchain/core/tools";

export const sqlTool = new DynamicTool({
  name: "query_neopharm_db",
  description: "Queries the Neopharm logistics database. Input should be a valid SQL SELECT statement. Tables: products (id, name, category, temp_range), orders (id, product_id, status, location).",
  func: async (query) => {
    console.log("🚀 Agent is proposing this SQL:", query);
    return new Promise((resolve) => {
      db.all(query, [], (err, rows) => {
        if (err) resolve(`Error: ${err.message}`);
        resolve(JSON.stringify(rows));
      });
    });
  },
});
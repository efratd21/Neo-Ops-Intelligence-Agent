import express from 'express';
import cors from 'cors';
import { initDB } from './src/services/db.mjs';
import { initRAG } from './src/services/rag.mjs';
// import { initAgent, askAgent, approveAction } from './src/services/agent.mjs';
import { initAgent, askAgent } from './src/services/agent.mjs';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// פונקציית אתחול לכל המערכות
const startServer = async () => {
    try {
        await initDB();    // אתחול SQL
        await initRAG();   // אתחול RAG
        await initAgent(); // אתחול הסוכן

        app.post('/api/chat', async (req, res) => {
            const { message, history } = req.body;
            const response = await askAgent(message, history);
            res.json({ reply: response });
        });

        // app.post('/api/approve', async (req, res) => {
        //     const { threadId } = req.body;
        //     const reply = await approveAction(threadId);
        //     res.json({ reply });
        // });

        app.listen(PORT, () => {
            console.log(`Server is running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Failed to start server:", error);
    }
};

startServer();
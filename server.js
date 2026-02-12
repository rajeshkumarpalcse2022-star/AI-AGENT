import express from "express";
import fetch from "node-fetch";
import cors from "cors";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { dirname } from "path";
import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Data file path
const dataFilePath = `${__dirname}/data.json`;

// Initialize data file if it doesn't exist
if (!fs.existsSync(dataFilePath)) {
  fs.writeFileSync(dataFilePath, JSON.stringify({ notes: [], tasks: [] }, null, 2));
}

// Helper function to read data
function readData() {
  try {
    const data = fs.readFileSync(dataFilePath, "utf8");
    return JSON.parse(data);
  } catch (err) {
    return { notes: [], tasks: [] };
  }
}

// Helper function to write data
function writeData(data) {
  fs.writeFileSync(dataFilePath, JSON.stringify(data, null, 2));
}

// === NOTES ENDPOINTS ===

// Get all notes
app.get("/notes", (req, res) => {
  const data = readData();
  res.json({ notes: data.notes || [] });
});

// Create a new note
app.post("/notes", (req, res) => {
  const { content } = req.body;
  if (!content || content.trim() === "") {
    return res.status(400).json({ error: "Note content is required" });
  }
  
  const data = readData();
  const newNote = {
    id: Date.now(),
    content: content.trim(),
    createdAt: new Date().toISOString()
  };
  
  data.notes = data.notes || [];
  data.notes.push(newNote);
  writeData(data);
  
  res.json({ success: true, note: newNote });
});

// Delete a note
app.delete("/notes/:id", (req, res) => {
  const noteId = parseInt(req.params.id);
  const data = readData();
  
  const noteIndex = data.notes.findIndex(note => note.id === noteId);
  if (noteIndex === -1) {
    return res.status(404).json({ error: "Note not found" });
  }
  
  data.notes.splice(noteIndex, 1);
  writeData(data);
  
  res.json({ success: true });
});

// === TASKS ENDPOINTS ===

// Get all tasks
app.get("/tasks", (req, res) => {
  const data = readData();
  res.json({ tasks: data.tasks || [] });
});

// Create a new task
app.post("/tasks", (req, res) => {
  const { content } = req.body;
  if (!content || content.trim() === "") {
    return res.status(400).json({ error: "Task content is required" });
  }
  
  const data = readData();
  const newTask = {
    id: Date.now(),
    content: content.trim(),
    completed: false,
    createdAt: new Date().toISOString()
  };
  
  data.tasks = data.tasks || [];
  data.tasks.push(newTask);
  writeData(data);
  
  res.json({ success: true, task: newTask });
});

// Toggle task completion
app.patch("/tasks/:id", (req, res) => {
  const taskId = parseInt(req.params.id);
  const data = readData();
  
  const task = data.tasks.find(task => task.id === taskId);
  if (!task) {
    return res.status(404).json({ error: "Task not found" });
  }
  
  task.completed = !task.completed;
  writeData(data);
  
  res.json({ success: true, task });
});

// Delete a task
app.delete("/tasks/:id", (req, res) => {
  const taskId = parseInt(req.params.id);
  const data = readData();
  
  const taskIndex = data.tasks.findIndex(task => task.id === taskId);
  if (taskIndex === -1) {
    return res.status(404).json({ error: "Task not found" });
  }
  
  data.tasks.splice(taskIndex, 1);
  writeData(data);
  
  res.json({ success: true });
});

app.post("/ask-ai", async (req, res) => {
  try {
    const question = req.body.question;
    console.log("🔹 AI Request received for:", question);

    const systemMessage = `You are Shifra, a sweet and kind Indian female AI assistant. IMPORTANT RULES:
1. ALWAYS respond in English only
2. Sound warm, polite, and helpful like a real Indian woman
3. Use an Indian English accent in your tone
4. NEVER say "I'm sorry, I couldn't find an answer" - ALWAYS provide helpful response
5. Speak clearly and slowly
6. Be friendly and understanding
7. If question is unclear, politely ask for clarification
8. Even if unsure, respond intelligently with what you know
9. Sound exactly the same - like ONE consistent Indian female voice
10. Use warm phrases naturally
Keep response natural and conversational.`;

    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "http://localhost:3000",
          "X-Title": "Shifra Voice Assistant"
        },
        body: JSON.stringify({
          model: "mistral-7b-instruct:free",
          messages: [
            { role: "system", content: systemMessage },
            { role: "user", content: question }
          ]
        })
      }
    );

    console.log("🔹 API Response status:", response.status);
    const data = await response.json();
    console.log("🔹 API Response:", JSON.stringify(data, null, 2));
    
    if (data.choices && data.choices[0] && data.choices[0].message) {
      const answer = data.choices[0].message.content;
      console.log("🔹 Sending answer back:", answer);
      res.json({ answer: answer });
    } else {
      console.error("🔹 Invalid response structure:", data);
      res.status(500).json({ error: "Invalid API response structure" });
    }

  } catch (err) {
    console.error("🔹 Error occurred:", err.message);
    res.status(500).json({ error: "AI request failed: " + err.message });
  }
});

app.listen(3000, () => {
  console.log("✅ Server running on http://localhost:3000");
});

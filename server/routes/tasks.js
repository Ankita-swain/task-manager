const router = require("express").Router();
const mongoose = require("mongoose");
const Task = require("../models/Task");

const validId = (id) => mongoose.Types.ObjectId.isValid(id);

// CREATE
router.post("/", async (req, res) => {
  try {
    const { title, description, status } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: "Title is required" });
    }
    const task = await Task.create({ title, description, status });
    res.status(201).json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// READ (optional ?status= filter)
router.get("/", async (req, res) => {
  try {
    const filter = req.query.status ? { status: req.query.status } : {};
    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});

// UPDATE
router.put("/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!task) return res.status(404).json({ error: "Task not found" });
    res.json(task);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// DELETE
router.delete("/:id", async (req, res) => {
  try {
    if (!validId(req.params.id)) {
      return res.status(400).json({ error: "Invalid id" });
    }
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ error: "Task not found" });
    res.json({ message: "Task deleted" });
  } catch (err) {
    res.status(500).json({ error: "Server error" });
  }
});
// AI: suggest subtasks for a task title
router.post("/suggest", async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ error: "Title is required" });

  // No API key? Return mock suggestions so the feature still works.
  if (!process.env.AI_API_KEY) {
    return res.json({
      subtasks: [
        `Break down "${title}" into smaller parts`,
        "List what you need before starting",
        "Do the first small piece",
        "Review and test the result",
      ],
    });
  }

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.AI_API_KEY,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5-5",
        max_tokens: 300,
        messages: [
          {
            role: "user",
            content: `Give 3 to 5 short subtasks for this task: "${title}". Reply with only a JSON array of strings.`,
          },
        ],
      }),
    });
    if (!response.ok) throw new Error("AI request failed");
    const data = await response.json();
    const subtasks = JSON.parse(data.content[0].text);
    res.json({ subtasks });
  } catch (err) {
    res.status(502).json({ error: "AI service unavailable, try again" });
  }
});
module.exports = router;
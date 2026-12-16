const express = require("express");
const mongoose = require("mongoose");
const Note = require("../models/Note");
const router = express.Router();

const editableFields = ["title", "subject", "content", "youtubeUrl", "tags", "isFavorite"];
function pickNoteFields(body = {}) {
  const data = {};
  for (const field of editableFields) {
    if (Object.prototype.hasOwnProperty.call(body, field)) data[field] = body[field];
  }
  if (typeof data.title === "string") data.title = data.title.trim() || "Untitled Note";
  if (typeof data.tags === "string") data.tags = data.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  return data;
}
function validId(id) { return mongoose.isValidObjectId(id); }

router.post("/", async (req, res) => {
  try {
    const data = pickNoteFields(req.body);
    const note = await Note.create(data);
    return res.status(201).json({ message: "Note created successfully", note });
  } catch (error) {
    console.error("Create note error:", error.message);
    return res.status(400).json({ message: "Failed to create note", error: error.message });
  }
});

router.get("/", async (_req, res) => {
  try {
    const notes = await Note.find().sort({ updatedAt: -1 }).lean();
    return res.json(notes);
  } catch (error) {
    console.error("Get notes error:", error.message);
    return res.status(500).json({ message: "Failed to fetch notes" });
  }
});

router.get("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid note ID" });
  try {
    const note = await Note.findById(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });
    return res.json(note);
  } catch (error) {
    console.error("Get note error:", error.message);
    return res.status(500).json({ message: "Failed to fetch note" });
  }
});

router.put("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid note ID" });
  try {
    const data = pickNoteFields(req.body);
    const note = await Note.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
    if (!note) return res.status(404).json({ message: "Note not found" });
    return res.json({ message: "Note updated successfully", note });
  } catch (error) {
    console.error("Update note error:", error.message);
    return res.status(400).json({ message: "Failed to update note", error: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  if (!validId(req.params.id)) return res.status(400).json({ message: "Invalid note ID" });
  try {
    const note = await Note.findByIdAndDelete(req.params.id);
    if (!note) return res.status(404).json({ message: "Note not found" });
    return res.json({ message: "Note deleted successfully" });
  } catch (error) {
    console.error("Delete note error:", error.message);
    return res.status(500).json({ message: "Failed to delete note" });
  }
});

module.exports = router;

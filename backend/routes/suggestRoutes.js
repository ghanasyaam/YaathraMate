const express = require("express");
const admin = require("firebase-admin");
const Suggestion = require("../models/Suggestions");

const router = express.Router();
const db = admin.database();
const suggestionsRef = db.ref("suggestions");

// GET all suggestions
router.get("/", async (req, res) => {
  try {
    const snapshot = await suggestionsRef.once("value");
    const data = snapshot.val();
    if (!data) return res.status(200).json([]);

    const suggestions = Object.keys(data).map((key) => ({
      id: key,
      ...data[key],
    }));

    res.status(200).json(suggestions);
  } catch (error) {
    res.status(500).json({ message: "Error fetching suggestions", error: error.message });
  }
});

// GET single suggestion by ID
router.get("/:id", async (req, res) => {
  try {
    const snapshot = await suggestionsRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Suggestion not found" });
    }
    res.status(200).json({ id: req.params.id, ...snapshot.val() });
  } catch (error) {
    res.status(500).json({ message: "Error fetching suggestion", error: error.message });
  }
});

// POST create new suggestion
router.post("/", async (req, res) => {
  try {
    const { suggestion, user } = req.body;
    const newRef = suggestionsRef.push();
    const newSuggestion = new Suggestion(newRef.key, suggestion, user);
    await newRef.set(newSuggestion);

    res.status(201).json(newSuggestion);
  } catch (error) {
    res.status(400).json({ message: "Error creating suggestion", error: error.message });
  }
});

// PUT update suggestion by ID
router.put("/:id", async (req, res) => {
  try {
    const snapshot = await suggestionsRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Suggestion not found" });
    }

    await suggestionsRef.child(req.params.id).update(req.body);
    const updated = { id: req.params.id, ...snapshot.val(), ...req.body };

    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: "Error updating suggestion", error: error.message });
  }
});

// DELETE suggestion by ID
router.delete("/:id", async (req, res) => {
  try {
    const snapshot = await suggestionsRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Suggestion not found" });
    }

    await suggestionsRef.child(req.params.id).remove();
    res.status(200).json({ message: "Suggestion deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting suggestion", error: error.message });
  }
});

module.exports = router;

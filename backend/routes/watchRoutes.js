const express = require("express");
const admin = require("firebase-admin");
const Watch = require("../models/Watch");

const router = express.Router();
const db = admin.database();
const watchRef = db.ref("communityReports");

// GET all reports
router.get("/", async (req, res) => {
  try {
    const snapshot = await watchRef.once("value");
    const data = snapshot.val();
    if (!data) return res.status(200).json([]);

    const reports = Object.keys(data).map((key) => ({
      id: key,
      ...data[key],
    }));

    res.status(200).json(reports);
  } catch (error) {
    res.status(500).json({ message: "Error fetching reports", error: error.message });
  }
});

// GET single report by ID
router.get("/:id", async (req, res) => {
  try {
    const snapshot = await watchRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Report not found" });
    }
    res.status(200).json({ id: req.params.id, ...snapshot.val() });
  } catch (error) {
    res.status(500).json({ message: "Error fetching report", error: error.message });
  }
});

// POST create new report
router.post("/", async (req, res) => {
  try {
    const { report, location, timestamp } = req.body;
    const newRef = watchRef.push();
    const newReport = new Watch(newRef.key, report, location, timestamp);
    await newRef.set(newReport);

    res.status(201).json(newReport);
  } catch (error) {
    res.status(400).json({ message: "Error creating report", error: error.message });
  }
});

// PUT update report by ID
router.put("/:id", async (req, res) => {
  try {
    const snapshot = await watchRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Report not found" });
    }

    await watchRef.child(req.params.id).update(req.body);
    const updated = { id: req.params.id, ...snapshot.val(), ...req.body };

    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: "Error updating report", error: error.message });
  }
});

// DELETE report by ID
router.delete("/:id", async (req, res) => {
  try {
    const snapshot = await watchRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Report not found" });
    }

    await watchRef.child(req.params.id).remove();
    res.status(200).json({ message: "Report deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting report", error: error.message });
  }
});

module.exports = router;
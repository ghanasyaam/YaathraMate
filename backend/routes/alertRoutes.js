const express = require("express");
const admin = require("firebase-admin");
const Alert = require("../models/Alert");

const router = express.Router();
const db = admin.database();
const alertsRef = db.ref("alerts");

// GET all alerts
router.get("/", async (req, res) => {
  try {
    const snapshot = await alertsRef.once("value");
    const data = snapshot.val();
    if (!data) return res.status(200).json([]);
    
    // Convert Firebase object to array
    const alerts = Object.keys(data).map((key) => ({
      id: key,
      ...data[key],
    }));

    res.status(200).json(alerts);
  } catch (error) {
    res.status(500).json({ message: "Error fetching alerts", error: error.message });
  }
});

// GET single alert by ID
router.get("/:id", async (req, res) => {
  try {
    const snapshot = await alertsRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Alert not found" });
    }
    res.status(200).json({ id: req.params.id, ...snapshot.val() });
  } catch (error) {
    res.status(500).json({ message: "Error fetching alert", error: error.message });
  }
});

// POST create new alert
router.post("/", async (req, res) => {
  try {
    const { title, location, description, timestamp } = req.body;
    const newRef = alertsRef.push();
    const alert = new Alert(newRef.key, title, location, description, timestamp);
    await newRef.set(alert);

    res.status(201).json(alert);
  } catch (error) {
    res.status(400).json({ message: "Error creating alert", error: error.message });
  }
});

// PUT update alert by ID
router.put("/:id", async (req, res) => {
  try {
    const snapshot = await alertsRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Alert not found" });
    }

    await alertsRef.child(req.params.id).update(req.body);
    const updated = { id: req.params.id, ...snapshot.val(), ...req.body };

    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: "Error updating alert", error: error.message });
  }
});

// DELETE alert by ID
router.delete("/:id", async (req, res) => {
  try {
    const snapshot = await alertsRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Alert not found" });
    }

    await alertsRef.child(req.params.id).remove();
    res.status(200).json({ message: "Alert deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting alert", error: error.message });
  }
});

module.exports = router;
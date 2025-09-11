const express = require("express");
const admin = require("firebase-admin");
const Price = require("../models/Price");

const router = express.Router();
const db = admin.database();
const pricesRef = db.ref("prices");

// GET all prices
router.get("/", async (req, res) => {
  try {
    const snapshot = await pricesRef.once("value");
    const data = snapshot.val();
    if (!data) return res.status(200).json([]);

    const prices = Object.keys(data).map((key) => ({
      id: key,
      ...data[key],
    }));

    res.status(200).json(prices);
  } catch (error) {
    res.status(500).json({ message: "Error fetching prices", error: error.message });
  }
});

// GET single price by ID
router.get("/:id", async (req, res) => {
  try {
    const snapshot = await pricesRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Price entry not found" });
    }
    res.status(200).json({ id: req.params.id, ...snapshot.val() });
  } catch (error) {
    res.status(500).json({ message: "Error fetching price entry", error: error.message });
  }
});

// POST create new price entry
router.post("/", async (req, res) => {
  try {
    const { item, fairPrice, reportedPrice } = req.body;
    const newRef = pricesRef.push();
    const priceEntry = new Price(newRef.key, item, fairPrice, reportedPrice);
    await newRef.set(priceEntry);

    res.status(201).json(priceEntry);
  } catch (error) {
    res.status(400).json({ message: "Error creating price entry", error: error.message });
  }
});

// PUT update price entry by ID
router.put("/:id", async (req, res) => {
  try {
    const snapshot = await pricesRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Price entry not found" });
    }

    await pricesRef.child(req.params.id).update(req.body);
    const updated = { id: req.params.id, ...snapshot.val(), ...req.body };

    res.status(200).json(updated);
  } catch (error) {
    res.status(400).json({ message: "Error updating price entry", error: error.message });
  }
});

// DELETE price entry by ID
router.delete("/:id", async (req, res) => {
  try {
    const snapshot = await pricesRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ message: "Price entry not found" });
    }

    await pricesRef.child(req.params.id).remove();
    res.status(200).json({ message: "Price entry deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting price entry", error: error.message });
  }
});

module.exports = router;

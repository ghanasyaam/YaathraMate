const express = require("express");
const admin = require("firebase-admin");
const Traveller = require("./Traveller");

const router = express.Router();
const db = admin.database();
const travellerRef = db.ref("travellers");


// ✅ CREATE (POST) - Add new traveller
router.post("/", async (req, res) => {
  try {
    const { idNumber, nationality, qrCode } = req.body;

    // Create Traveller instance
    const traveller = new Traveller({ idNumber, nationality, qrCode });

    // Push to Firebase
    const ref = await travellerRef.push(traveller);

    res.status(201).json({ id: ref.key, ...traveller });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ READ (GET all travellers)
router.get("/", async (req, res) => {
  try {
    const snapshot = await travellerRef.once("value");
    const data = snapshot.val() || {};

    // Convert Firebase object into array of Traveller instances
    const travellers = Object.keys(data).map(id => ({
      id,
      ...new Traveller(data[id])
    }));

    res.json(travellers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ READ (GET single traveller by ID)
router.get("/:id", async (req, res) => {
  try {
    const snapshot = await travellerRef.child(req.params.id).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ error: "Traveller not found" });
    }

    const traveller = new Traveller(snapshot.val());
    res.json({ id: req.params.id, ...traveller });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ UPDATE (PUT) - Update traveller by ID
router.put("/:id", async (req, res) => {
  try {
    const travellerId = req.params.id;
    const { idNumber, nationality, qrCode } = req.body;

    const snapshot = await travellerRef.child(travellerId).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ error: "Traveller not found" });
    }

    const updatedTraveller = new Traveller({ idNumber, nationality, qrCode });

    await travellerRef.child(travellerId).set(updatedTraveller);

    res.json({ id: travellerId, ...updatedTraveller });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ✅ DELETE - Remove traveller by ID
router.delete("/:id", async (req, res) => {
  try {
    const travellerId = req.params.id;

    const snapshot = await travellerRef.child(travellerId).once("value");
    if (!snapshot.exists()) {
      return res.status(404).json({ error: "Traveller not found" });
    }

    await travellerRef.child(travellerId).remove();
    res.json({ message: `Traveller ${travellerId} deleted successfully` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


module.exports = router;

// SECURITY NOTICE: This insecure API server has been disabled for security
// Recording modes API has been migrated to the secure main server with JWT protection
// See server/routes.ts for the new secure endpoints

/*
DISABLED FOR SECURITY - INSECURE ENDPOINTS MOVED TO MAIN SERVER

const express = require('express');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// Recording Mode API - Direct JSON responses (MOVED TO SECURE SERVER)
app.get('/api/recording-modes', (req, res) => {
  console.log("🔥 API SERVER - GET /api/recording-modes");
  const recordingModes = [
    { id: 1, category: "Card based", type: "RFID Card", subType: [] },
    { id: 2, category: "Card based", type: "Swipe Card", subType: [] },
    { id: 3, category: "GPS based", type: "GPS Tracking", subType: ["Indoor", "Outdoor"] }
  ];
  res.json(recordingModes);
});

app.post('/api/recording-modes', (req, res) => {
  console.log("🔥 API SERVER - POST /api/recording-modes - Data:", req.body);
  const recordingMode = {
    id: Date.now(),
    ...req.body
  };
  console.log("🔥 API SERVER - Created:", recordingMode);
  res.json(recordingMode);
});

app.put('/api/recording-modes/:id', (req, res) => {
  const { id } = req.params;
  const updatedMode = { id: Number(id), ...req.body };
  res.json(updatedMode);
});

app.delete('/api/recording-modes/:id', (req, res) => {
  res.json({ success: true });
});

const port = 5001;
app.listen(port, () => {
  console.log(`🔥 API SERVER running on port ${port}`);
});
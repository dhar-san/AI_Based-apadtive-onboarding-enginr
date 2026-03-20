const express = require("express");
const multer = require("multer");
const {
  uploadResume,
  analyzeJD,
  analyze,
  getRoadmap,
} = require("../controllers/analysisController");

// Keep files in-memory to simplify parsing (no filesystem required).
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const router = express.Router();

router.post("/upload-resume", upload.single("resume"), uploadResume);
router.post("/analyze-jd", upload.single("jd"), analyzeJD);

// Analyze: expects resume file + jd text OR jd file
router.post(
  "/analyze",
  upload.fields([
    { name: "resume", maxCount: 1 },
    { name: "jd", maxCount: 1 },
  ]),
  analyze
);

router.get("/roadmap/:id", getRoadmap);

module.exports = router;


const AnalysisResult = require("../models/AnalysisResult");
const { extractTextFromUploadedFile } = require("../services/docExtract");
const { aiExtractSkills, aiGenerateRoadmap } = require("../services/aiClient");

function getFileFromReqField(req, fieldName) {
  const fileArr = req.files?.[fieldName];
  if (!fileArr || !fileArr[0]) return null;
  return fileArr[0];
}

async function uploadResume(req, res) {
  if (!req.file) {
    return res.status(400).json({ error: "Missing resume file" });
  }

  const resumeText = await extractTextFromUploadedFile(req.file);
  let resumeSkills;
  try {
    resumeSkills = await aiExtractSkills({
      text: resumeText,
      textType: "resume",
    });
  } catch (err) {
    return res.status(502).json({
      error: "AI skill extraction failed",
      details: err?.response?.data?.detail || err?.message,
    });
  }

  return res.json({ resumeText, resumeSkills });
}

async function analyzeJD(req, res) {
  // Accept jdText from JSON body, or jd file from multipart.
  let jdText = typeof req.body?.jdText === "string" ? req.body.jdText : "";
  if (!jdText.trim() && req.file) {
    jdText = await extractTextFromUploadedFile(req.file);
  }
  if (!jdText.trim()) {
    return res.status(400).json({ error: "Missing jdText or jd file" });
  }

  let jdSkills;
  try {
    jdSkills = await aiExtractSkills({ text: jdText, textType: "jd" });
  } catch (err) {
    return res.status(502).json({
      error: "AI skill extraction failed",
      details: err?.response?.data?.detail || err?.message,
    });
  }
  return res.json({ jdText, jdSkills });
}

async function analyze(req, res) {
  const resumeFile = getFileFromReqField(req, "resume");
  const jdFile = getFileFromReqField(req, "jd");

  if (!resumeFile) {
    return res.status(400).json({ error: "Missing resume file" });
  }

  const resumeText = await extractTextFromUploadedFile(resumeFile);
  let jdText = typeof req.body?.jdText === "string" ? req.body.jdText : "";
  if (!jdText.trim() && jdFile) {
    jdText = await extractTextFromUploadedFile(jdFile);
  }
  if (!jdText.trim()) {
    return res.status(400).json({ error: "Missing jdText or jd file" });
  }

  let resumeSkills;
  let jdSkills;
  try {
    resumeSkills = await aiExtractSkills({
      text: resumeText,
      textType: "resume",
    });
    jdSkills = await aiExtractSkills({
      text: jdText,
      textType: "jd",
    });
  } catch (err) {
    return res.status(502).json({
      error: "AI skill extraction failed",
      details: err?.response?.data?.detail || err?.message,
    });
  }

  let aiResult;
  try {
    aiResult = await aiGenerateRoadmap({ resumeSkills, jdSkills });
  } catch (err) {
    return res.status(502).json({
      error: "AI roadmap generation failed",
      details: err?.response?.data?.detail || err?.message,
    });
  }

  const doc = await AnalysisResult.create({
    resumeSkills,
    jdSkills,
    missingSkills: aiResult.missingSkills || [],
    roadmap: aiResult.roadmap || [],
    reasoning: aiResult.reasoning || [],
    matchedSkills: aiResult.matchedSkills || [],
    matchPercentage: aiResult.matchPercentage ?? 0,
    createdAt: new Date(),
  });

  return res.json({ id: doc._id, ...aiResult });
}

async function getRoadmap(req, res) {
  const { id } = req.params;
  const doc = await AnalysisResult.findById(id).lean();
  if (!doc) return res.status(404).json({ error: "Analysis not found" });
  return res.json(doc);
}

module.exports = { uploadResume, analyzeJD, analyze, getRoadmap };


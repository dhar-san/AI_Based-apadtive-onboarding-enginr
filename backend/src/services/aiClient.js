const axios = require("axios");

// Use 127.0.0.1 by default to avoid IPv6 (::1) connection issues on some setups.
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://127.0.0.1:8000";

async function aiExtractSkills({ text, textType }) {
  if (!text?.trim()) return [];
  const resp = await axios.post(`${AI_SERVICE_URL}/extract-skills`, {
    text,
    textType,
  });

  // Expected: { skills: string[] , ... }
  if (Array.isArray(resp.data?.skills)) return resp.data.skills;
  if (Array.isArray(resp.data?.normalizedSkills)) return resp.data.normalizedSkills;
  return [];
}

async function aiGenerateRoadmap({ resumeSkills, jdSkills }) {
  const resp = await axios.post(`${AI_SERVICE_URL}/generate-roadmap`, {
    resumeSkills,
    jdSkills,
  });

  return resp.data;
}

module.exports = { aiExtractSkills, aiGenerateRoadmap };


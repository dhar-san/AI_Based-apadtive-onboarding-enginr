const mongoose = require("mongoose");

const RoadmapItemSchema = new mongoose.Schema(
  {
    level: { type: String, required: true }, // Beginner | Intermediate | Advanced
    skill: { type: String, required: true },
    order: { type: Number, required: true },
    prerequisites: { type: [String], default: [] },
    resources: { type: [String], default: [] },
    why: { type: String, default: "" },
  },
  { _id: false }
);

const ReasoningItemSchema = new mongoose.Schema(
  {
    skill: { type: String, required: true },
    why: { type: String, required: true },
    evidence: { type: Object, default: {} },
  },
  { _id: false }
);

const AnalysisResultSchema = new mongoose.Schema(
  {
    resumeSkills: { type: [String], default: [] },
    jdSkills: { type: [String], default: [] },

    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    matchPercentage: { type: Number, default: 0 },

    roadmap: { type: [RoadmapItemSchema], default: [] },
    reasoning: { type: [ReasoningItemSchema], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("AnalysisResult", AnalysisResultSchema);


import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyze } from "../services/api";

function FieldLabel({ children }) {
  return (
    <label className="block text-sm font-medium text-slate-800 mb-2">
      {children}
    </label>
  );
}

export default function HomePage() {
  const navigate = useNavigate();

  const [resumeFile, setResumeFile] = useState(null);
  const [jdText, setJdText] = useState("");
  const [jdFile, setJdFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError("");

    if (!resumeFile) {
      setError("Please upload your resume (PDF or DOCX).");
      return;
    }
    if (!jdText.trim() && !jdFile) {
      setError("Please provide Job Description text or upload a JD file.");
      return;
    }

    setLoading(true);
    try {
      const data = await analyze({ resumeFile, jdText, jdFile });
      navigate(`/dashboard?id=${encodeURIComponent(data.id)}`);
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || "Failed to analyze.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[calc(100vh-8rem)] w-full max-w-2xl mx-auto gap-6 mt-8">
      {/* Glassmorphism Card */}
      <div className="w-full bg-white/70 backdrop-blur-md rounded-2xl shadow-xl p-8 border border-white/20">
        {/* Title & Description */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-900">
            AI Adaptive Onboarding Engine
          </h1>
          <p className="mt-3 text-slate-600">
            Upload your resume and a job description to get a skill gap analysis
            and a personalized adaptive learning roadmap.
          </p>
        </div>

        <form onSubmit={onSubmit} className="flex flex-col gap-6">
          {/* Resume Upload */}
          <div>
            <FieldLabel>Resume (PDF/DOCX)</FieldLabel>
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
              className="block w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-700 bg-white/80 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
            />
          </div>

          {/* Job Description Text */}
          <div>
            <FieldLabel>Job Description (Text)</FieldLabel>
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={8}
              placeholder="Paste the job description here..."
              className="block w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-700 bg-white/80 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition resize-none"
            />
            <p className="mt-2 text-xs text-slate-500">
              Or upload a JD file below (PDF/DOCX). If both are provided, text
              takes priority.
            </p>
          </div>

          {/* JD File Upload */}
          <div>
            <FieldLabel>Job Description File (optional)</FieldLabel>
            <input
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={(e) => setJdFile(e.target.files?.[0] || null)}
              className="block w-full rounded-lg border border-slate-200 p-3 text-sm text-slate-700 bg-white/80 focus:outline-none focus:ring-2 focus:ring-indigo-400 transition"
            />
          </div>

          {/* Error Message */}
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50/80 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-4 text-white font-semibold shadow-lg hover:scale-[1.02] transition transform disabled:opacity-60 disabled:hover:scale-100 disabled:cursor-not-allowed"
          >
            {loading ? "Analyzing..." : "Generate Roadmap"}
          </button>
        </form>
      </div>
    </div>
  );
}

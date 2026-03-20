import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getRoadmap } from "../services/api";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

function SkillPill({ skill, tone }) {
  if (tone === "good") {
    return (
      <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
        {skill}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-medium text-rose-800">
      {skill}
    </span>
  );
}

export default function DashboardPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const id = useMemo(() => new URLSearchParams(location.search).get("id") || "", [location.search]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let mounted = true;
    async function run() {
      setLoading(true);
      setError("");
      try {
        const resp = await getRoadmap(id);
        if (!mounted) return;
        setData(resp);
      } catch (err) {
        if (!mounted) return;
        setError(err?.response?.data?.error || err?.message || "Failed to load analysis.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    if (id) run();
    else {
      setError("Missing analysis id.");
      setLoading(false);
    }
    return () => {
      mounted = false;
    };
  }, [id]);

  const matchPercentage = data?.matchPercentage ?? 0;
  const matchedCount = data?.matchedSkills?.length ?? 0;
  const missingCount = data?.missingSkills?.length ?? 0;

  const pieData = [
    { name: "Matched", value: matchPercentage },
    { name: "Gap", value: Math.max(0, 100 - matchPercentage) },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-sm font-medium text-slate-700">Skill Match</div>
            <div className="mt-1 text-3xl font-semibold text-slate-900">{matchPercentage}%</div>
            <div className="mt-1 text-sm text-slate-600">
              {matchedCount} matched • {missingCount} missing
            </div>
          </div>
          <div className="w-36 h-36">
            {loading ? null : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" startAngle={90} endAngle={-270} innerRadius={52} outerRadius={70}>
                    <Cell fill="#10b981" />
                    <Cell fill="#f43f5e" />
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>
      ) : null}

      {loading ? (
        <div className="text-sm text-slate-600">Loading analysis...</div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-sm font-semibold text-slate-900">Matched Skills</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(data?.matchedSkills || []).length ? (
                  data.matchedSkills.map((s) => <SkillPill key={s} skill={s} tone="good" />)
                ) : (
                  <div className="text-sm text-slate-500">No matched skills found.</div>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-sm font-semibold text-slate-900">Missing Skills</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(data?.missingSkills || []).length ? (
                  data.missingSkills.map((s) => <SkillPill key={s} skill={s} tone="bad" />)
                ) : (
                  <div className="text-sm text-slate-500">No missing skills. You are a strong match!</div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-sm font-semibold text-slate-900">Resume Skills (Normalized)</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(data?.resumeSkills || []).length ? (
                  data.resumeSkills.map((s) => <SkillPill key={`r-${s}`} skill={s} tone="good" />)
                ) : (
                  <div className="text-sm text-slate-500">No skills detected.</div>
                )}
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-sm font-semibold text-slate-900">Job Skills (Normalized)</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {(data?.jdSkills || []).length ? (
                  data.jdSkills.map((s) => <SkillPill key={`j-${s}`} skill={s} tone="bad" />)
                ) : (
                  <div className="text-sm text-slate-500">No skills detected.</div>
                )}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={() => navigate(`/roadmap/${encodeURIComponent(id)}`)}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-white font-medium hover:bg-indigo-700"
            >
              View Adaptive Roadmap
            </button>
          </div>
        </>
      )}
    </div>
  );
}


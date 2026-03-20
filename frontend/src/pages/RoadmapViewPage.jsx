import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { getRoadmap } from "../services/api";
import { motion, AnimatePresence } from "framer-motion";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

function LevelBadge({ level }) {
  if (level === "Beginner") {
    return (
      <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-800">
        {level}
      </span>
    );
  }

  if (level === "Intermediate") {
    return (
      <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
        {level}
      </span>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-800">
      {level}
    </span>
  );
}

export default function RoadmapViewPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(null);

  const printableRef = useRef(null);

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
        setError(err?.response?.data?.error || err?.message || "Failed to load roadmap.");
      } finally {
        if (mounted) setLoading(false);
      }
    }
    run();
    return () => {
      mounted = false;
    };
  }, [id]);

  async function downloadPDF() {
    if (!printableRef.current) return;
    const el = printableRef.current;

    const canvas = await html2canvas(el, { scale: 2, backgroundColor: "#ffffff" });
    const imgData = canvas.toDataURL("image/png");

    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const maxWidth = pageWidth - margin * 2;
    const maxHeight = pageHeight - margin * 2;

    let imgWidth = maxWidth;
    let imgHeight = (canvas.height * imgWidth) / canvas.width;
    if (imgHeight > maxHeight) {
      imgHeight = maxHeight;
      imgWidth = (canvas.width * imgHeight) / canvas.height;
    }

    pdf.addImage(imgData, "PNG", margin, margin, imgWidth, imgHeight);
    pdf.save("adaptive-roadmap.pdf");
  }

  const roadmap = data?.roadmap || [];
  const missing = data?.missingSkills || [];

  const steps = roadmap.slice().sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="text-sm text-slate-600">Adaptive roadmap</div>
          <div className="text-2xl font-semibold text-slate-900">
            {loading ? "Loading..." : `${missing.length} focus skills`}
          </div>
        </div>
        <button
          onClick={downloadPDF}
          disabled={loading}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-white font-medium hover:bg-indigo-700 disabled:opacity-60"
        >
          Download as PDF
        </button>
      </div>

      {error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</div>
      ) : null}

      {loading ? (
        <div className="text-sm text-slate-600">Loading roadmap...</div>
      ) : (
        <div ref={printableRef} className="space-y-4">
          {steps.length ? (
            steps.map((item) => {
              const isOpen = expanded === item.skill;
              return (
                <div key={item.skill} className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <LevelBadge level={item.level} />
                        <div className="text-base font-semibold text-slate-900">{item.skill}</div>
                      </div>
                      <div className="text-sm text-slate-700">{item.why}</div>
                      {item.prerequisites?.length ? (
                        <div className="text-xs text-slate-600">
                          Prerequisites: {item.prerequisites.join(", ")}
                        </div>
                      ) : (
                        <div className="text-xs text-slate-500">Prerequisites: none</div>
                      )}
                    </div>
                    <button
                      onClick={() => setExpanded(isOpen ? null : item.skill)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                    >
                      {isOpen ? "Hide Resources" : "Show Resources"}
                    </button>
                  </div>

                  <AnimatePresence>
                    {isOpen ? (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className="mt-4"
                      >
                        <div className="text-sm font-semibold text-slate-900">Courses / Resources</div>
                        <div className="mt-2 space-y-2">
                          {(item.resources || []).length ? (
                            item.resources.map((r, idx) => (
                              <a
                                key={`${item.skill}-res-${idx}`}
                                href={r}
                                target="_blank"
                                rel="noreferrer"
                                className="block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 hover:bg-slate-100"
                              >
                                {r}
                              </a>
                            ))
                          ) : (
                            <div className="text-sm text-slate-600">No resources available.</div>
                          )}
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })
          ) : (
            <div className="text-sm text-slate-600">No roadmap available.</div>
          )}
        </div>
      )}
    </div>
  );
}


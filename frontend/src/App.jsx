import React from "react";
import { Routes, Route, Link, useLocation } from "react-router-dom";
import HomePage from "./pages/HomePage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import RoadmapViewPage from "./pages/RoadmapViewPage.jsx";

function Header() {
  const location = useLocation();
  const title =
    location.pathname.startsWith("/roadmap")
      ? "Roadmap"
      : location.pathname === "/dashboard"
        ? "Dashboard"
        : "AI Adaptive Onboarding Engine";

  return (
    <header className="border-b border-white/20 bg-white/70 backdrop-blur-md shadow-sm">
      <div className="mx-auto max-w-5xl px-4 py-4 flex items-center justify-between">
        <div className="font-semibold text-slate-900">{title}</div>
        <nav className="text-sm text-slate-700">
          <Link className="hover:text-slate-900" to="/">
            Home
          </Link>
        </nav>
      </div>
    </header>
  );
}

export default function App() {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/roadmap/:id" element={<RoadmapViewPage />} />
        </Routes>
      </main>
    </div>
  );
}


import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { Dashboard } from "@/pages/Dashboard";

vi.mock("framer-motion", () => ({
  motion: {
    div:    ({ children, ...p }: any) => <div {...p}>{children}</div>,
    button: ({ children, ...p }: any) => <button {...p}>{children}</button>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

vi.mock("@/stores/activityStore", () => ({
  useActivityStore: () => ({
    todaySummary: null, weeklyPoints: [],
    fetchTodaySummary: vi.fn(), fetchWeeklyPoints: vi.fn(),
  }),
}));

vi.mock("@/stores/postureStore", () => ({
  usePostureStore: () => ({ summary: null, fetchSummary: vi.fn() }),
}));

vi.mock("recharts", () => ({
  ResponsiveContainer: ({ children }: any) => <div>{children}</div>,
  BarChart: ({ children }: any) => <div>{children}</div>,
  Bar: () => null, XAxis: () => null, YAxis: () => null,
  CartesianGrid: () => null, Tooltip: () => null, Legend: () => null,
}));

function renderDashboard() {
  return render(<MemoryRouter><Dashboard /></MemoryRouter>);
}

describe("Dashboard", () => {
  beforeEach(() => { localStorage.clear(); });

  it("renders the welcome heading", () => {
    renderDashboard();
    expect(screen.getByText(/your health/i)).toBeInTheDocument();
  });

  it("renders the CTA button", () => {
    renderDashboard();
    expect(screen.getByRole("button", { name: /live monitor/i })).toBeInTheDocument();
  });

  it("shows zero active minutes when no data", () => {
    renderDashboard();
    const matches = screen.getAllByText("0m");
    expect(matches.length).toBeGreaterThan(0);
  });

  it("renders Quick Actions section", () => {
    renderDashboard();
    expect(screen.getByText(/quick actions/i)).toBeInTheDocument();
  });

  it("renders all 4 quick action buttons", () => {
    renderDashboard();
    expect(screen.getByText("Live Monitor")).toBeInTheDocument();
    expect(screen.getByText("Check Symptoms")).toBeInTheDocument();
    expect(screen.getByText("Ask Health AI")).toBeInTheDocument();
    expect(screen.getByText("View Analytics")).toBeInTheDocument();
  });

  it("shows no assessments state when localStorage is empty", () => {
    renderDashboard();
    expect(screen.getByText(/no assessments yet/i)).toBeInTheDocument();
  });
});

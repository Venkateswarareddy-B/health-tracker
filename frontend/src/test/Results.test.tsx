import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { Results } from "@/pages/Results";
import { ToastContext } from "@/components/layout/AppShell";
import type { PredictionResponse } from "@/types";

vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...p }: any) => <div {...p}>{children}</div> },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

const mockResult: PredictionResponse = {
  success: true,
  predictions: [
    { condition:"Influenza", confidence:0.82, description:"A contagious illness.", associated_symptoms:["fever","fatigue","cough"] },
    { condition:"Common Cold", confidence:0.55, description:"A mild viral infection.", associated_symptoms:["runny_nose"] },
  ],
  symptoms_analyzed: ["Fever","Fatigue"],
  unknown_symptoms: [],
  assessment_id: "test-abc-123",
  timestamp: "2026-12-12T10:00:00Z",
  disclaimer: "Educational purposes only. Not a diagnosis.",
};

function renderResults(result = mockResult) {
  return render(
    <ToastContext.Provider value={{ addToast: vi.fn() }}>
      <MemoryRouter initialEntries={[{ pathname:"/results", state:{ result, symptoms:["Fever","Fatigue"] } }]}>
        <Routes>
          <Route path="/results" element={<Results />} />
          <Route path="/" element={<div>Dashboard</div>} />
          <Route path="/checker" element={<div>Checker</div>} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>
  );
}

describe("Results", () => {
  it("renders the results heading", () => {
    renderResults();
    expect(screen.getByText("Your Assessment Results")).toBeInTheDocument();
  });

  it("displays the top condition", () => {
    renderResults();
    expect(screen.getByText("Influenza")).toBeInTheDocument();
  });

  it("displays the confidence score", () => {
    renderResults();
    const matches = screen.getAllByText("82%");
    expect(matches.length).toBeGreaterThan(0);
  });

  it("renders all predictions", () => {
    renderResults();
    expect(screen.getByText("Influenza")).toBeInTheDocument();
    expect(screen.getByText("Common Cold")).toBeInTheDocument();
  });

  it("shows the disclaimer text", () => {
    renderResults();
    expect(screen.getByText(/educational purposes only/i)).toBeInTheDocument();
  });

  it("shows the analyzed symptoms", () => {
    renderResults();
    expect(screen.getByText("Fever")).toBeInTheDocument();
    expect(screen.getByText("Fatigue")).toBeInTheDocument();
  });

  it("shows Save Results button", () => {
    renderResults();
    expect(screen.getByRole("button", { name:/save results/i })).toBeInTheDocument();
  });

  it("shows Analyze Again button", () => {
    renderResults();
    expect(screen.getByRole("button", { name:/analyze again/i })).toBeInTheDocument();
  });

  it("shows empty state when no location state", () => {
    render(
      <ToastContext.Provider value={{ addToast: vi.fn() }}>
        <MemoryRouter initialEntries={["/results"]}>
          <Routes><Route path="/results" element={<Results />} /></Routes>
        </MemoryRouter>
      </ToastContext.Provider>
    );
    expect(screen.getByText(/no results found/i)).toBeInTheDocument();
  });

  it("saves to localStorage when Save clicked", () => {
    renderResults();
    fireEvent.click(screen.getByRole("button", { name:/save results/i }));
    expect(localStorage.getItem("healthtrack_assessments")).not.toBeNull();
  });
});

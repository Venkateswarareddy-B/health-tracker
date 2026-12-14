import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { History } from "@/pages/History";
import { ToastContext } from "@/components/layout/AppShell";
import { saveAssessment } from "@/utils/storage";
import type { Assessment } from "@/types";

vi.mock("framer-motion", () => ({
  motion: { div: ({ children, ...p }: any) => <div {...p}>{children}</div> },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

const mockAssessment: Assessment = {
  id: "hist-001", date: "2026-12-12T09:00:00Z",
  symptoms: ["Fever","Headache"],
  predictions: [{ condition:"Influenza", confidence:0.78, description:"Flu.", associated_symptoms:["fever"] }],
  disclaimer: "Educational only.",
};

function renderHistory() {
  return render(
    <ToastContext.Provider value={{ addToast: vi.fn() }}>
      <MemoryRouter initialEntries={["/history"]}>
        <Routes>
          <Route path="/history" element={<History />} />
          <Route path="/checker" element={<div>Checker</div>} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>
  );
}

describe("History", () => {
  beforeEach(() => { localStorage.clear(); });

  it("shows empty state when no assessments", () => {
    renderHistory();
    expect(screen.getByText(/no assessments saved/i)).toBeInTheDocument();
  });

  it("renders saved assessments", () => {
    saveAssessment(mockAssessment);
    renderHistory();
    expect(screen.getByText("Influenza")).toBeInTheDocument();
  });

  it("shows the confidence score", () => {
    saveAssessment(mockAssessment);
    renderHistory();
    expect(screen.getByText("78%")).toBeInTheDocument();
  });

  it("deletes assessment on trash click", () => {
    saveAssessment(mockAssessment);
    renderHistory();
    fireEvent.click(screen.getByRole("button", { name:/delete assessment/i }));
    expect(screen.queryByText("Influenza")).not.toBeInTheDocument();
  });

  it("renders CTA to checker when empty", () => {
    renderHistory();
    expect(screen.getByRole("button", { name:/check my symptoms/i })).toBeInTheDocument();
  });

  it("renders search bar when items exist", () => {
    saveAssessment(mockAssessment);
    renderHistory();
    expect(screen.getByPlaceholderText(/search by symptom or condition/i)).toBeInTheDocument();
  });

  it("filters assessments by search term", () => {
    saveAssessment(mockAssessment);
    renderHistory();
    const input = screen.getByPlaceholderText(/search by symptom/i);
    fireEvent.change(input, { target: { value: "xyz_no_match" } });
    expect(screen.queryByText("Influenza")).not.toBeInTheDocument();
  });
});

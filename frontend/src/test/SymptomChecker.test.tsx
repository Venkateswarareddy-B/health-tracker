import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { SymptomChecker } from "@/pages/SymptomChecker";
import { ToastContext } from "@/components/layout/AppShell";

vi.mock("framer-motion", () => ({
  motion: {
    div:  ({ children, ...p }: any) => <div {...p}>{children}</div>,
    span: ({ children, ...p }: any) => <span {...p}>{children}</span>,
  },
  AnimatePresence: ({ children }: any) => <>{children}</>,
}));

vi.mock("@/services/api", () => ({
  predict: vi.fn().mockResolvedValue({
    success: true,
    predictions: [{ condition:"Influenza", confidence:0.82, description:"Flu.", associated_symptoms:["fever"] }],
    symptoms_analyzed: ["fever"], unknown_symptoms: [],
    assessment_id: "test-id", timestamp: new Date().toISOString(), disclaimer: "Educational only.",
  }),
}));

function renderChecker() {
  return render(
    <ToastContext.Provider value={{ addToast: vi.fn() }}>
      <MemoryRouter initialEntries={["/checker"]}>
        <Routes>
          <Route path="/checker" element={<SymptomChecker />} />
          <Route path="/results" element={<div>Results</div>} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>
  );
}

describe("SymptomChecker", () => {
  beforeEach(() => { localStorage.clear(); });

  it("renders the page title", () => {
    renderChecker();
    expect(screen.getByText("Symptom Assessment")).toBeInTheDocument();
  });

  it("renders the analyze button", () => {
    renderChecker();
    expect(screen.getByTestId("analyze-btn")).toBeInTheDocument();
  });

  it("shows validation error when no symptom selected", async () => {
    renderChecker();
    fireEvent.click(screen.getByTestId("analyze-btn"));
    await waitFor(() => expect(screen.getByTestId("validation-error")).toBeInTheDocument());
  });

  it("renders symptom chips for quick selection", () => {
    renderChecker();
    expect(screen.getByText("Fever")).toBeInTheDocument();
    expect(screen.getByText("Headache")).toBeInTheDocument();
  });

  it("adds symptom chip when clicked", () => {
    renderChecker();
    fireEvent.click(screen.getByText("Fever"));
    expect(screen.getByTestId("remove-Fever")).toBeInTheDocument();
  });

  it("removes selected symptom when X is clicked", () => {
    renderChecker();
    fireEvent.click(screen.getByText("Fever"));
    fireEvent.click(screen.getByTestId("remove-Fever"));
    expect(screen.queryByTestId("remove-Fever")).not.toBeInTheDocument();
  });

  it("renders the disclaimer", () => {
    renderChecker();
    expect(screen.getByText(/educational purposes only/i)).toBeInTheDocument();
  });

  it("renders severity buttons", () => {
    renderChecker();
    expect(screen.getByText("Mild")).toBeInTheDocument();
    expect(screen.getByText("Moderate")).toBeInTheDocument();
    expect(screen.getByText("Severe")).toBeInTheDocument();
  });

  it("analyze button has disabled styling when no symptoms", () => {
    renderChecker();
    expect(screen.getByTestId("analyze-btn")).toHaveClass("cursor-not-allowed");
  });
});

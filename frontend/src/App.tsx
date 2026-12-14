import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { Dashboard } from "@/pages/Dashboard";
import { SymptomChecker } from "@/pages/SymptomChecker";
import { Results } from "@/pages/Results";
import { History } from "@/pages/History";
import { About } from "@/pages/About";
import { Monitor } from "@/pages/Monitor";
import { Analytics } from "@/pages/Analytics";
import { Assistant } from "@/pages/Assistant";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<Dashboard />} />
          <Route path="checker"   element={<SymptomChecker />} />
          <Route path="results"   element={<Results />} />
          <Route path="monitor"   element={<Monitor />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="assistant" element={<Assistant />} />
          <Route path="history"   element={<History />} />
          <Route path="about"     element={<About />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

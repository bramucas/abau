import { useState } from "react";
import { Constraint, SolveRequest, SolveResponse } from "./api/client";
import InputPage from "./pages/InputPage";
import ResultsPage from "./pages/ResultsPage";

export default function App() {
  const [selected, setSelected] = useState<string[]>([]);
  const [constraints, setConstraints] = useState<Constraint[]>([]);
  const [result, setResult] = useState<{ request: SolveRequest; response: SolveResponse } | null>(null);

  if (result) {
    return <ResultsPage request={result.request} response={result.response} onBack={() => setResult(null)} />;
  }

  return (
    <InputPage
      selected={selected}
      onSelectedChange={setSelected}
      constraints={constraints}
      onConstraintsChange={setConstraints}
      onSolve={(preferences, response) => setResult({ request: { preferences, constraints }, response })}
    />
  );
}

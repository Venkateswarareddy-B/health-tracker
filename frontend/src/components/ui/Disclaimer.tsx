import { AlertTriangle } from "lucide-react";
export function Disclaimer({ text }: { text?: string }) {
  return (
    <div className="flex gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl">
      <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
      <p className="text-xs text-amber-800 leading-relaxed">
        {text ?? "These results are for educational purposes only and are not a medical diagnosis. Always consult a qualified healthcare professional for any health concerns."}
      </p>
    </div>
  );
}

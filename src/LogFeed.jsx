import { useEffect, useState } from "react";

export default function LogFeed() {
  const [lines, setLines] = useState(["Log ready. Awaiting requests…"]);

  useEffect(() => {
    const add = e => setLines(old => [...old, e.detail]);
    window.addEventListener("apilog", add);
    return () => window.removeEventListener("apilog", add);
  }, []);

  return (
    <div className="log">
      {lines.map((line, i) => <div key={i}>{line}</div>)}
    </div>
  );
}
import { demoRates } from "@dropsafe/shared/currency";
export function Currency({
  selected,
  choose,
  rates,
}: {
  selected: string;
  choose: (code: string) => void;
  rates: Record<string, number>;
}) {
  return (
    <div className="currency" role="group" aria-label="Display currency">
      {Object.keys(demoRates).map((code) => (
        <button
          type="button"
          disabled={!rates[code]}
          key={code}
          aria-pressed={selected === code}
          onClick={() => choose(code)}
        >
          {code}
        </button>
      ))}
    </div>
  );
}

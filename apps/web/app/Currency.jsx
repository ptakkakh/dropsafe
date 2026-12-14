import { demoRates } from "../../../packages/shared/currency.mjs";
export function Currency({ selected, choose, rates }) {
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

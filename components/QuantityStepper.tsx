// Form-based +/- stepper that works without client-side JS.
// `action` must read cardId (and any extra hidden fields) plus a `delta`
// submit-button value from the form data.

export function QuantityStepper({
  action,
  quantity,
  hidden,
}: {
  action: (formData: FormData) => Promise<void>;
  quantity: number;
  hidden: Record<string, string>;
}) {
  return (
    <form action={action} className="flex items-center gap-1">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <button
        name="delta"
        value="-1"
        aria-label="Decrease quantity"
        className="h-8 w-8 rounded-lg border border-zinc-300 text-lg leading-none text-zinc-700 hover:bg-zinc-100"
      >
        −
      </button>
      <span className="w-8 text-center text-sm font-semibold tabular-nums">{quantity}</span>
      <button
        name="delta"
        value="1"
        aria-label="Increase quantity"
        className="h-8 w-8 rounded-lg border border-zinc-300 text-lg leading-none text-zinc-700 hover:bg-zinc-100"
      >
        +
      </button>
    </form>
  );
}

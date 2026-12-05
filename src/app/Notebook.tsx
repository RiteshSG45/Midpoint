import { blankRow, fields, type Notebook } from "../lib/notebook";

export function TraceNotebook({
  book,
  change,
  disabled,
}: {
  book: Notebook;
  change: (book: Notebook) => void;
  disabled: boolean;
}) {
  function numberField(
    value: string,
    name: string,
    set: (value: string) => void,
  ) {
    return (
      <input
        aria-label={name}
        inputMode="numeric"
        autoComplete="off"
        placeholder="—"
        value={value}
        onChange={(event) => {
          if (/^-?\d{0,3}$/.test(event.target.value)) set(event.target.value);
        }}
        onBlur={() => {
          if (value === "-") set("");
        }}
      />
    );
  }
  return (
    <fieldset className="notebook" disabled={disabled}>
      <legend>Trace notebook</legend>
      <p>Record one row per comparison. Editing your notebook uses no turns.</p>
      <div className="sheet-row sheet-title">
        <span>Step</span>
        {fields.map((f) => (
          <span key={f}>{f}</span>
        ))}
      </div>
      {book.rows.map((row, i) => (
        <div className="sheet-row" key={i}>
          <span>{i + 1}</span>
          {fields.map((name, j) => (
            <div key={name}>
              {numberField(row[j], name + " at comparison " + (i + 1), (v) =>
                change({
                  ...book,
                  rows: book.rows.map((r, k) =>
                    k === i ? r.map((a, h) => (h === j ? v : a)) : r,
                  ),
                }),
              )}
            </div>
          ))}
        </div>
      ))}
      <div className="framebuttons">
        <button
          type="button"
          disabled={book.rows.length === 9}
          onClick={() => change({ ...book, rows: [...book.rows, blankRow()] })}
        >
          + Add comparison
        </button>
        {book.rows.length > 1 && (
          <button
            type="button"
            onClick={() => change({ ...book, rows: book.rows.slice(0, -1) })}
          >
            Remove last
          </button>
        )}
      </div>
      <div className="sheet-result">
        <label>
          Final index
          {numberField(book.index, "Final index", (index) =>
            change({ ...book, index }),
          )}
        </label>
        <label>
          Inspections
          {numberField(book.count, "Inspections", (count) =>
            change({ ...book, count }),
          )}
        </label>
      </div>
    </fieldset>
  );
}

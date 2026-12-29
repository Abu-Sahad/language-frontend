/** Text of a lesson: *these words* are marked with the highlighter. */
export function Marked({ text }: { text: string }) {
  return (
    <>
      {text.split("*").map((part, i) =>
        i % 2 ? (
          <span key={i} className="hl">
            {part}
          </span>
        ) : (
          part
        )
      )}
    </>
  );
}

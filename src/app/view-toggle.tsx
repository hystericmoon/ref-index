"use client";

/** The wall of shapes, or every picture in full for people who want to scan quickly. */
export function ViewToggle({ plain, onChange }: { plain: boolean; onChange: (plain: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={plain}
      onClick={() => onChange(!plain)}
      className="group inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full bg-card px-4 text-[15px] font-bold whitespace-nowrap text-card-foreground transition-[background-color,color,scale] duration-200 hover:bg-foreground hover:text-background active:scale-95 aria-pressed:bg-foreground aria-pressed:text-background"
    >
      <span aria-hidden="true" className="grid h-4 w-5 place-items-center rounded-[50%] bg-current transition-[border-radius] duration-500 ease-snap group-hover:rounded-[4px] group-aria-pressed:rounded-[4px] motion-reduce:transition-none" />
      Plain pictures
    </button>
  );
}

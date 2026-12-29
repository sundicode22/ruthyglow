export const StepTitle = ({ ref, children }: { ref: React.Ref<HTMLHeadingElement>; children: React.ReactNode }) => (
  <h2 ref={ref} tabIndex={-1} className="mb-5 text-2xl tracking-tight outline-none">{children}</h2>
);

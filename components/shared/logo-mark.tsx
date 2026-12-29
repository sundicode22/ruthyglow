import { GLOW_PATH, LOGO_WIDTH, MARK_PATH, WORD_PATH } from "./logo-paths";

/** The R alone. */
export const LogoMark = (props: React.ComponentProps<"svg">) => (
  <svg viewBox="4 1 40 46" aria-hidden {...props}>
    <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />
    <path className="fill-chart-1" d={GLOW_PATH} />
  </svg>
);

/** The R and the name. */
export const LogoFull = (props: React.ComponentProps<"svg">) => (
  <svg viewBox={`6 0 ${LOGO_WIDTH - 6} 48`} role="img" aria-label="RuthyGlow" {...props}>
    <path fill="currentColor" fillRule="evenodd" d={MARK_PATH} />
    <path className="fill-chart-1" d={GLOW_PATH} />
    <path fill="currentColor" transform="translate(56 38)" d={WORD_PATH} />
  </svg>
);

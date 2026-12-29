import { HugeiconsIcon } from "@hugeicons/react";

type Props = Omit<React.ComponentProps<typeof HugeiconsIcon>, "strokeWidth"> & { strokeWidth?: number };

/** Thin line icons, as in the design. Decorative unless a label is passed. */
export function Icon({ strokeWidth = 1.5, ...props }: Props) {
  return <HugeiconsIcon aria-hidden={props["aria-label"] ? undefined : true} strokeWidth={strokeWidth} {...props} />;
}

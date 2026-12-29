import { cn } from "cn";
import Link from "next/link";
import { buttonVariants, type ButtonVariants } from "@/components/ui/button";

type Props = React.ComponentProps<typeof Link> & ButtonVariants;

/** A link that looks like a shadcn button. */
export function LinkButton({ variant, size = "pill", className, ...props }: Props) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

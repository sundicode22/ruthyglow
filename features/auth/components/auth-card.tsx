import { Photo } from "@/components/shared/photo";
import { Section } from "@/components/site/section";

/** shadcn login-04 layout: form on the left, photo on the right. */
export function AuthCard({ title, muted, image, children }: { title: string; muted: string; image: string; children: React.ReactNode }) {
  return (
    <Section className="grid gap-8 pt-4! md:min-h-[42rem] md:grid-cols-2">
      <div className="mx-auto flex w-full max-w-sm flex-col justify-center px-2 py-10">
        <h1 className="mb-8 text-4xl leading-[1.12] tracking-tight">{title}<span className="block text-soft">{muted}</span></h1>
        {children}
      </div>
      <div className="relative hidden overflow-hidden rounded-2xl bg-muted md:block"><Photo src={image} alt="" fill sizes="50vw" className="object-cover" /></div>
    </Section>
  );
}

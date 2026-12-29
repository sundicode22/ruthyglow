import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

/** Answers stay in the page while closed, so search engines and find-in-page see them. */
export const QuestionList = ({ items }: { items: { title: string; text: string }[] }) => (
  <Accordion className="rounded-none border-0" hiddenUntilFound>
    {items.map((item) => (
      <AccordionItem key={item.title} value={item.title}>
        <AccordionTrigger className="px-0 py-4 text-lg font-normal">{item.title}</AccordionTrigger>
        <AccordionContent className="px-0 pb-4 text-base leading-relaxed text-muted-foreground">{item.text}</AccordionContent>
      </AccordionItem>
    ))}
  </Accordion>
);

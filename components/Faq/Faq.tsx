import { FAQJsonLd } from "next-seo";

interface FaqProps {
  title: string;
  questions: { question: string; answer: string }[];
}

export const Faq = ({ title, questions }: FaqProps) => (
  <section>
    <h2 className="text-section font-bold">{title}</h2>
    <dl className="mt-3 grid gap-3">
      {questions.map(({ question, answer }) => (
        <div key={question}>
          <dt className="font-semibold">{question}</dt>
          <dd className="mt-1 text-muted">
            <p>{answer}</p>
          </dd>
        </div>
      ))}
    </dl>
    <FAQJsonLd questions={questions} />
  </section>
);

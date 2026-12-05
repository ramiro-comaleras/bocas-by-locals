import ReactMarkdown from "react-markdown";

/**
 * Markdown cargado desde el panel (descripciones, "Quiénes somos", textos legales).
 * react-markdown no renderiza HTML crudo, así que es seguro. Los links externos abren aparte.
 */
export function Markdown({ children, className = "" }: { children: string; className?: string }) {
  return (
    <div className={`prose-bbl ${className}`}>
      <ReactMarkdown
        components={{
          a: ({ href, children: linkChildren }) => {
            const external = typeof href === "string" && /^https?:\/\//.test(href);
            return (
              <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                {linkChildren}
              </a>
            );
          },
          h1: ({ children: h }) => <h2>{h}</h2>,
          img: () => null,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

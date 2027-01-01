import type { ReactNode } from "react";
import { renderTokens, type Token } from "../engine";

/** Inline SVG icons, 20px grid, 1.75 stroke. One family, one weight. */
type IconProps = { readonly className?: string };

const base = {
  viewBox: "0 0 20 20",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};

export function BackspaceIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M7.6 4.5h8.4a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7.6L2.5 10z" />
      <path d="M10.8 8l4 4M14.8 8l-4 4" />
    </svg>
  );
}

export function HistoryIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.2 10a6.8 6.8 0 1 0 2.1-4.9" />
      <path d="M3.2 4.2v3.6h3.6" />
      <path d="M10 6.6V10l2.4 1.5" />
    </svg>
  );
}

export function SettingsIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M3.5 7h13M3.5 13h13" />
      <circle cx="7.5" cy="7" r="2" fill="var(--bg)" />
      <circle cx="12.5" cy="13" r="2" fill="var(--bg)" />
    </svg>
  );
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M5 5l10 10M15 5L5 15" />
    </svg>
  );
}

export function CopyIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="7.5" y="7.5" width="9" height="9" rx="2" />
      <path d="M12.5 4.5h-6a2 2 0 0 0-2 2v6" />
    </svg>
  );
}

export function TrashIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 6h11" />
      <path d="M8 6V4.4h4V6" />
      <path d="M6.4 6l.7 9.4h5.8L13.6 6" />
    </svg>
  );
}

export function ReloadIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.2 10a5.8 5.8 0 0 1 9.9-4.1" />
      <path d="M15.8 10a5.8 5.8 0 0 1-9.9 4.1" />
      <path d="M14.4 3.4v2.8h-2.8M5.6 16.6v-2.8h2.8" />
    </svg>
  );
}

/**
 * Structured rendering of the expression line. Superscripts are real HTML
 * superscripts so the display never depends on unicode superscript glyphs.
 */
export function ExpressionTokens({
  tokens,
  decimalSeparator = ".",
}: {
  readonly tokens: readonly Token[];
  readonly decimalSeparator?: "." | ",";
}): ReactNode {
  const nodes: ReactNode[] = [];
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index];
    if (!token) continue;
    const key = `${index}-${token.type}`;
    switch (token.type) {
      case "num":
        nodes.push(
          <span key={key}>
            {decimalSeparator === "." ? token.text : token.text.replace(".", decimalSeparator)}
          </span>,
        );
        break;
      case "op":
        if (token.op === "root") {
          nodes.push(
            <span key={key}>
              {" "}
              <sup>y</sup>√{" "}
            </span>,
          );
        } else if (token.op === "mod") {
          nodes.push(<span key={key}> mod </span>);
        } else if (token.op === "^") {
          nodes.push(<span key={key}>^</span>);
        } else {
          const glyph = { "+": "+", "-": "−", "*": "×", "/": "÷" }[token.op];
          nodes.push(<span key={key}>{` ${glyph} `}</span>);
        }
        break;
      case "lparen":
        nodes.push(<span key={key}>(</span>);
        break;
      case "rparen":
        nodes.push(<span key={key}>)</span>);
        break;
      case "fn":
        if (token.name === "asin" || token.name === "acos" || token.name === "atan") {
          nodes.push(
            <span key={key}>
              {token.name.slice(1)}
              <sup>−1</sup>
            </span>,
          );
        } else if (token.name === "sqrt") {
          nodes.push(<span key={key}>√</span>);
        } else if (token.name === "cbrt") {
          nodes.push(
            <span key={key}>
              <sup>3</sup>√
            </span>,
          );
        } else {
          nodes.push(<span key={key}>{token.name}</span>);
        }
        break;
      case "const":
        nodes.push(<span key={key}>{token.name === "pi" ? "π" : "e"}</span>);
        break;
      case "postfix":
        if (token.kind === "percent") nodes.push(<span key={key}>%</span>);
        else if (token.kind === "factorial") nodes.push(<span key={key}>!</span>);
        else if (token.kind === "square")
          nodes.push(
            <span key={key}>
              <sup>2</sup>
            </span>,
          );
        else if (token.kind === "cube")
          nodes.push(
            <span key={key}>
              <sup>3</sup>
            </span>,
          );
        else
          nodes.push(
            <span key={key}>
              <sup>−1</sup>
            </span>,
          );
        break;
      case "neg":
        nodes.push(<span key={key}>−</span>);
        break;
    }
  }
  return <>{nodes}</>;
}

/** Plain-text form of the expression for labels and copying. */
export function expressionText(
  tokens: readonly Token[],
  decimalSeparator: "." | "," = ".",
): string {
  return renderTokens(tokens, decimalSeparator);
}

export function RestoreIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4.5 7.5h7.2a4.3 4.3 0 0 1 0 8.6H8" />
      <path d="M7 4.9L4.4 7.5 7 10.1" />
    </svg>
  );
}

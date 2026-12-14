import type { ReactNode } from "react";

function pieces(text: string): ReactNode[] {
  const pattern = /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g;
  const nodes: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > cursor) nodes.push(text.slice(cursor, index));
    nodes.push(<a key={index} href={match[2]}>{match[1]}</a>);
    cursor = index + match[0].length;
  }
  if (cursor < text.length) nodes.push(text.slice(cursor));
  return nodes;
}

export function Markdown({ source }: { source: string }) {
  const blocks = source.replace(/\r\n/g, "\n").trim().split(/\n{2,}/);
  return blocks.map((block, index) => {
    const lines = block.split("\n");
    const heading = /^(#{1,3}) (.+)$/.exec(lines[0]);
    if (lines.length === 1 && heading) {
      const level = heading[1].length;
      const text = pieces(heading[2]);
      if (level === 1) return <h2 key={index}>{text}</h2>;
      if (level === 2) return <h2 key={index}>{text}</h2>;
      return <h3 key={index}>{text}</h3>;
    }
    if (lines.every((line) => line.startsWith("- "))) {
      return <ul key={index}>{lines.map((line) => <li key={line}>{pieces(line.slice(2))}</li>)}</ul>;
    }
    return <p key={index}>{pieces(lines.join(" "))}</p>;
  });
}

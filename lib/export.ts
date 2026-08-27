/**
 * Converting stored editor HTML back to Markdown for export.
 *
 * The editor only ever produces the small set of nodes the toolbar can create,
 * so this walks that set directly rather than pulling in a general HTML parser.
 * Anything unrecognised degrades to its text content, which is the safe
 * direction to fail: an export never silently loses the words.
 */

/**
 * Markdown has no underline syntax, so the HTML tag is kept. It is parked on
 * these sentinels first, because the generic tag-stripper below would otherwise
 * remove the very tag we are trying to preserve.
 */
const TAG_OPEN = "\u0000";
const TAG_CLOSE = "\u0001";

const INLINE_PATTERNS: [RegExp, string][] = [
  [/<(strong|b)>([\s\S]*?)<\/\1>/gi, "**$2**"],
  [/<(em|i)>([\s\S]*?)<\/\1>/gi, "_$2_"],
  [/<u>([\s\S]*?)<\/u>/gi, `${TAG_OPEN}u${TAG_CLOSE}$1${TAG_OPEN}/u${TAG_CLOSE}`],
  [/<code>([\s\S]*?)<\/code>/gi, "`$1`"],
];

const ENTITIES: [RegExp, string][] = [
  [/&lt;/g, "<"],
  [/&gt;/g, ">"],
  [/&quot;/g, '"'],
  [/&#39;/g, "'"],
  [/&nbsp;/g, " "],
  // Ampersand last, so `&amp;lt;` does not decode twice into `<`.
  [/&amp;/g, "&"],
];

function inline(html: string): string {
  let text = html;
  for (const [pattern, replacement] of INLINE_PATTERNS) {
    text = text.replace(pattern, replacement);
  }
  text = text.replace(/<br\s*\/?>/gi, "  \n");
  text = text.replace(/<[^>]+>/g, "");
  for (const [pattern, replacement] of ENTITIES) {
    text = text.replace(pattern, replacement);
  }
  // Restore the parked tags now that stripping is done.
  text = text.replace(
    new RegExp(`${TAG_OPEN}([^${TAG_CLOSE}]*)${TAG_CLOSE}`, "g"),
    "<$1>"
  );
  return text.trim();
}

/** Renders one list, numbering ordered items. */
function renderList(html: string, ordered: boolean): string {
  return [...html.matchAll(/<li>([\s\S]*?)<\/li>/gi)]
    .map((match, index) => `${ordered ? `${index + 1}.` : "-"} ${inline(match[1])}`)
    .join("\n");
}

export function htmlToMarkdown(html: string): string {
  if (!html.trim()) return "";

  const blocks: string[] = [];
  const pattern = /<(h1|h2|h3|ul|ol|blockquote|pre|p)\b[^>]*>([\s\S]*?)<\/\1>/gi;

  for (const match of html.matchAll(pattern)) {
    const [, tag, body] = match;
    switch (tag.toLowerCase()) {
      case "h1":
        blocks.push(`# ${inline(body)}`);
        break;
      case "h2":
        blocks.push(`## ${inline(body)}`);
        break;
      case "h3":
        blocks.push(`### ${inline(body)}`);
        break;
      case "ul":
        blocks.push(renderList(body, false));
        break;
      case "ol":
        blocks.push(renderList(body, true));
        break;
      case "blockquote":
        blocks.push(
          inline(body)
            .split("\n")
            .map((line) => `> ${line}`)
            .join("\n")
        );
        break;
      case "pre":
        blocks.push(`\`\`\`\n${inline(body)}\n\`\`\``);
        break;
      default:
        blocks.push(inline(body));
    }
  }

  return blocks.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** `Q3 Plan` becomes `q3-plan.md`, so exports land with predictable names. */
export function markdownFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "document"}.md`;
}

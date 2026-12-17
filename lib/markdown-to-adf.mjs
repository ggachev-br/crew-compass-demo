/**
 * A small Markdown to Atlassian Document Format (ADF) converter, enough for the
 * demo's Confluence pages: headings, paragraphs, bullet and numbered lists,
 * block quotes, pipe tables, and inline bold, italic, code and links.
 *
 * Pages are created in ADF (not storage format) so the tests can feed exactly
 * what Confluence will store to the app's own page parsers.
 */

const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*\s][^*]*\*)/;

/** Inline Markdown as ADF text nodes. */
export function inline(source) {
  const nodes = [];
  for (const part of String(source).split(INLINE)) {
    if (!part) continue;
    let match;
    if ((match = part.match(/^\*\*([^*]+)\*\*$/))) nodes.push(textNode(match[1], [{ type: 'strong' }]));
    else if ((match = part.match(/^`([^`]+)`$/))) nodes.push(textNode(match[1], [{ type: 'code' }]));
    else if ((match = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/))) nodes.push(textNode(match[1], [{ type: 'link', attrs: { href: match[2] } }]));
    else if ((match = part.match(/^\*([^*]+)\*$/))) nodes.push(textNode(match[1], [{ type: 'em' }]));
    else nodes.push(textNode(part));
  }
  return nodes;
}

function textNode(text, marks) {
  return marks ? { type: 'text', text, marks } : { type: 'text', text };
}

const paragraph = (text) => ({ type: 'paragraph', content: inline(text) });

const TABLE_ROW = /^\s*\|.*\|\s*$/;
const TABLE_RULE = /^\s*\|(\s*:?-{3,}:?\s*\|)+\s*$/;
const BULLET = /^\s*[-*]\s+(.*)$/;
const NUMBERED = /^\s*\d+\.\s+(.*)$/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;

function cells(line) {
  return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
}

function table(lines) {
  const [header, , ...body] = lines;
  const row = (values, cellType) => ({
    type: 'tableRow',
    content: values.map((value) => ({ type: cellType, attrs: {}, content: [value ? paragraph(value) : { type: 'paragraph' }] })),
  });
  return {
    type: 'table',
    attrs: { isNumberColumnEnabled: false, layout: 'default' },
    content: [row(cells(header), 'tableHeader'), ...body.map((line) => row(cells(line), 'tableCell'))],
  };
}

function list(items, ordered) {
  return {
    type: ordered ? 'orderedList' : 'bulletList',
    ...(ordered ? { attrs: { order: 1 } } : {}),
    content: items.map((item) => ({ type: 'listItem', content: [paragraph(item)] })),
  };
}

/**
 * Convert a Markdown document to an ADF document.
 * Consecutive non-blank lines form one paragraph, joined with a space.
 */
export function markdownToAdf(markdown) {
  const lines = String(markdown).replace(/\r\n/g, '\n').split('\n');
  const content = [];
  let i = 0;
  const takeWhile = (test) => {
    const taken = [];
    while (i < lines.length && test(lines[i])) taken.push(lines[i++]);
    return taken;
  };

  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const heading = line.match(HEADING);
    if (heading) {
      content.push({ type: 'heading', attrs: { level: heading[1].length }, content: inline(heading[2]) });
      i++;
    } else if (TABLE_ROW.test(line) && TABLE_RULE.test(lines[i + 1] ?? '')) {
      content.push(table(takeWhile((l) => TABLE_ROW.test(l))));
    } else if (BULLET.test(line)) {
      content.push(list(takeWhile((l) => BULLET.test(l)).map((l) => l.match(BULLET)[1]), false));
    } else if (NUMBERED.test(line)) {
      content.push(list(takeWhile((l) => NUMBERED.test(l)).map((l) => l.match(NUMBERED)[1]), true));
    } else if (QUOTE.test(line)) {
      const quoted = takeWhile((l) => QUOTE.test(l)).map((l) => l.match(QUOTE)[1]);
      content.push({ type: 'blockquote', content: [paragraph(quoted.join(' '))] });
    } else {
      const startsBlock = (l) => !l.trim() || HEADING.test(l) || TABLE_ROW.test(l) || BULLET.test(l) || NUMBERED.test(l) || QUOTE.test(l);
      const text = [lines[i++], ...takeWhile((l) => !startsBlock(l))];
      content.push(paragraph(text.map((l) => l.trim()).join(' ')));
    }
  }
  return { type: 'doc', version: 1, content };
}

/** Split "# Title\n\nbody" into the page title and the body that follows it. */
export function splitTitle(markdown) {
  const match = String(markdown).match(/^#\s+(.+)\n/);
  if (!match) throw new Error('A page file must start with a "# Title" line.');
  return { title: match[1].trim(), body: markdown.slice(match[0].length) };
}

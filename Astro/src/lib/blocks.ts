/**
 * Strapi "Blocks" rich text -> HTML, matching the markup of the original rich text fields
 * (<p>, <h2>, <ul>/<ol><li>, <blockquote>, <strong>, <em>, <a>), so the theme's `.w-richtext` styles apply.
 */
export type BlockText = {
  type: 'text';
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  code?: boolean;
};
export type BlockLink = { type: 'link'; url: string; children: BlockText[] };
export type BlockInline = BlockText | BlockLink;
export type BlockImage = {
  type: 'image';
  image: { url: string; alternativeText?: string | null; width?: number | null; height?: number | null };
  children?: BlockInline[];
};
export type BlockNode =
  | { type: 'paragraph'; children: BlockInline[] }
  | { type: 'heading'; level: 1 | 2 | 3 | 4 | 5 | 6; children: BlockInline[] }
  | { type: 'quote'; children: BlockInline[] }
  | { type: 'code'; children: BlockText[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: (BlockNode | { type: 'list-item'; children: BlockInline[] })[] }
  | { type: 'list-item'; children: BlockInline[] }
  | BlockImage;

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function text(node: BlockText): string {
  let html = escape(node.text).replace(/\n/g, '<br>');
  if (node.code) html = `<code>${html}</code>`;
  if (node.strikethrough) html = `<s>${html}</s>`;
  if (node.underline) html = `<u>${html}</u>`;
  if (node.italic) html = `<em>${html}</em>`;
  if (node.bold) html = `<strong>${html}</strong>`;
  return html;
}

function inline(nodes: BlockInline[] = []): string {
  return nodes
    .map((node) => {
      if (node.type === 'link') {
        const external = /^https?:\/\//.test(node.url);
        return `<a href="${escape(node.url)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inline(node.children)}</a>`;
      }
      return text(node);
    })
    .join('');
}

function block(node: BlockNode): string {
  switch (node.type) {
    case 'paragraph':
      return `<p>${inline(node.children)}</p>`;
    case 'heading':
      return `<h${node.level}>${inline(node.children)}</h${node.level}>`;
    case 'quote':
      return `<blockquote>${inline(node.children)}</blockquote>`;
    case 'code':
      return `<pre><code>${node.children.map((c) => escape(c.text)).join('')}</code></pre>`;
    case 'list': {
      const tag = node.format === 'ordered' ? 'ol' : 'ul';
      return `<${tag}>${node.children.map((child) => (child.type === 'list-item' ? `<li>${inline(child.children)}</li>` : block(child as BlockNode))).join('')}</${tag}>`;
    }
    case 'list-item':
      return `<li>${inline(node.children)}</li>`;
    case 'image': {
      const { url, alternativeText } = node.image;
      return `<figure class="w-richtext-figure-type-image w-richtext-align-fullwidth"><div><img src="${escape(url)}" alt="${escape(alternativeText ?? '')}" loading="lazy"></div></figure>`;
    }
    default:
      return '';
  }
}

/** HTML for a Blocks field (empty string when the field is empty). */
export function renderBlocks(nodes: BlockNode[] | null | undefined): string {
  return (nodes ?? []).map(block).join('');
}

/** Plain text of a Blocks field, for meta descriptions and reading-time fallbacks. */
export function blocksText(nodes: BlockNode[] | null | undefined): string {
  const walk = (n: any): string => (n.type === 'text' ? n.text : (n.children ?? []).map(walk).join(' '));
  return (nodes ?? []).map(walk).join(' ').replace(/\s+/g, ' ').trim();
}

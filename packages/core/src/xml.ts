// Small namespace-aware XML parser. No dependencies, no Node APIs: runs in the browser.
export interface XEl {
  name: string; // qualified name as written
  local: string;
  ns: string; // resolved namespace URI ('' if none)
  attrs: Record<string, string>; // non-xmlns attributes, qualified names
  nsDecl: Record<string, string>; // own xmlns declarations: prefix ('' = default) -> uri
  nodes: (XEl | string)[]; // document order, text kept as strings
  parent?: XEl;
}

export class XmlError extends Error {}

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function decode(s: string): string {
  return s.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (m, e: string) => {
    if (e[0] === '#') {
      const cp = e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m;
    }
    return ENT[e] ?? m;
  });
}

export function parseXml(src: string): XEl {
  if (src.charCodeAt(0) === 0xfeff) src = src.slice(1);
  let i = 0;
  const n = src.length;
  const stack: XEl[] = [];
  let root: XEl | undefined;
  const lookup = (el: XEl, prefix: string): string => {
    for (let e: XEl | undefined = el; e; e = e.parent) if (prefix in e.nsDecl) return e.nsDecl[prefix];
    if (prefix === 'xml') return 'http://www.w3.org/XML/1998/namespace';
    return '';
  };
  while (i < n) {
    if (src[i] !== '<') {
      const j = src.indexOf('<', i);
      const end = j < 0 ? n : j;
      const text = src.slice(i, end);
      if (stack.length) stack[stack.length - 1].nodes.push(decode(text));
      else if (text.trim()) throw new XmlError('Text outside the root element');
      i = end;
      continue;
    }
    if (src.startsWith('<!--', i)) {
      const j = src.indexOf('-->', i + 4);
      if (j < 0) throw new XmlError('Unterminated comment');
      i = j + 3;
    } else if (src.startsWith('<![CDATA[', i)) {
      const j = src.indexOf(']]>', i + 9);
      if (j < 0) throw new XmlError('Unterminated CDATA');
      if (stack.length) stack[stack.length - 1].nodes.push(src.slice(i + 9, j));
      i = j + 3;
    } else if (src.startsWith('<?', i)) {
      const j = src.indexOf('?>', i + 2);
      if (j < 0) throw new XmlError('Unterminated processing instruction');
      i = j + 2;
    } else if (src.startsWith('<!', i)) {
      const j = src.indexOf('>', i);
      if (j < 0) throw new XmlError('Unterminated declaration');
      i = j + 1;
    } else if (src[i + 1] === '/') {
      const j = src.indexOf('>', i);
      if (j < 0) throw new XmlError('Unterminated end tag');
      const name = src.slice(i + 2, j).trim();
      const top = stack.pop();
      if (!top || top.name !== name) throw new XmlError(`Mismatched end tag </${name}>`);
      i = j + 1;
    } else {
      // start tag
      let j = i + 1;
      let quote = '';
      while (j < n) {
        const c = src[j];
        if (quote) { if (c === quote) quote = ''; }
        else if (c === '"' || c === "'") quote = c;
        else if (c === '>') break;
        j++;
      }
      if (j >= n) throw new XmlError('Unterminated start tag');
      let body = src.slice(i + 1, j);
      const selfClose = body.endsWith('/');
      if (selfClose) body = body.slice(0, -1);
      const m = /^([^\s/>]+)/.exec(body);
      if (!m) throw new XmlError('Bad start tag');
      const name = m[1];
      const el: XEl = { name, local: name.includes(':') ? name.split(':')[1] : name, ns: '', attrs: {}, nsDecl: {}, nodes: [] };
      const attrRe = /([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g;
      attrRe.lastIndex = m[0].length;
      let a: RegExpExecArray | null;
      while ((a = attrRe.exec(body))) {
        const v = decode(a[3] ?? a[4] ?? '');
        if (a[1] === 'xmlns') el.nsDecl[''] = v;
        else if (a[1].startsWith('xmlns:')) el.nsDecl[a[1].slice(6)] = v;
        else el.attrs[a[1]] = v;
      }
      const top = stack[stack.length - 1];
      if (top) { el.parent = top; top.nodes.push(el); }
      else if (root) throw new XmlError('More than one root element');
      else root = el;
      el.ns = lookup(el, name.includes(':') ? name.split(':')[0] : '');
      if (!selfClose) stack.push(el);
      i = j + 1;
    }
  }
  if (stack.length) throw new XmlError(`Unclosed element <${stack[stack.length - 1].name}>`);
  if (!root) throw new XmlError('No root element');
  return root;
}

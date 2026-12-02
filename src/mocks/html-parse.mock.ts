import { type DefaultTreeAdapterTypes, parse } from 'parse5';

type HtmlNode = DefaultTreeAdapterTypes.Node;
type HtmlElement = DefaultTreeAdapterTypes.Element;

export interface ParsedElement {
  readonly tagName: string;
  readonly textContent: string;
  getAttribute(name: string): string | null;
  hasAttribute(name: string): boolean;
}

function isElement(node: HtmlNode): node is HtmlElement {
  return 'tagName' in node;
}

function textOf(node: HtmlNode): string {
  if ('value' in node) return node.value;
  if ('childNodes' in node) return node.childNodes.map(textOf).join('');
  return '';
}

function collectElements(node: HtmlNode, results: HtmlElement[]): void {
  if (isElement(node)) results.push(node);
  if ('childNodes' in node) {
    node.childNodes.forEach((child) => collectElements(child, results));
  }
}

function wrapElement(element: HtmlElement): ParsedElement {
  const attrMap = new Map(element.attrs.map((attr) => [attr.name, attr.value]));
  return {
    tagName: element.tagName,
    textContent: textOf(element),
    getAttribute: (name: string) => attrMap.get(name) ?? null,
    hasAttribute: (name: string) => attrMap.has(name),
  };
}

export function parseHtmlElements(html: string): readonly ParsedElement[] {
  const elements: HtmlElement[] = [];
  collectElements(parse(html), elements);
  return elements.map(wrapElement);
}

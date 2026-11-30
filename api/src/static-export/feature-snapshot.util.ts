const FEATURE_PAIR =
  /(<img\b[^>]*\bimg-feature--desktop\b[^>]*>)(\s*)(<img\b[^>]*\bimg-feature--mobile\b[^>]*>)/g;
const SOURCE_ATTRIBUTE = /\ssrc="([^"]+)"/;

export function useMobileSnapshotOnDesktop(html: string): string {
  return html.replace(FEATURE_PAIR, (pair, desktop: string, gap: string, mobile: string) => {
    const snapshot = SOURCE_ATTRIBUTE.exec(mobile)?.[1];
    return snapshot === undefined
      ? pair
      : `${desktop.replace(SOURCE_ATTRIBUTE, ` src="${snapshot}"`)}${gap}${mobile}`;
  });
}

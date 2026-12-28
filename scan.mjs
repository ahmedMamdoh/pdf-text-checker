const visibleText = /[^\s\p{Cc}\p{Cf}\uFFFD]/u;

export async function inspectPages(document, onProgress = () => {}) {
  const results = [];
  for (let number = 1; number <= document.numPages; number++) {
    let page;
    try {
      page = await document.getPage(number);
      const { items } = await page.getTextContent();
      const hasText = items.some((item) => typeof item.str === 'string' && visibleText.test(item.str));
      results.push({ number, state: hasText ? 'text' : 'empty' });
    } catch {
      results.push({ number, state: 'error' });
    } finally {
      page?.cleanup();
    }
    onProgress(number, document.numPages);
  }
  return results;
}

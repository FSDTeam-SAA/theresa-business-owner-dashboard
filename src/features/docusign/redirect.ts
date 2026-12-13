/** Full-page navigation to DocuSign; a separate module so tests can replace it. */
export function goTo(url: string) {
  window.location.assign(url);
}

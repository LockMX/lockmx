// Whether the browser runs on the Safari engine (WebKit): Safari, and every
// browser on the iPhone, which Apple makes use it. Read from the user agent,
// as MDN's "Browser detection using the user agent" describes it (read
// 2026-11-27): Safari says "Safari/" and never "Chrome/" or "Chromium/", and
// every WebKit browser says "AppleWebKit/". Used only to leave out the photo
// morph of the product panel, which crashed WebKit (spec 007, T4 notes).
export function usesSafariEngine(userAgent: string): boolean {
  return /AppleWebKit\//.test(userAgent) && !/(Chrome|Chromium)\//.test(userAgent);
}

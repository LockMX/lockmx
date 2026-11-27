import { describe, expect, test } from "vitest";
import { usesSafariEngine } from "@/lib/site/browser-engine";

// User agents of current browsers, as they send them.
const SAFARI_MAC =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15";
const SAFARI_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
const CHROME_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1";
const FIREFOX_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/132.0 Mobile/15E148 Safari/605.1.15";
const CHROME_WINDOWS =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const EDGE_WINDOWS = `${CHROME_WINDOWS} Edg/131.0.0.0`;
const CHROME_ANDROID =
  "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
const FIREFOX_WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0";

describe("usesSafariEngine", () => {
  test.each([
    ["Safari on a Mac", SAFARI_MAC],
    ["Safari on an iPhone", SAFARI_IPHONE],
    ["Chrome on an iPhone", CHROME_IPHONE],
    ["Firefox on an iPhone", FIREFOX_IPHONE],
  ])("%s uses it", (_, userAgent) => {
    expect(usesSafariEngine(userAgent)).toBe(true);
  });

  test.each([
    ["Chrome on Windows", CHROME_WINDOWS],
    ["Edge on Windows", EDGE_WINDOWS],
    ["Chrome on Android", CHROME_ANDROID],
    ["Firefox on Windows", FIREFOX_WINDOWS],
    ["an empty user agent", ""],
  ])("%s does not", (_, userAgent) => {
    expect(usesSafariEngine(userAgent)).toBe(false);
  });
});

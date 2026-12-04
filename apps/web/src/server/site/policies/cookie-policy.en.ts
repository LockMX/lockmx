import type { PolicyDocument } from "@/lib/site/policy-document";
import { cookieTable } from "@/server/site/policies/cookie-table";

// The cookie policy (spec 008, T5): the team's draft, to be edited by the
// owner and then reviewed by a lawyer (decision 6). The table comes from the
// list of cookies the site sets (`lib/consent/cookies.ts`).
export const cookiePolicyEn: PolicyDocument = {
  blocks: [
    { kind: "paragraph", text: [{ text: "Last updated December 4, 2026", strong: true }] },
    { kind: "paragraph", text: ["This cookie policy explains which cookies the LockMX website uses, why it uses them, and how you choose which ones it may set. It is part of our ", { text: "privacy policy", href: "/en/privacy-policy" }, "."] },
    { kind: "heading", level: 2, id: "what", text: ["1. WHAT IS A COOKIE?"] },
    { kind: "paragraph", text: ["A cookie is a small text file that a website stores in your browser. The browser sends it back to the site on each visit, so the site can remember something from one page to the next, such as the products in your cart."] },
    { kind: "heading", level: 2, id: "consent", text: ["2. WHEN WE ASK FOR YOUR CONSENT"] },
    { kind: "paragraph", text: ["Portuguese law (Law no. 41/2004, article 5) allows a website to store or read information on your device only with your prior consent. The exception is what is strictly necessary for a service you asked for, such as a shopping cart."] },
    { kind: "paragraph", text: ["So we set without asking only the cookies the site needs to work. Any other cookie is set only after you consent, and you can refuse it and still use the site."] },
    { kind: "heading", level: 2, id: "cookies", text: ["3. THE COOKIES WE USE"] },
    { kind: "paragraph", text: ["Every cookie below is set by LockMX on its own domain (first-party cookies). We use no advertising or analytics cookies."] },
    cookieTable("en"),
    { kind: "heading", level: 2, id: "choice", text: ["4. HOW TO CHANGE YOUR CHOICE"] },
    { kind: "paragraph", text: ["On your first visit, a banner asks which cookies we may set. You can accept all, refuse all, or choose one by one. Your choice is kept in the lockmx_consent cookie for 6 months; after that, or when we add a new purpose, we ask again."] },
    { kind: "paragraph", text: ["You can change or withdraw your choice at any time with the ", { text: "Cookie settings", strong: true }, " button at the bottom of every page. Withdrawing is as easy as consenting. If you stop letting us remember the cart, your cart lasts only until you close the browser."] },
    { kind: "heading", level: 2, id: "browser", text: ["5. HOW TO DELETE COOKIES IN YOUR BROWSER"] },
    { kind: "paragraph", text: ["Every browser lets you see, delete and block the cookies it keeps, in its privacy settings. If you delete lockmx_consent, the banner asks again on your next visit. If you delete lockmx_cart, your cart is emptied; if you block it, the cart cannot keep any product."] },
    { kind: "heading", level: 2, id: "shopify", text: ["6. CHECKOUT ON SHOPIFY"] },
    { kind: "paragraph", text: ["Payment happens in Shopify's checkout, on Shopify's domain. There Shopify sets its own cookies, which this policy does not cover, and may ask for your consent itself. See Shopify's ", { text: "privacy policy", href: "https://www.shopify.com/legal/privacy" }, " and ", { text: "cookie policy", href: "https://www.shopify.com/legal/cookies" }, "."] },
    { kind: "heading", level: 2, id: "changes", text: ["7. CHANGES TO THIS POLICY"] },
    { kind: "paragraph", text: ["When we change this policy, we update the date at the top. If we start using cookies for a new purpose, the banner asks for your consent again before any of them is set."] },
    { kind: "heading", level: 2, id: "contact", text: ["8. CONTACT"] },
    { kind: "paragraph", text: ["If you have questions about this policy or about how we use cookies, write to ", { text: "privacy@lockmx.com", href: "mailto:privacy@lockmx.com" }, "."] },
  ],
};

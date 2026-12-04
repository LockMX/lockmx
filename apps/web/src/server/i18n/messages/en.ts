import type { Messages } from "@/server/i18n/messages/pt";

export const en: Messages = {
  metadata: {
    title: "LockMX",
    description:
      "Your online motocross shop. Discover the exclusive LockMX products, tyres, parts, accessories and everything you need to raise your experience on and off the track.",
  },
  comingSoon: {
    logoAlt: "LockMX Modular System",
    message: "Coming soon",
  },
  languageSwitcher: {
    label: "Language",
  },
  navigation: {
    main: "Main",
    footer: "Footer",
    home: "Home",
    modularSystem: "Modular system",
    merchandise: "Merchandise",
    contact: "Contact",
    shop: "Shop",
    cart: "Cart",
  },
  header: {
    skipToContent: "Skip to content",
    logoAlt: "LockMX, home",
    menu: "Menu",
  },
  footer: {
    logoAlt: "LockMX Modular System",
    tagline: "Lock it, send it!",
    navigationTitle: "Navigation",
    legalTitle: "Legal",
    complaintsBook: "Complaints Book",
    cookieSettings: "Cookie settings",
    copyright: "LockMX © {year}. All rights reserved.",
    credits: {
      lead: "Developed by",
      name: "Ricardo Rato",
      newTab: "(opens in a new tab)",
    },
  },
  modularSystem: {
    eyebrow: "LockMX modular system",
    title: "A command center on wheels",
    systemText: "Pure organization for those who live on the edge. Built for adventurers, riders, and everyone driven by action sports, the LockMX modular system is designed to keep up with your pace — no compromises. Turn your campervan, motovan, or regular van into a true mobile command center, fully functional and ready for any mission.",
    partsText: "With dedicated mounts for helmets, boots, hangers, and modular shelves, every component fits into an intelligent system that maximizes space, keeps your gear exactly where it belongs, and stands up to the toughest conditions — road, dust, mud, and miles of abuse. All wrapped in a clean, technical design with serious attitude.",
    helmets: {
      title: "Helmet mounts",
      text: "Dedicated mounts for your helmets.",
    },
    boots: {
      title: "Boot mounts",
      text: "Dedicated mounts for your boots.",
    },
    hangers: {
      title: "Hangers",
      text: "To hang your gear exactly where it belongs.",
    },
    shelves: {
      title: "Modular shelves",
      text: "Shelves that fit into the system.",
    },
    // The name of the page in the browser tab and in search results.
    pageTitle: "Modular system",
    description: "The LockMX modular system organizes your gear inside your van: mounts for helmets and boots, hangers and modular shelves.",
    why: {
      eyebrow: "Why LockMX",
      title: "More time riding",
      space: {
        title: "Maximizes space",
        text: "Every component fits into an intelligent system that maximizes space.",
      },
      place: {
        title: "Gear where it belongs",
        text: "The system keeps your gear exactly where it belongs.",
      },
      tough: {
        title: "Built for the toughest conditions",
        text: "Stands up to road, dust, mud, and miles of abuse.",
      },
      time: {
        title: "Less time organizing",
        text: "Less time searching and organizing. More time riding, exploring, and sending it.",
      },
      action: "Get in touch",
    },
  },
  // The contact page (spec 005, decision 14).
  contact: {
    eyebrow: "LockMX",
    title: "Contact",
    text: "Do you have a question? Write to us or follow us.",
    description: "Reach LockMX by email or follow us on Instagram.",
    emailTitle: "Email",
    socialTitle: "Social media",
    // The names of the links, also for the icons of the footer.
    email: "Email",
    instagram: "Instagram",
    facebook: "Facebook",
  },
  home: {
    hero: {
      eyebrow: "LockMX modular system",
      titleLead: "Lock it,",
      titleAccent: "send it!",
      text: "A modular system that organizes your gear inside your van.",
      primaryAction: "See the shop",
      secondaryAction: "See the system",
      imageAlt: "Black sign with the LockMX Modular System logo on a stone wall.",
    },
  },
  shop: {
    home: {
      eyebrow: "LockMX",
      title: "Shop",
      // Above the title of the large cards of the shop sections, on the home page.
      sectionsEyebrow: "Browse by section",
    },
    cart: {
      title: "Cart",
      empty: "Your cart is empty.",
      action: "Go to the shop",
      lines: "Items in the cart",
      quantity: "Quantity",
      decrease: "Decrease the quantity",
      increase: "Increase the quantity",
      remove: "Remove",
      subtotal: "Subtotal",
      total: "Estimated total",
      settledAtCheckout: "Tax and shipping are worked out at checkout.",
      checkout: "Check out",
      warnings: {
        "not-enough-stock": "An item does not have enough stock: its quantity was changed.",
        "out-of-stock": "An item sold out and was taken out.",
        "unavailable-here": "An item is not available for Portugal.",
        other: "The shop changed the cart.",
      },
      failures: {
        "not-found": "The cart expired.",
        "invalid-item": "This item could not be changed.",
        "too-many": "You can have at most 10 of each product.",
        unavailable: "The shop could not be reached. Please try again.",
      },
      // Where "Check out" leads while the store is not connected.
      exampleCheckout: {
        title: "Example checkout",
        text: "This cart is an example: the shop is not connected yet, so no order is placed.",
        back: "Back to the cart",
      },
    },
    featured: {
      eyebrow: "Picked for you",
      title: "Featured",
      carousel: "Featured products",
      empty: "There are no featured products yet.",
      example: "Example",
    },
    // The sections of the example shop (spec 005, decision 5).
    sections: {
      racks: "LockMX mounts",
      tyres: "Tyres",
      merchandise: "Merchandise",
    },
    listing: {
      eyebrow: "Shop",
      // The link of the filters that shows every section.
      all: "All",
      filters: "Filters",
      sections: "Sections",
      availability: "Availability",
      apply: "Apply",
      clear: "Clear filters",
      // The name of the grid, for assistive technology.
      products: "Products",
      empty: "No product matches the filters.",
      noMatch: "No product matches the search.",
    },
    product: {
      inStock: "In stock",
      outOfStock: "Sold out",
      compareAt: "Was",
      current: "Now",
    },
    // The payment methods the shop takes, in this order (owner, 2026-11-30).
    paymentMethods: ["Shop Pay", "Visa", "Mastercard", "Apple Pay", "Google Pay", "Klarna", "MB WAY", "Multibanco", "Bank transfer"],
    // The product opened in a panel over the page (spec 007).
    panel: {
      close: "Close",
    },
    // The product page and its panel (spec 007, T3).
    productPage: {
      // Before the price of a product whose variants do not all cost the same.
      from: "From",
      sku: "SKU {sku}",
      stock: {
        "in-stock": { title: "Ready to ship", line: "In stock" },
        "on-order": { title: "Out of stock for now", line: "Available to ship soon" },
        unavailable: { title: "No stock expected", line: "Out of stock" },
      },
      highlights: "Key features",
      description: "Description",
      specifications: "Specifications",
      photos: "Photos",
      // A photo without its own description.
      photo: "{title}, photo {index} of {total}",
      // The photos opened large (T5). {photo} is the name of a photo.
      enlarge: "View larger: {photo}",
      // The buying controls (T8).
      buy: {
        quantity: "Quantity",
        decrease: "Decrease the quantity",
        increase: "Increase the quantity",
        add: "Add to cart",
        added: "Added to cart",
        viewCart: "View cart",
        close: "Close",
        notifications: "Notifications",
        // {option} is the name of the choice, for example "Size".
        choose: "Choose: {option}",
        noCombination: "This combination does not exist.",
        notForSale: "This option is not for sale.",
        vehicle: "What is your vehicle?",
        otherVehicle: "Another vehicle",
        payment: "Payment",
        noWithdrawal:
          "Made to measure: as it is built to the vehicle's specifications, this product has no right of withdrawal (article 17 of Decree-Law no. 24/2014).",
        failures: {
          "not-found": "The cart expired. Please try again.",
          "invalid-item": "This product cannot be added to the cart.",
          "too-many": "You can have at most 10 of each product.",
          unavailable: "The shop could not be reached. Please try again.",
        },
      },
      // "Another vehicle" (T10): the quote is a prepared email.
      quote: {
        intro: "We have not made this product for your vehicle yet. Tell us which it is and we will prepare a quote.",
        make: "Make",
        model: "Model",
        year: "Year",
        notes: "Notes",
        required: "Required",
        // {fields} lists what is missing.
        missing: "Still to fill in: {fields}",
        prepare: "Prepare the email",
        prepared: "Your email is ready. If it did not open, copy the text and send it to {to}:",
        copy: "Copy the text",
        copied: "Copied",
        email: {
          subject: "Quote request: {product}",
          product: "Product",
          sku: "Ref.",
          make: "Make",
          model: "Model",
          year: "Year",
          notes: "Notes",
        },
      },
      viewer: {
        name: "Photos of {title}",
        counter: "{index} of {total}",
        previous: "Previous photo",
        next: "Next photo",
        thumbnails: "Thumbnails",
        close: "Close",
      },
    },
    search: {
      label: "Search products",
      submit: "Search",
      placeholder: "Tyres, supports",
      list: "Suggestions",
      results: { one: "{count} suggestion", other: "{count} suggestions" },
      noResults: "No suggestions",
      section: "Section",
    },
    carousel: {
      roleDescription: "carousel",
      slideRoleDescription: "slide",
      slide: "{index} of {total}",
      pause: "Pause rotation",
      play: "Resume rotation",
      previous: "Previous",
      next: "Next",
    },
  },
  legal: {
    company: "Company information",
    privacy: "Privacy policy",
    privacyDescription: "The LockMX privacy policy.",
    cookies: "Cookie policy",
    cookiesDescription: "The LockMX cookie policy.",
    terms: "Terms and conditions",
    termsDescription: "The terms and conditions of LockMX.",
    returns: "Return policy",
    returnsDescription: "The LockMX return policy.",
    pending: "Under construction",
    home: "Back to home",
  },
  cookieConsent: {
    title: "Cookies on this site",
    text: "We use the cookies the site needs to work. With your consent, we also keep your cart for 30 days. You can change your choice whenever you like, from “Cookie settings” in the footer.",
    policyLink: "Cookie policy",
    acceptAll: "Accept all",
    refuseAll: "Refuse all",
    choose: "Choose",
    save: "Save choice",
    purposes: {
      necessary: {
        label: "Necessary",
        description: "For the site and the cart to work. Always on.",
      },
      cart: {
        label: "Remember the cart",
        description:
          "Keeps the cart for 30 days, even after you close the browser. Without it, the cart lasts until you close the browser.",
      },
    },
  },
  notFound: {
    title: "Page not found",
    message: "The address you opened does not exist or has changed.",
    home: "Back to home",
  },
  error: {
    title: "Something went wrong",
    message: "This page could not be shown. Try again in a moment.",
    retry: "Try again",
    home: "Back to home",
    reference: "Reference:",
  },
};

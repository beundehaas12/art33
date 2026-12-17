function fields(entries) {
  return entries.map(([key, label, extra]) => ({
    key,
    label,
    ...(extra === true && { long: true }),
    ...(extra === "image" && { image: true }),
  }));
}

export const copyPages = [
  {
    slug: "collection",
    label: "Collection",
    kind: "copy",
    fields: fields([
      ["title", "Page title"],
      ["filters", "Filters"],
      ["intro", "Introduction", true],
      ["framed", "Frame line", true],
      ["buyRent", "Buy or rent line"],
      ["explore", "Explore button"],
      ["collection", "Collection link"],
      ["craftLabel", "Workshop label"],
      ["craftTitle", "Craft heading"],
      ["originals", "Originals paragraph", true],
      ["customFrame", "Frame paragraph", true],
      ["meta", "Search description", true],
      ["none", "Empty collection"],
      ["clear", "Clear filters"],
      ["allWorks", "All works"],
      ["shortAll", "All works, short"],
      ["allArtists", "All artists"],
      ["artist", "Artist"],
      ["shortArtist", "Artist, short"],
      ["allSizes", "All sizes"],
      ["size", "Size"],
      ["shortSize", "Size, short"],
      ["sizes.0", "Small"],
      ["under80", "Small detail"],
      ["sizes.1", "Medium"],
      ["midSize", "Medium detail"],
      ["sizes.2", "Large"],
      ["over100", "Large detail"],
      ["longest", "Longest side"],
      ["allPrices", "All prices"],
      ["price", "Price"],
      ["under", "Under"],
      ["over", "Over"],
      ["or", "Or"],
      ["monthly", "Per month, short"],
      ["month", "Month"],
      ["sort", "Sort"],
      ["newest", "Newest first"],
      ["ascending", "Price low to high"],
      ["descending", "Price high to low"],
      ["artistSort", "Artist A–Z"],
      ["grid", "Grid view"],
      ["list", "List view"],
      ["work", "One work"],
      ["works", "Several works"],
    ]),
  },
  {
    slug: "about",
    label: "About",
    kind: "copy",
    fields: fields([
      ["about", "About link"],
      ["aboutTitle", "Heading"],
      ["story", "Story", true],
      ["workshop", "Photo description", true],
      ["workshopPhoto", "Workshop photo", "image"],
      ["framing", "Frame heading"],
      ["contact", "Contact button"],
    ]),
  },
  {
    slug: "questions",
    label: "Questions",
    kind: "faq",
    fields: fields([["guide", "Heading"]]),
  },
  {
    slug: "work",
    label: "Artwork",
    kind: "copy",
    fields: fields([
      ["back", "Back to collection"],
      ["prevWork", "Previous artwork"],
      ["nextWork", "Next artwork"],
      ["photo", "Photo"],
      ["zoomIn", "Zoom in"],
      ["zoomOut", "Zoom out"],
      ["by", "By"],
      ["gallery", "Gallery label"],
      ["views.0", "Framed view"],
      ["views.1", "Frame close-up"],
      ["views.2", "Close-up view"],
      ["views.3", "Canvas view"],
      ["expand", "Full screen"],
      ["prev", "Previous image"],
      ["next", "Next image"],
      ["of", "Of"],
      ["available", "Available"],
      ["year", "Year"],
      ["medium", "Medium"],
      ["frame", "Frame"],
      ["frameText", "Frame included label"],
      ["originality", "Original"],
      ["handPainted", "Hand-painted line"],
      ["availability", "Availability"],
      ["rented", "Rented"],
      ["sold", "Sold"],
      ["rentedNote", "Rented note", true],
      ["soldNote", "Sold note", true],
      ["rentedButton", "Rented button"],
      ["soldButton", "Sold button"],
      ["rentedForm", "Rented form heading"],
      ["soldForm", "Sold form heading"],
      ["availabilityMessage", "Rented message", true],
      ["similarMessage", "Sold message", true],
      ["changed", "Availability changed", true],
      ["choose", "Buy or rent"],
      ["buy", "Buy"],
      ["rent", "Rent"],
      ["buyButton", "Buy button"],
      ["rentButton", "Rent button"],
      ["months", "Months"],
      ["monthShort", "Month, short"],
      ["duration", "Rental period"],
      ["monthCount", "Number of months"],
      ["otherDuration", "Other duration"],
      ["tiers", "Rental discounts"],
      ["standard", "Base rate"],
      ["youSave", "You save"],
      ["rentalTotal", "Total rent"],
      ["startDate", "Preferred start date"],
      ["chooseDate", "Choose a date"],
      ["previousMonth", "Previous month"],
      ["nextMonth", "Next month"],
      ["clearDate", "Clear date"],
      ["today", "Today"],
      ["weekdays.0", "Monday"],
      ["weekdays.1", "Tuesday"],
      ["weekdays.2", "Wednesday"],
      ["weekdays.3", "Thursday"],
      ["weekdays.4", "Friday"],
      ["weekdays.5", "Saturday"],
      ["weekdays.6", "Sunday"],
    ]),
  },
  {
    slug: "checkout",
    label: "Checkout",
    kind: "copy",
    fields: fields([
      ["artworkBack", "Artwork Back"],
      ["checkoutSteps", "Steps"],
      ["checkoutContact", "Contact"],
      ["checkoutDelivery", "Delivery"],
      ["checkoutReview", "Review"],
      ["contactTitle", "Contact Title"],
      ["contactHint", "Contact Hint"],
      ["deliveryTitle", "Delivery Title"],
      ["pickup", "Pickup"],
      ["pickupHint", "Pickup Hint"],
      ["shipping", "Shipping"],
      ["shippingHint", "Shipping Hint", true],
      ["shippingRentHint", "Shipping Rent Hint", true],
      ["shippingCost", "Shipping Cost"],
      ["shippingQuote", "Shipping Quote"],
      ["free", "Free"],
      ["shippingAddress", "Shipping Address"],
      ["addressCountry", "Address Country"],
      ["findCountry", "Search countries"],
      ["countryMissing", "Country search empty state"],
      ["addressStreet", "Address Street"],
      ["addressExtra", "Address Extra"],
      ["addressCity", "Address City"],
      ["addressPostcode", "Address Postcode"],
      ["checkoutEdit", "Edit"],
      ["checkoutNext", "Next"],
      ["checkoutConfirm", "Confirm"],
      ["checkoutPrevious", "Previous"],
      ["reviewTitle", "Review Title"],
      ["checkoutPrice", "Price"],
      ["checkoutTotal", "Total"],
      ["checkoutSubtotal", "Subtotal"],
      ["checkoutDiscount", "Discount"],
      ["checkoutExcluding", "Excluding"],
      ["checkoutEstimate", "Estimate", true],
      ["checkoutPriceChanged", "Price Changed", true],
      ["checkoutRetry", "Retry"],
      ["checkoutAddressHint", "Address Hint"],
      ["checkoutThanks", "Thanks"],
      ["checkoutQuoteSent", "Quote Sent"],
      ["checkoutFollowup", "Followup"],
      ["checkoutPayment", "Payment"],
      ["checkoutMessage", "Message"],
    ]),
  },
  {
    slug: "enquiry",
    label: "Enquiry",
    kind: "copy",
    fields: fields([
      ["buyForm", "Buy heading"],
      ["rentForm", "Rent heading"],
      ["name", "Name"],
      ["email", "Email"],
      ["phone", "Phone"],
      ["invalidPhone", "Invalid phone", true],
      ["message", "Message"],
      ["optional", "Optional"],
      ["dates", "Delivery question", true],
      ["ask", "General question"],
      ["note", "No payment note", true],
      ["sending", "Sending"],
      ["sendEnquiry", "Send enquiry"],
      ["sendMessage", "Send message"],
      ["thanks", "Thank you"],
      ["received", "Received, with a work"],
      ["receivedGeneral", "Received, general"],
      ["reply", "Reply line"],
      ["done", "Done"],
      ["invalid", "Check the form", true],
      ["failed", "Could not save", true],
      ["offline", "Connection failed", true],
    ]),
  },
  {
    slug: "navigation",
    label: "Navigation",
    kind: "copy",
    fields: fields([
      ["main", "Main navigation"],
      ["footer", "Footer navigation"],
      ["copyrightHolder", "Gallery name"],
      ["top", "Back to top"],
      ["openMenu", "Open menu"],
      ["close", "Close"],
      ["legal", "Legal"],
      ["privacy", "Privacy"],
      ["cookies", "Cookies"],
      ["terms", "Terms"],
      ["languageLabel", "Language"],
      ["wordmark", "Wordmark"],
      ["brandLogo", "Logo", "image"],
      ["dutchName", "Dutch name"],
      ["englishName", "English name"],
      ["dutchShort", "Dutch abbreviation"],
      ["englishShort", "English abbreviation"],
      ["missing", "Page not found"],
      ["unavailable", "Collection unavailable"],
    ]),
  },
];

export function copyPage(slug) {
  return copyPages.find((page) => page.slug === slug);
}

export function paragraphs(value) {
  return value.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}

export function defaultText(source, key) {
  if (key === "story") return source.story.join("\n\n");
  const dotted = /^([A-Za-z][A-Za-z0-9]*)\.(\d+)$/.exec(key);
  if (dotted) {
    const list = source[dotted[1]];
    return Array.isArray(list) ? String(list[Number(dotted[2])] ?? "") : "";
  }
  const value = source[key];
  return typeof value === "string" ? value : "";
}

export function applyCopy(base, rows, questions) {
  const next = structuredClone(base);
  for (const row of rows) {
    if (row.key === "story") {
      const parts = paragraphs(row.value);
      if (parts.length) next.story = parts;
      continue;
    }
    const dotted = /^([A-Za-z][A-Za-z0-9]*)\.(\d+)$/.exec(row.key);
    if (dotted) {
      const list = next[dotted[1]];
      const index = Number(dotted[2]);
      if (Array.isArray(list) && index < list.length && typeof list[index] === "string") list[index] = row.value;
      continue;
    }
    if (row.key in next && typeof next[row.key] === "string") next[row.key] = row.value;
  }
  if (questions) next.questions = questions;
  return next;
}

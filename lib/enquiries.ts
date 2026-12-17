export const enquiryTypes = ["buy", "rent", "contact", "availability", "similar"] as const;
export type EnquiryType = typeof enquiryTypes[number];
export const typeLabels = {
  all: "All",
  buy: "Buy",
  rent: "Rent",
  contact: "Contact",
  availability: "Availability",
  similar: "Similar works",
};

export function enquiryType(choice: string | null): EnquiryType {
  return enquiryTypes.find(type => type === choice) ?? "contact";
}

export type InboxFilters = {
  type: "all" | EnquiryType;
  status: string;
  query: string;
  oldestFirst: boolean;
};

export const defaultFilters: InboxFilters = { type: "all", status: "", query: "", oldestFirst: false };

type Searchable = {
  type: EnquiryType;
  status: string;
  name: string;
  email: string;
  artwork: string | null;
  artist: string | null;
  message: string;
  address?: string | null;
};

export function filterEnquiries<T extends Searchable>(entries: T[], filters: InboxFilters) {
  const { type, status, oldestFirst } = filters;
  const query = filters.query.trim().toLowerCase();
  const counts = { all: 0, buy: 0, rent: 0, contact: 0, availability: 0, similar: 0 };
  // Counts describe the results available in each segment with the other filters applied.
  const matches = entries.filter(row => {
    if (status && status !== row.status) return false;
    if (query && ![row.name, row.email, row.artwork, row.artist, row.message, row.address, typeLabels[row.type]]
      .some(value => value?.toLowerCase().includes(query))) return false;
    counts.all++;
    counts[row.type]++;
    return type === "all" || row.type === type;
  });
  return { counts, matches: oldestFirst ? matches.reverse() : matches };
}

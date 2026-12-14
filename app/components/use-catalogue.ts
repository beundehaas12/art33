import { useSearchParams } from "next/navigation";
import { useSiteData } from "./catalogue";
import { statuses, type Painting } from "@/lib/collection";
import { useLanguage } from "./language";

function useFilters() {
  const { t, priceOf: euro } = useLanguage();
  const sizes = [
    { id: "small", label: t.sizes[0], detail: t.under80, test: (n: number) => n <= 80 },
    { id: "medium", label: t.sizes[1], detail: t.midSize, test: (n: number) => n > 80 && n <= 100 },
    { id: "large", label: t.sizes[2], detail: t.over100, test: (n: number) => n > 100 },
  ];
  const prices = (["buy", "rent"] as const).flatMap((mode) => {
    const [low, high] = mode === "buy" ? [1000, 1500] : [50, 70];
    const suffix = mode === "rent" ? " / " + t.month : "";
    return [
      { id: mode + "-low", label: t.under + " " + euro(low) + suffix, test: (w: Painting) => w[mode] < low },
      { id: mode + "-mid", label: euro(low) + " – " + euro(high) + suffix, test: (w: Painting) => w[mode] >= low && w[mode] <= high },
      { id: mode + "-high", label: t.over + " " + euro(high) + suffix, test: (w: Painting) => w[mode] > high },
    ];
  });
  const sorts = [
    { id: "", label: t.newest, order: () => 0 },
    { id: "asc", label: t.ascending, order: (a: Painting, b: Painting) => a.buy - b.buy },
    { id: "desc", label: t.descending, order: (a: Painting, b: Painting) => b.buy - a.buy },
    { id: "name", label: t.artistSort, order: (a: Painting, b: Painting) => a.artist.localeCompare(b.artist) },
  ];
  return { sizes, prices, sorts };
}

// Detail navigation follows the same selection and order as the collection.
export function useCatalogue() {
  const { t } = useLanguage();
  const { sizes, prices, sorts } = useFilters();
  const { works } = useSiteData();
  const search = useSearchParams();
  const availability = statuses.map((id) => ({
    id, label: t[id], detail: String(works.filter((work) => work.status === id).length),
  }));
  const status = availability.find((entry) => entry.id === search.get("status"));
  const artists = [...new Set(works.map((work) => work.artist))].sort().map((label) => ({ id: label, label }));
  const artist = artists.find((entry) => entry.id === search.get("artist"))?.label;
  const size = sizes.find((entry) => entry.id === search.get("size"));
  const price = prices.find((entry) => entry.id === search.get("price"));
  const sorting = sorts.find((entry) => entry.id === search.get("sort")) || sorts[0];
  const list = search.get("view") === "list";
  const active = { status: status?.label, artist, size: size?.label, price: price?.label };
  const filtered = status || artist || price || size;

  const result = works.filter((work) =>
    (!status || work.status === status.id) &&
    (!artist || work.artist === artist) &&
    (!size || size.test(Math.max(work.width, work.height))) &&
    (!price || (work.status === "available" && price.test(work)))
  ).sort(sorting.order);

  const query = search.size ? "?" + search : "";
  return { search, query, sizes, prices, sorts, availability, status, artists, artist, size, price, sorting, list, active, filtered, result };
}

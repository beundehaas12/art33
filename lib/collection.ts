export type Choice = "buy" | "rent";

export const statuses = ["available", "rented", "sold"] as const;
export type Status = typeof statuses[number];

export interface Painting {
  status: Status;
  slug: string;
  title: string;
  artist: string;
  origin: string;
  year: number;
  medium: string;
  width: number;
  height: number;
  buy: number;
  rent: number;
  alt: string;
  description: string;
  wall: string;
  focus: [number, number];
  nl: { origin: string; medium: string; alt: string; description: string };
}

// The first painting is the most recent addition. Dimensions in cm, prices in EUR.
export const works: Painting[] = [
  {
    slug: "king",
    status: "available",
    title: "Concrete King",
    artist: "Kofi Mensah",
    origin: "Accra, Ghana",
    year: 2025,
    medium: "Acrylic and oil stick on canvas",
    width: 100, height: 100, buy: 1450, rent: 65,
    alt: "A black mask with a crooked yellow crown against red and blue paint",
    description: "A yellow crown hovers above a face built from thick black strokes. Look past the grin and you’ll find a second story in the margins, where Mensah has crossed out words and pencilled in a tiny city.",
    wall: "#e7e4de", focus: [36, 44],
    nl: {
      origin: "Accra, Ghana",
      medium: "Acrylverf en oliestift op doek",
      alt: "Zwart masker met een scheve gele kroon tegen een achtergrond van rode en blauwe verf",
      description: "Boven een gezicht van dikke zwarte streken zweeft een gele kroon. Wie verder kijkt dan de grijns, ontdekt in de kantlijn een tweede verhaal. Mensah heeft er woorden doorgestreept en een piepkleine stad getekend.",
    },
  },
  {
    slug: "static",
    status: "available",
    title: "Pink Noise",
    artist: "Léa Moreau",
    origin: "Paris, France",
    year: 2025,
    medium: "Acrylic and paper collage on canvas",
    width: 80, height: 100, buy: 1150, rent: 50,
    alt: "A woman's profile on torn black and white posters, with a bright pink streak across her eyes",
    description: "Moreau builds the portrait from fragments of posters, leaving the torn edges and dots of the printed image in view. A single sweep of pink follows the tilt of the sitter’s head.",
    wall: "#dedbd5", focus: [67, 33],
    nl: {
      origin: "Parijs, Frankrijk",
      medium: "Acrylverf en papiercollage op doek",
      alt: "Een vrouwenprofiel op gescheurde zwart-witaffiches met een felroze streep over haar ogen",
      description: "Moreau bouwt het portret op uit flarden van affiches. De scheurranden en de rasterpuntjes van het drukwerk blijven zichtbaar. Eén roze verfstreek volgt de schuine lijn van het gezicht.",
    },
  },
  {
    slug: "after-hours",
    status: "available",
    title: "After Hours",
    artist: "Riko Sato",
    origin: "Tokyo, Japan",
    year: 2025,
    medium: "Spray paint and acrylic on canvas",
    width: 120, height: 120, buy: 1850, rent: 80,
    alt: "Looping black and white graffiti marks over layers of electric blue",
    description: "Sato works at arm’s length, turning the loops of a handwritten tag into a whole field of movement. Streaks of orange break through the blue where a palette knife has scraped back the surface.",
    wall: "#e6e5e1", focus: [65, 60],
    nl: {
      origin: "Tokio, Japan",
      medium: "Spuitverf en acrylverf op doek",
      alt: "Zwarte en witte graffitilussen boven op lagen felblauwe verf",
      description: "Met grote armbewegingen laat Sato de lussen van een tag over het hele doek lopen. Op plekken waar het paletmes de bovenste verflaag heeft weggeschraapt, breken oranje strepen door het blauw.",
    },
  },
  {
    slug: "stray",
    status: "rented",
    title: "Stray Cat",
    artist: "Mateo Cruz",
    origin: "Mexico City, Mexico",
    year: 2025,
    medium: "Acrylic and ink on canvas",
    width: 60, height: 75, buy: 850, rent: 35,
    alt: "A black panther bares its teeth against a golden yellow ground",
    description: "A panther turns mid-snarl, its whiskers drawn in quick, thin lines. Cruz borrows the bold silhouette from the hand-painted signs of his neighbourhood in Mexico City.",
    wall: "#e3e1dc", focus: [39, 43],
    nl: {
      origin: "Mexico-Stad, Mexico",
      medium: "Acrylverf en inkt op doek",
      alt: "Een zwarte panter laat zijn tanden zien tegen een goudgele achtergrond",
      description: "Een grommende panter draait zijn kop. De snorharen zijn met snelle, dunne lijnen getekend. Het uitgesproken silhouet ontleent Cruz aan de handgeschilderde uithangborden in zijn wijk in Mexico-Stad.",
    },
  },
  {
    slug: "bodega",
    status: "available",
    title: "Side by Side",
    artist: "Cora Neves",
    origin: "São Paulo, Brazil",
    year: 2024,
    medium: "Acrylic on linen",
    width: 96, height: 120, buy: 1650, rent: 70,
    alt: "Two overlapping faces in blocks of mint, pink, sky blue and red",
    description: "A single black line belongs to two faces at once. Neves brings the scale of a street mural to linen, letting the weave show through the edges of each block of colour.",
    wall: "#e9e5dd", focus: [55, 33],
    nl: {
      origin: "São Paulo, Brazilië",
      medium: "Acrylverf op linnen",
      alt: "Twee gezichten die elkaar overlappen in vlakken van mintgroen, roze, hemelsblauw en rood",
      description: "Eén zwarte lijn hoort bij twee gezichten tegelijk. Neves brengt de grote gebaren van een muurschildering naar een linnen doek. Langs de randen van de kleurvlakken zie je de structuur van het weefsel.",
    },
  },
  {
    slug: "crossing",
    status: "available",
    title: "Last Crossing",
    artist: "Haru Ito",
    origin: "Tokyo, Japan",
    year: 2024,
    medium: "Acrylic and ink on canvas",
    width: 125, height: 100, buy: 1950, rent: 85,
    alt: "Umbrellas at a busy Tokyo crossing reflected in rain and yellow light",
    description: "Street signs light the way through a crowd of umbrellas. Ito uses the flat edge of a knife to pull reflections down the canvas, turning the wet pavement into a second skyline.",
    wall: "#e2dfd9", focus: [64, 51],
    nl: {
      origin: "Tokio, Japan",
      medium: "Acrylverf en inkt op doek",
      alt: "Paraplu’s bij een druk kruispunt in Tokio, weerspiegeld in de regen en het gele licht",
      description: "Lichtreclames wijzen de weg door een zee van paraplu’s. Met de platte kant van een paletmes trekt Ito de weerspiegelingen omlaag. Zo ontstaat op het natte asfalt een tweede skyline.",
    },
  },
  {
    slug: "night-bus",
    status: "sold",
    title: "Night Bus",
    artist: "Jules Beck",
    origin: "Berlin, Germany",
    year: 2024,
    medium: "Spray paint on canvas",
    width: 90, height: 90, buy: 1250, rent: 55,
    alt: "Interlocking graffiti shapes in coral, lavender, green and black",
    description: "Beck started this piece with a sketch of a passing train. The letters have long since disappeared into arcs and diagonals, with a patch of checkerboard holding the composition together.",
    wall: "#e3e2dd", focus: [36, 53],
    nl: {
      origin: "Berlijn, Duitsland",
      medium: "Spuitverf op doek",
      alt: "In elkaar grijpende graffitivormen in koraalrood, lila, groen en zwart",
      description: "Beck begon met een schets van een voorbijrijdende trein. De letters zijn inmiddels opgegaan in bogen en diagonalen. Een stukje schaakbordpatroon houdt de compositie bij elkaar.",
    },
  },
  {
    slug: "love-louder",
    status: "available",
    title: "Love Louder",
    artist: "Léa Moreau",
    origin: "Paris, France",
    year: 2024,
    medium: "Spray paint and paper collage on canvas",
    width: 70, height: 70, buy: 950, rent: 40,
    alt: "A red spray-painted heart dripping over layers of torn posters",
    description: "An open expanse of old paper gives a small gesture room to grow. Moreau lets the red paint run down over layers of type and whitewash, as it might on a wall in the rain.",
    wall: "#dedbd5", focus: [29, 49],
    nl: {
      origin: "Parijs, Frankrijk",
      medium: "Spuitverf en papiercollage op doek",
      alt: "Een rood gespoten hart druipt over lagen gescheurde affiches",
      description: "Op een groot vlak oud papier krijgt een klein gebaar alle ruimte. Moreau laat de rode verf over lagen drukwerk en witkalk lopen, alsof de regen langs een muur stroomt.",
    },
  },
  {
    slug: "mischief",
    status: "available",
    title: "Full Bloom",
    artist: "Mika Ono",
    origin: "Osaka, Japan",
    year: 2024,
    medium: "Acrylic and spray paint on canvas",
    width: 64, height: 80, buy: 750, rent: 30,
    alt: "A grinning yellow daisy with white petals painted on bubblegum pink",
    description: "Ono’s smiling flower began as a tiny sticker. Here it fills a canvas, with paint running off the petals and small marks scattered across a field of bubblegum pink.",
    wall: "#e9e7e2", focus: [46, 34],
    nl: {
      origin: "Osaka, Japan",
      medium: "Acrylverf en spuitverf op doek",
      alt: "Een grijnzend geel madeliefje met witte bloemblaadjes tegen een knalroze achtergrond",
      description: "Ono’s lachende bloem begon als een kleine sticker. Hier vult ze het hele doek. Verf druipt van de bloemblaadjes en kleine krabbels liggen verspreid over het knalroze vlak.",
    },
  },
];

export function dimensions(work: Painting) {
  return `${work.width} × ${work.height} cm`;
}

export function getWork(slug: string) {
  return works.find((work) => work.slug === slug);
}

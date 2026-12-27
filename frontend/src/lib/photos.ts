// Free photos from Unsplash, loaded from its image server in the size that the screen needs.
// To use another one: open it on unsplash.com and copy the "photo-..." part of the picture's address.
const PHOTOS = {
  readingDesk: "photo-1544716278-ca5e3f4abd8c", // an open book, glasses and coffee on a bed
  openBooks: "photo-1456513080510-7bf3a84b82f8", // two open books in front of a shelf
  notebook: "photo-1517842645767-c639042777db", // a notebook with the title "Notes"
  papers: "photo-1434030216411-0b793f4b4173", // a hand writing on papers
  contract: "photo-1450101499163-c8848c66ca85", // someone signing a document
  mountains: "photo-1541963463532-d68292c34b19", // a book held up in front of misty mountains
  library: "photo-1481627834876-b7833e8f5570", // a long bookshelf under light bulbs
  stack: "photo-1519682337058-a94d519337bc", // a hand holding a stack of books
} as const;

export type PhotoName = keyof typeof PHOTOS;

export const photoUrl = (name: PhotoName, width: number) =>
  `https://images.unsplash.com/${PHOTOS[name]}?auto=format&fit=max&q=75&w=${width}`;

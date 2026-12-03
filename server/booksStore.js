let books = [
  { id: 1, title: 'The Hobbit', author: 'J. R. R. Tolkien', year: 1937, genre: 'fantasy', read: true, rating: 5 },
  { id: 2, title: 'A Brief History of Time', author: 'Stephen Hawking', year: 1988, genre: 'science', read: true, rating: 4 },
  { id: 3, title: 'Pride and Prejudice', author: 'Jane Austen', year: 1813, genre: 'fiction', read: false, rating: null },
  { id: 4, title: 'The Silk Roads', author: 'Peter Frankopan', year: 2015, genre: 'history', read: false, rating: null },
  { id: 5, title: 'A Room of One’s Own', author: 'Virginia Woolf', year: 1929, genre: 'non-fiction', read: true, rating: 4 },
  { id: 6, title: 'The Left Hand of Darkness', author: 'Ursula K. Le Guin', year: 1969, genre: 'fiction', read: true, rating: 5 },
];
let nextId = 7;
const delay = () => new Promise(resolve => setTimeout(resolve, 30));
export async function getBooks() {
  await delay();
  return books.map(book => ({ ...book }));
}
export async function getBook(id) {
  await delay();
  const book = books.find(book => book.id === id);
  return book ? { ...book } : null;
}

import type { Book } from './types'

/**
 * These are the sample books from the approved design. Replace them with your own and delete
 * `sample: true`. Books still marked as samples are never published.
 */
export const books: Book[] = [
  { sample: true, shelf: 'read', title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', spine: { color: 'ink', width: 66, height: 270 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'Deep Learning', author: 'Ian Goodfellow', spine: { color: 'red', width: 58, height: 226 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'Thinking, Fast and Slow', author: 'Daniel Kahneman', spine: { color: 'cream', width: 54, height: 240 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'The Pragmatic Programmer', author: 'Andrew Hunt and David Thomas', spine: { color: 'wine', width: 60, height: 250 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'Into Thin Air', author: 'Jon Krakauer', spine: { color: 'white', width: 46, height: 204 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'Storytelling with Data', author: 'Cole Nussbaumer Knaflic', spine: { color: 'plum', width: 56, height: 234 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'Hands-On Machine Learning', author: 'Aurélien Géron', spine: { color: 'yellow', width: 70, height: 262 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'The Signal and the Noise', author: 'Nate Silver', spine: { color: 'slate', width: 54, height: 238 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'read', title: 'Atomic Habits', author: 'James Clear', spine: { color: 'orange', width: 48, height: 206 }, idea: 'Your one idea from this book goes here.' },
  { sample: true, shelf: 'next', title: 'Building LLM Applications', author: 'Author', spine: { color: 'pale', width: 62, height: 250 } },
  { sample: true, shelf: 'next', title: 'The Mountains of My Life', author: 'Walter Bonatti', spine: { color: 'pale', width: 56, height: 232 } },
  { sample: true, shelf: 'next', title: 'Superforecasting', author: 'Philip Tetlock and Dan Gardner', spine: { color: 'pale', width: 50, height: 214 } },
  { sample: true, shelf: 'next', title: 'The Alignment Problem', author: 'Brian Christian', spine: { color: 'pale', width: 58, height: 244 } },
  { sample: true, shelf: 'next', title: 'Annapurna', author: 'Maurice Herzog', spine: { color: 'pale', width: 48, height: 208 } },
]

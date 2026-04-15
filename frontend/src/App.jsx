import { useState, useEffect, useRef } from 'react'
import './App.css'
import logo from './StartUpClub Logo.png'

const MAJORS = [
  { label: 'Computer Science', query: 'subject:computer science textbook' },
  { label: 'Mathematics', query: 'subject:mathematics textbook' },
  { label: 'Physics', query: 'subject:physics textbook' },
  { label: 'Chemistry', query: 'subject:chemistry textbook' },
  { label: 'Biology', query: 'subject:biology textbook' },
  { label: 'Engineering', query: 'subject:engineering textbook' },
  { label: 'Economics', query: 'subject:economics textbook' },
  { label: 'Psychology', query: 'subject:psychology textbook' },
]

// Only request the fields the app actually uses — dramatically reduces response size
const OL_FIELDS = 'key,title,author_name,cover_i,ia,isbn,first_publish_year,publisher,subject,edition_count,language,number_of_pages_median'

const CACHE_TTL = 24 * 60 * 60 * 1000 // 24 hours

const LANG_NAMES = {
  eng: 'English', fre: 'French', spa: 'Spanish', ger: 'German',
  ita: 'Italian', por: 'Portuguese', rus: 'Russian', chi: 'Chinese',
  jpn: 'Japanese', ara: 'Arabic', dut: 'Dutch', pol: 'Polish',
  kor: 'Korean', swe: 'Swedish', nor: 'Norwegian', dan: 'Danish',
}

function getCachedBooks(key) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return null
    const { ts, books } = JSON.parse(raw)
    if (Date.now() - ts < CACHE_TTL) return books
  } catch {}
  return null
}

function setCachedBooks(key, books) {
  try {
    localStorage.setItem(key, JSON.stringify({ ts: Date.now(), books }))
  } catch {}
}

// Renders a book cover and falls back to a "No Cover" placeholder if the
// image URL is missing or the CDN returns an error
function CoverImage({ coverId, title, size = 'M', eager = false, large = false }) {
  const [errored, setErrored] = useState(false)
  const url = coverId && !errored
    ? `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`
    : null

  if (!url) {
    return large
      ? <div className="no-cover-large">No Cover</div>
      : <div className="no-cover">No Cover</div>
  }

  return (
    <img
      src={url}
      alt={title}
      loading={eager ? 'eager' : 'lazy'}
      onError={() => setErrored(true)}
    />
  )
}

function BookRow({ major, onBookClick, rowRef, onSeeAll }) {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBooks = async () => {
      const cacheKey = `olcache_${major.query}_25`
      const cached = getCachedBooks(cacheKey)
      if (cached) {
        setBooks(cached)
        setLoading(false)
        return
      }
      try {
        const res = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(major.query)}&limit=25&fields=${OL_FIELDS}`
        )
        const data = await res.json()
        const withCovers = (data.docs || []).filter(b => b.cover_i)
        setCachedBooks(cacheKey, withCovers)
        setBooks(withCovers)
      } catch {
        setBooks([])
      }
      setLoading(false)
    }
    fetchBooks()
  }, [major.query])

  const displayedBooks = books.slice(0, 5)

  if (!loading && books.length === 0) return null

  return (
    <div className="book-row" ref={rowRef}>
      <div className="row-header">
        <h3 className="row-title">{major.label}</h3>
        {books.length > 5 && (
          <button className="expand-btn" onClick={() => onSeeAll(major)}>
            See All
          </button>
        )}
      </div>
      {loading ? (
        <p className="status">Loading...</p>
      ) : (
        <div className="row-grid">
          {displayedBooks.map(book => (
            <div key={book.key} className="shelf-card" onClick={() => onBookClick(book)}>
              <div className="shelf-cover">
                <CoverImage coverId={book.cover_i} title={book.title} />
              </div>
              <p className="shelf-title">{book.title}</p>
              <p className="shelf-author">{book.author_name?.[0] || 'Unknown'}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function MajorPage({ major, onBookClick, onBack }) {
  const [books, setBooks] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchBooks = async () => {
      setLoading(true)
      const cacheKey = `olcache_${major.query}_100`
      const cached = getCachedBooks(cacheKey)
      if (cached) {
        setBooks(cached)
        setLoading(false)
        return
      }
      try {
        const res = await fetch(
          `https://openlibrary.org/search.json?q=${encodeURIComponent(major.query)}&limit=100&fields=${OL_FIELDS}`
        )
        const data = await res.json()
        const withCovers = (data.docs || []).filter(b => b.cover_i)
        setCachedBooks(cacheKey, withCovers)
        setBooks(withCovers)
      } catch {
        setBooks([])
      }
      setLoading(false)
    }
    fetchBooks()
  }, [major.query])

  return (
    <div className="major-page">
      <div className="major-dashboard">
        <h2 className="major-dashboard-title">{major.label}</h2>
        <button className="back-btn" onClick={onBack}>
          ← Back
        </button>
      </div>
      <p className="major-subtitle">Full Library</p>
      {loading ? (
        <p className="status">Loading full library...</p>
      ) : books.length === 0 ? (
        <p className="status">No books found.</p>
      ) : (
        <div className="results-grid">
          {books.map(book => (
            <div key={book.key} className="book-card" onClick={() => onBookClick(book)}>
              <div className="card-cover">
                <CoverImage coverId={book.cover_i} title={book.title} />
              </div>
              <div className="card-info">
                <h3>{book.title}</h3>
                <p className="author">
                  {book.author_name?.slice(0, 2).join(', ') || 'Unknown'}
                </p>
                {book.first_publish_year && (
                  <p className="year">{book.first_publish_year}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function App() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [selectedBook, setSelectedBook] = useState(null)
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [sortOrder, setSortOrder] = useState('none')
  const [subjectFilter, setSubjectFilter] = useState('')
  const [recentlyViewed, setRecentlyViewed] = useState([])
  const [hoveredRecent, setHoveredRecent] = useState(null)
  const [description, setDescription] = useState('')
  const [downloadUrl, setDownloadUrl] = useState(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [selectedMajor, setSelectedMajor] = useState(null)

  const rowRefs = useRef({})

  useEffect(() => {
    const stored = localStorage.getItem('recentlyViewed')
    if (stored) setRecentlyViewed(JSON.parse(stored))
  }, [])

  useEffect(() => {
    if (!selectedBook) return;

    setDescription("");
    setDownloadUrl(null);
    setPdfLoading(false);

    fetch(`https://openlibrary.org${selectedBook.key}.json`)
      .then((res) => res.json())
      .then((data) => {
        const desc = data.description;
        setDescription(typeof desc === "string" ? desc : desc?.value || "");
      })
      .catch(() => {});

    if (selectedBook.ia?.length > 0) {
      setPdfLoading(true);
      fetch(`/api/download?ia=${selectedBook.ia[0]}`)
        .then((res) => res.json())
        .then((data) => setDownloadUrl(data.downloadUrl ?? null))
        .catch(() => setDownloadUrl(null))
        .finally(() => setPdfLoading(false));
    }
  }, [selectedBook]);

  const addToRecentlyViewed = (book) => {
    setRecentlyViewed(prev => {
      const filtered = prev.filter(b => b.key !== book.key)
      const updated = [book, ...filtered].slice(0, 10)
      localStorage.setItem('recentlyViewed', JSON.stringify(updated))
      return updated
    })
  }

  const removeFromRecentlyViewed = (e, bookKey) => {
    e.stopPropagation()
    setRecentlyViewed(prev => {
      const updated = prev.filter(b => b.key !== bookKey)
      localStorage.setItem('recentlyViewed', JSON.stringify(updated))
      return updated
    })
  }

  const clearRecentlyViewed = () => {
    setRecentlyViewed([])
    localStorage.removeItem('recentlyViewed')
  }

  const openBook = (book) => {
    addToRecentlyViewed(book)
    setSelectedBook(book)
  }

  const searchBooks = async (e) => {
    e.preventDefault()
    if (!query.trim()) return
    setLoading(true)
    setSearched(true)
    setSelectedBook(null)
    setSortOrder('none')
    setSubjectFilter('')
    // Bias results toward actual textbooks when the user hasn't already typed "textbook"
    const searchQuery = /textbook/i.test(query.trim())
      ? query.trim()
      : `${query.trim()} textbook`
    try {
      const res = await fetch(
        `https://openlibrary.org/search.json?q=${encodeURIComponent(searchQuery)}&limit=30&fields=${OL_FIELDS}`
      )
      const data = await res.json()
      // Sort so books with covers appear before those without
      const docs = (data.docs || []).sort((a, b) => (b.cover_i ? 1 : 0) - (a.cover_i ? 1 : 0))
      setResults(docs)
    } catch {
      setResults([])
    }
    setLoading(false)
  }

  const handleMajorFilter = (majorLabel) => {
    if (!majorLabel) return
    const el = rowRefs.current[majorLabel]
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const allSubjects = [...new Set(
    results.flatMap(book => book.subject?.slice(0, 3) || [])
  )].slice(0, 20)

  let displayedResults = [...results]

  if (subjectFilter) {
    displayedResults = displayedResults.filter(book =>
      book.subject?.some(s => s === subjectFilter)
    )
  }

  if (sortOrder === 'newest') {
    displayedResults.sort((a, b) => (b.first_publish_year || 0) - (a.first_publish_year || 0))
  } else if (sortOrder === 'oldest') {
    displayedResults.sort((a, b) => (a.first_publish_year || 0) - (b.first_publish_year || 0))
  }

  if (selectedMajor && !selectedBook) {
    return (
      <div className="app">
        <header>
          <div className="header-brand" onClick={() => { setSelectedMajor(null); setSearched(false); setResults([]) }}>
            <img src={logo} alt="Logo" className="header-logo" />
            <h1>TextbookFinder</h1>
          </div>
        </header>
        <main>
          <MajorPage
            major={selectedMajor}
            onBookClick={openBook}
            onBack={() => setSelectedMajor(null)}
          />
        </main>
      </div>
    )
  }

  if (selectedBook) {
    return (
      <div className="app">
        <header>
          <div className="header-brand" onClick={() => { setSelectedBook(null); setSearched(false); setResults([]) }}>
            <img src={logo} alt="Logo" className="header-logo" />
            <h1>TextbookFinder</h1>
          </div>
        </header>
        <main className="book-detail">
          <button className="back-btn" onClick={() => setSelectedBook(null)}>
            Back to results
          </button>
          <div className="detail-layout">
            <div className="detail-cover">
              <CoverImage coverId={selectedBook.cover_i} title={selectedBook.title} size="L" eager large />
            </div>
            <div className="detail-info">
              <h2>{selectedBook.title}</h2>
              <p className="author">
                {selectedBook.author_name?.join(', ') || 'Unknown Author'}
              </p>
              {selectedBook.first_publish_year && (
                <p className="meta">First published: {selectedBook.first_publish_year}</p>
              )}
              {selectedBook.publisher && (
                <p className="meta">Publisher: {selectedBook.publisher.slice(0, 3).join(', ')}</p>
              )}
              {selectedBook.subject && (
                <div className="subjects">
                  <p className="meta-label">Subjects:</p>
                  <div className="tag-list">
                    {selectedBook.subject.slice(0, 8).map((s, i) => (
                      <span key={i} className="tag">{s}</span>
                    ))}
                  </div>
                </div>
              )}
              {selectedBook.edition_count && (
                <p className="meta">Editions: {selectedBook.edition_count}</p>
              )}
              {selectedBook.number_of_pages_median && (
                <p className="meta">Pages: ~{selectedBook.number_of_pages_median}</p>
              )}
              {selectedBook.language?.length > 0 && (
                <p className="meta">
                  Languages:{' '}
                  {selectedBook.language
                    .slice(0, 6)
                    .map(code => LANG_NAMES[code] || code)
                    .join(', ')}
                </p>
              )}
              {selectedBook.isbn && (
                <p className="meta">ISBN: {selectedBook.isbn[0]}</p>
              )}
              {description && (
                <p className="meta description">{description}</p>
              )}
              {pdfLoading && (
                <p className="meta">Checking PDF availability...</p>
              )}
              {!pdfLoading && downloadUrl && (
                <a
                  className="download-btn"
                  href={downloadUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Download PDF
                </a>
              )}
              {!pdfLoading && !downloadUrl && (() => {
                const title = selectedBook.title || ''
                const author = selectedBook.author_name?.[0] || ''
                const isbn = selectedBook.isbn?.[0]
                const q = encodeURIComponent(`${title} ${author}`.trim())
                const worldCatUrl = isbn
                  ? `https://worldcat.org/isbn/${isbn}`
                  : `https://worldcat.org/search?q=${q}`
                return (
                  <div className="fallback-section">
                    <p className="fallback-heading">No free PDF found. Try these alternatives:</p>
                    <div className="fallback-links">
                      <a
                        className="fallback-btn"
                        href={`https://books.google.com/books?q=${q}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Google Books
                      </a>
                      <a
                        className="fallback-btn"
                        href={worldCatUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Find at a Library
                      </a>
                      <a
                        className="fallback-btn"
                        href={`https://www.amazon.com/s?k=${q}`}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Buy on Amazon
                      </a>
                    </div>
                    <p className="last-resort">
                      Still can&apos;t find it?{' '}
                      <a
                        href="https://www.worldcat.org/interlibrary-loan"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Request it through interlibrary loan
                      </a>{' '}
                      — your university library can borrow almost any book for free.
                    </p>
                  </div>
                )
              })()}
              <a
                className="open-library-link"
                href={`https://openlibrary.org${selectedBook.key}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                View on Open Library
              </a>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="app">
      <header>
        <div className="header-brand" onClick={() => { setSearched(false); setResults([]) }}>
          <img src={logo} alt="Logo" className="header-logo" />
          <h1>TextbookFinder</h1>
        </div>
      </header>

      <main>
        <form className="search-form" onSubmit={searchBooks}>
          <input
            type="text"
            placeholder="Search for textbooks..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit">Search</button>
        </form>

        {!searched && (
          <>
            <div className="hero-section">
              <h2>Find Free Textbooks</h2>
              <p>Search millions of books from Open Library</p>
            </div>

            <div className="major-filter-bar">
              <label className="major-filter-label">Filter by Major</label>
              <select
                defaultValue=""
                onChange={(e) => handleMajorFilter(e.target.value)}
              >
                <option value="" disabled>Select a major...</option>
                {MAJORS.map(m => (
                  <option key={m.label} value={m.label}>{m.label}</option>
                ))}
              </select>
            </div>

            {recentlyViewed.length > 0 && (
              <div className="book-row">
                <div className="row-header">
                  <h3 className="row-title">Recently Viewed</h3>
                  <button className="clear-all-btn" onClick={clearRecentlyViewed}>
                    Clear All
                  </button>
                </div>
                <div className="row-grid">
                  {recentlyViewed.slice(0, 5).map(book => (
                    <div
                      key={book.key}
                      className="shelf-card recent-card"
                      onClick={() => openBook(book)}
                      onMouseEnter={() => setHoveredRecent(book.key)}
                      onMouseLeave={() => setHoveredRecent(null)}
                    >
                      <div className="shelf-cover">
                        <CoverImage coverId={book.cover_i} title={book.title} />
                        {hoveredRecent === book.key && (
                          <button
                            className="remove-btn"
                            onClick={(e) => removeFromRecentlyViewed(e, book.key)}
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="shelf-title">{book.title}</p>
                      <p className="shelf-author">{book.author_name?.[0] || 'Unknown'}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {MAJORS.map(major => (
              <BookRow
                key={major.label}
                major={major}
                onBookClick={openBook}
                rowRef={el => rowRefs.current[major.label] = el}
                onSeeAll={(m) => setSelectedMajor(m)}
              />
            ))}
          </>
        )}

        {loading && <p className="status">Searching...</p>}

        {searched && !loading && results.length === 0 && (
          <p className="status">No results found.</p>
        )}

        {results.length > 0 && (
          <>
            <div className="filter-bar">
              <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value)}>
                <option value="none">Sort: Default</option>
                <option value="newest">Sort: Newest First</option>
                <option value="oldest">Sort: Oldest First</option>
              </select>
              <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
                <option value="">Filter by Subject</option>
                {allSubjects.map((s, i) => (
                  <option key={i} value={s}>{s}</option>
                ))}
              </select>
              {(sortOrder !== 'none' || subjectFilter) && (
                <button onClick={() => { setSortOrder('none'); setSubjectFilter('') }}>
                  Clear Filters
                </button>
              )}
            </div>

            <p className="status">{displayedResults.length} result{displayedResults.length !== 1 ? 's' : ''}</p>

            <div className="results-grid">
              {displayedResults.map((book) => (
                <div key={book.key} className="book-card" onClick={() => openBook(book)}>
                  <div className="card-cover">
                    <CoverImage coverId={book.cover_i} title={book.title} />
                  </div>
                  <div className="card-info">
                    <h3>{book.title}</h3>
                    <p className="author">
                      {book.author_name?.slice(0, 2).join(', ') || 'Unknown'}
                    </p>
                    {book.first_publish_year && (
                      <p className="year">{book.first_publish_year}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  )
}

export default App

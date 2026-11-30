import { useEffect, useState } from 'react'
import DeckV440 from './decks/DeckV440'
import DeckV450 from './decks/DeckV450'
import DeckV460 from './decks/DeckV460'
import DeckV470 from './decks/DeckV470'

// Hash-based routing so archived versions work on any static host
// (GitHub Pages, Vercel, local) with no server rewrite. `/` shows the
// latest landing (v4.7.2); archived versions live at `#vX.Y.Z`.
function readVersion() {
  return window.location.hash.replace(/^#\/?/, '')
}

function App() {
  const [version, setVersion] = useState(readVersion)

  useEffect(() => {
    const onHashChange = () => {
      setVersion(readVersion())
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  switch (version) {
    case 'v4.4.0':
      return <DeckV440 />
    case 'v4.5.0':
      return <DeckV450 />
    case 'v4.6.0':
      return <DeckV460 />
    case 'v4.7.0':
    case 'v4.7.1':
    case 'v4.7.2':
    default:
      return <DeckV470 />
  }
}

export default App

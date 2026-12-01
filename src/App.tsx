import { useEffect, useState } from 'react'
import DeckV450 from './decks/DeckV450'
import DeckV460 from './decks/DeckV460'
import DeckV470 from './decks/DeckV470'
import DeckV480 from './decks/DeckV480'

// Hash-based routing so archived versions work on any static host
// (GitHub Pages, Vercel, local) with no server rewrite. `/` shows the
// latest landing (v4.8.0); archived versions live at `#vX.Y.Z`.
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
    case 'v4.5.0':
      return <DeckV450 />
    case 'v4.6.0':
      return <DeckV460 />
    case 'v4.7.0':
    case 'v4.7.1':
    case 'v4.7.2':
      return <DeckV470 />
    case 'v4.8.0':
    default:
      return <DeckV480 />
  }
}

export default App

import { useEffect, useState } from 'react'
import DeckV230 from './decks/DeckV230'
import DeckV240 from './decks/DeckV240'
import DeckV300 from './decks/DeckV300'
import DeckV400 from './decks/DeckV400'
import DeckV410 from './decks/DeckV410'
import DeckV420 from './decks/DeckV420'
import DeckV430 from './decks/DeckV430'
import DeckV440 from './decks/DeckV440'
import DeckV450 from './decks/DeckV450'
import DeckV460 from './decks/DeckV460'
import DeckV470 from './decks/DeckV470'
import DeckV480 from './decks/DeckV480'
import DeckV490 from './decks/DeckV490'
import DeckV4100 from './decks/DeckV4100'
import DeckV4110 from './decks/DeckV4110'
import DeckV4120 from './decks/DeckV4120'
import DeckV4130 from './decks/DeckV4130'
import DeckV4140 from './decks/DeckV4140'

// Hash-based routing so archived versions work on any static host
// (GitHub Pages, Vercel, local) with no server rewrite. `/` shows the
// latest landing (v4.14.3); archived versions live at `#vX.Y.Z`.
function readVersion() {
  return window.location.hash.replace(/^#\/?/, '')
}

function App() {
  const [version, setVersion] = useState(readVersion)

  useEffect(() => {
    const onHashChange = () => {
      const next = readVersion()
      // A menu link (`#install`) goes to a section of the page shown.
      if (next && !/^v\d/.test(next)) return
      setVersion(next)
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  switch (version) {
    case 'v2.3.0':
      return <DeckV230 />
    case 'v2.4.0':
      return <DeckV240 />
    case 'v3.0.0':
      return <DeckV300 />
    case 'v4.0.0':
      return <DeckV400 />
    case 'v4.1.0':
      return <DeckV410 />
    case 'v4.2.0':
      return <DeckV420 />
    case 'v4.3.0':
      return <DeckV430 />
    case 'v4.4.0':
      return <DeckV440 />
    case 'v4.5.0':
      return <DeckV450 />
    case 'v4.6.0':
      return <DeckV460 />
    case 'v4.7.0':
    case 'v4.7.1':
    case 'v4.7.2':
      return <DeckV470 />
    case 'v4.8.0':
      return <DeckV480 />
    case 'v4.9.0':
      return <DeckV490 />
    case 'v4.10.0':
      return <DeckV4100 />
    case 'v4.11.0':
      return <DeckV4110 />
    case 'v4.12.0':
      return <DeckV4120 />
    case 'v4.13.0':
      return <DeckV4130 />
    case 'v4.14.0':
    case 'v4.14.1':
    case 'v4.14.2':
    case 'v4.14.3':
    default:
      return <DeckV4140 />
  }
}

export default App

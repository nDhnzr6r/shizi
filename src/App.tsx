import { useEffect, useState } from 'react'
import Sidebar from './components/Sidebar'
import Today from './pages/Today'
import Library from './pages/Library'
import Settings from './pages/Settings'

export type View = 'today' | 'library' | 'settings'

function readHash(): View {
  const h = location.hash.replace(/^#/, '')
  return h === 'library' || h === 'settings' ? h : 'today'
}

export default function App() {
  const [view, setView] = useState<View>(readHash)

  useEffect(() => {
    const onHash = () => setView(readHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  return (
    <div className="flex h-screen overflow-hidden bg-paper">
      <Sidebar view={view} />
      <main className="min-w-0 flex-1 overflow-hidden">
        {view === 'today' && <Today />}
        {view === 'library' && <Library />}
        {view === 'settings' && <Settings />}
      </main>
    </div>
  )
}

import { NavLink, Navigate, Route, Routes } from 'react-router'
import DaOrdinare from './schermate/DaOrdinare.jsx'
import Furgoni from './schermate/Furgoni.jsx'
import GiacenzeFurgone from './schermate/GiacenzeFurgone.jsx'

function App() {
  return (
    <>
      <nav>
        <ul>
          <li><NavLink to="/furgoni">Furgoni</NavLink></li>
          <li><NavLink to="/da-ordinare">Da ordinare</NavLink></li>
        </ul>
      </nav>

      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/furgoni" replace />} />
          <Route path="/furgoni" element={<Furgoni />} />
          <Route path="/furgoni/:idUbicazione" element={<GiacenzeFurgone />} />
          <Route path="/da-ordinare" element={<DaOrdinare />} />
          <Route path="*" element={<p>Pagina non trovata.</p>} />
        </Routes>
      </main>
    </>
  )
}

export default App
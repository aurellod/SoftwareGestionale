import { History, House, Package, ShoppingCart, Truck } from 'lucide-react'
import { Link, NavLink, Route, Routes } from 'react-router'
import Benvenuto from './componenti/Benvenuto.jsx'
import { Errore } from './componenti/Messaggi.jsx'
import Accesso from './schermate/Accesso.jsx'
import Articoli from './schermate/Articoli.jsx'
import AzionePezzo from './schermate/AzionePezzo.jsx'
import CaricaMateriale from './schermate/CaricaMateriale.jsx'
import Categorie from './schermate/Categorie.jsx'
import DaOrdinare from './schermate/DaOrdinare.jsx'
import Furgoni from './schermate/Furgoni.jsx'
import GestioneFurgoni from './schermate/GestioneFurgoni.jsx'
import GiacenzeFurgone from './schermate/GiacenzeFurgone.jsx'
import Home from './schermate/Home.jsx'
import NuovoArticolo from './schermate/NuovoArticolo.jsx'
import Pezzo from './schermate/Pezzo.jsx'
import SchedaArticolo from './schermate/SchedaArticolo.jsx'
import Storico from './schermate/Storico.jsx'
import { SessioneContext, useStatoSessione } from './sessione.js'

// Le voci del menu in basso: indirizzo, testo e icona.
// fine: la voce si accende solo sull'indirizzo esatto (Home "/" altrimenti sarebbe sempre accesa)
const VOCI_MENU = [
  { a: '/', testo: 'Home', Icona: House, fine: true },
  { a: '/furgoni', testo: 'Furgoni', Icona: Truck },
  { a: '/da-ordinare', testo: 'Da ordinare', Icona: ShoppingCart },
  { a: '/movimenti', testo: 'Storico', Icona: History },
  { a: '/articoli', testo: 'Articoli', Icona: Package },
]

function App() {
  const sessione = useStatoSessione()

  // Mentre chiede all'API chi è collegato non mostra niente (dura un attimo)
  if (sessione.stato === 'verifica') return null

  if (sessione.stato === 'errore') {
    return (
      <main>
        <Errore>{sessione.errore}</Errore>
        <button type="button" className="pulsante pulsante-primario pulsante-blocco" onClick={sessione.riprova}>
          Riprova
        </button>
      </main>
    )
  }

  if (sessione.stato === 'fuori') return <Accesso onEntrato={sessione.entrato} />

  return (
    // Da qui in giù ogni schermata può leggere l'utente con useSessione()
    <SessioneContext value={sessione}>
      {/* Richiamo all'animazione di benvenuto (all'apertura o dopo l'accesso) */}
      <Benvenuto nome={sessione.utente.nomeUtente} />

      {/* Il logo riporta sempre alla home */}
      <header className="intestazione">
        <Link to="/" className="intestazione-link" aria-label="Gestionale Micieli Franceschina, vai alla home">
          <img src="/logo.png" alt="" />
          <span className="intestazione-testo">
            <small>Gestionale</small>
            <strong>Micieli FranceschinaSAS</strong>
          </span>
        </Link>
      </header>

      <main>
        <Routes>
          <Route path="/" element={<Home />} />

          {/* Furgoni: elenco, gestione, pagina del furgone, carico, pezzo e azioni sul pezzo */}
          <Route path="/furgoni" element={<Furgoni />} />
          <Route path="/furgoni/gestione" element={<GestioneFurgoni />} />
          <Route path="/furgoni/:idUbicazione" element={<GiacenzeFurgone />} />
          <Route path="/furgoni/:idUbicazione/carica" element={<CaricaMateriale />} />
          <Route path="/furgoni/:idUbicazione/pezzo/:idArticolo" element={<Pezzo />} />
          <Route path="/furgoni/:idUbicazione/pezzo/:idArticolo/:azione" element={<AzionePezzo />} />

          <Route path="/da-ordinare" element={<DaOrdinare />} />
          <Route path="/movimenti" element={<Storico />} />

          <Route path="/articoli" element={<Articoli />} />
          <Route path="/articoli/nuovo" element={<NuovoArticolo />} />
          <Route path="/articoli/:idArticolo" element={<SchedaArticolo />} />
          <Route path="/categorie" element={<Categorie />} />

          <Route path="*" element={<p className="vuoto">Pagina non trovata.</p>} />
        </Routes>
      </main>

      <nav className="menu" aria-label="Menu principale">
        <ul>
          {VOCI_MENU.map(({ a, testo, Icona, fine }) => (
            <li key={a}>
              <NavLink to={a} end={fine}>
                <Icona aria-hidden="true" />
                {testo}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </SessioneContext>
  )
}

export default App
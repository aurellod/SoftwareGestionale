import { ChevronRight, History, LogOut, PackageMinus, PackagePlus, PackageSearch, Settings, ShoppingCart, Tags, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { useDati } from '../hooks.js'
import { useSessione } from '../sessione.js'

// Saluto secondo l'ora del giorno
function saluto() {
  const ora = new Date().getHours()
  if (ora < 13) return 'Buongiorno'
  if (ora < 18) return 'Buon pomeriggio'
  return 'Buonasera'
}

// Pagina iniziale
function Home() {
  const { utente, esci } = useSessione()
  const daOrdinare = useDati('/api/giacenze/da-ordinare')
  const quanti = daOrdinare.dati?.length ?? 0

  return (
    <>
      <h1>
        {saluto()}, {utente.nomeUtente}
      </h1>
      <p className="nota">Cosa devi fare?</p>

      {quanti > 0 && (
        <Link to="/da-ordinare" className="avviso">
          <TriangleAlert aria-hidden="true" />
          <span>
            {quanti === 1 ? '1 articolo da ordinare' : `${quanti} articoli da ordinare`}
          </span>
          <ChevronRight aria-hidden="true" />
        </Link>
      )}

      <div className="griglia-home">
        <Link to="/furgoni?azione=usa" className="tessera tessera-primaria">
          <PackageMinus aria-hidden="true" />
          <strong>Usa materiale</strong>
          <span>Ho preso dei pezzi da un furgone</span>
        </Link>
        <Link to="/furgoni?azione=carica" className="tessera">
          <PackagePlus aria-hidden="true" />
          <strong>Carica materiale</strong>
          <span>È arrivata della merce</span>
        </Link>
        <Link to="/articoli/nuovo" className="tessera">
          <PackageSearch aria-hidden="true" />
          <strong>Nuovo articolo</strong>
          <span>Un pezzo mai inserito</span>
        </Link>
        <Link to="/da-ordinare" className="tessera">
          <ShoppingCart aria-hidden="true" />
          <strong>Da ordinare</strong>
          <span>{quanti > 0 ? `${quanti} in lista` : 'Tutto a posto'}</span>
        </Link>
      </div>

      <h2>Altro</h2>
      <ul className="elenco">
        <VoceAltro a="/movimenti" Icona={History} testo="Storico movimenti" />
        <VoceAltro a="/articoli" Icona={Tags} testo="Catalogo articoli e categorie" />
        <VoceAltro a="/furgoni/gestione" Icona={Settings} testo="Gestisci furgoni" />
        {/* Esci solo con il login acceso (online) */}
        {utente.accessoAttivo && (
          <li>
            <button type="button" className="riga" onClick={esci}>
              <LogOut aria-hidden="true" className="riga-icona" />
              <span className="riga-corpo riga-titolo">Esci</span>
            </button>
          </li>
        )}
      </ul>
    </>
  )
}

function VoceAltro({ a, Icona, testo }) {
  return (
    <li>
      <Link to={a} className="riga">
        <Icona aria-hidden="true" className="riga-icona" />
        <span className="riga-corpo riga-titolo">{testo}</span>
        <ChevronRight aria-hidden="true" className="riga-freccia" />
      </Link>
    </li>
  )
}

export default Home
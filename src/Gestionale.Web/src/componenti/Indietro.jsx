import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'

// Il collegamento "‹ Furgoni" in cima alle schermate di dettaglio
function Indietro({ to, children }) {
  return (
    <Link to={to} className="indietro">
      <ChevronLeft aria-hidden="true" />
      {children}
    </Link>
  )
}

export default Indietro

import { useEffect, useState } from 'react'
import { NOME_AZIENDA } from '../config.js'

const DURATA_MS = 1800

// nome: il nome dell'utente collegato
function Benvenuto({ nome }) {
  const [visibile, setVisibile] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => setVisibile(false), DURATA_MS)
    // Pulizia, come Dispose(): annulla il timer se il componente viene tolto prima
    return () => clearTimeout(timer)
  }, [])

  if (!visibile) return null

  return (
    <div className="benvenuto">
      <div className="benvenuto-logo">
        <img src="/logo.png" alt="" />
      </div>
      <p className="benvenuto-saluto">
        <span>Benvenuto,</span>
        <strong>{nome}</strong>
      </p>
      <p className="benvenuto-azienda">{NOME_AZIENDA}</p>
    </div>
  )
}

export default Benvenuto
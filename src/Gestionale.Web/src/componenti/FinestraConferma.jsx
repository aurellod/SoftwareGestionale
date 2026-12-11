import { useEffect, useId, useRef } from 'react'
import { Trash2, TriangleAlert } from 'lucide-react'

// Popup di avviso prima di un'eliminazione.
// Si mostra solo quando serve: {daEliminare && <FinestraConferma ... />}
function FinestraConferma({ titolo, testoConferma, onConferma, onAnnulla, children }) {
  const finestra = useRef(null)
  const idTitolo = useId()

  // showModal(): oscura la pagina sotto e porta il focus sul primo pulsante (Annulla)
  useEffect(() => {
    if (!finestra.current.open) finestra.current.showModal()
  }, [])

  // onClose: chiusura con Esc o toccando fuori (closedby="any")
  return (
    <dialog ref={finestra} className="finestra" aria-labelledby={idTitolo} closedby="any" onClose={onAnnulla}>
      <TriangleAlert aria-hidden="true" className="finestra-icona" />
      <h2 id={idTitolo}>{titolo}</h2>
      <div className="finestra-testo">{children}</div>
      <div className="azioni">
        <button type="button" className="pulsante" onClick={onAnnulla}>
          Annulla
        </button>
        <button type="button" className="pulsante pulsante-pericolo" onClick={onConferma}>
          <Trash2 aria-hidden="true" />
          {testoConferma}
        </button>
      </div>
    </dialog>
  )
}

export default FinestraConferma

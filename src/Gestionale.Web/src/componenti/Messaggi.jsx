import { CircleCheck, TriangleAlert } from 'lucide-react'

// Piccoli componenti riusati da tutte le schermate, così i messaggi hanno sempre lo stesso aspetto

export function Errore({ children }) {
  return (
    <p className="messaggio messaggio-errore" role="alert">
      <TriangleAlert aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export function Conferma({ children }) {
  return (
    <p className="messaggio messaggio-ok" role="status">
      <CircleCheck aria-hidden="true" />
      <span>{children}</span>
    </p>
  )
}

export function Caricamento() {
  return <p className="caricamento">Caricamento…</p>
}

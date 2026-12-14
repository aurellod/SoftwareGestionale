import { useId, useState } from 'react'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import { invia } from '../api.js'
import { Errore } from '../componenti/Messaggi.jsx'
import { NOME_AZIENDA } from '../config.js'
import { useAzione } from '../hooks.js'

// Schermata di accesso: compare quando non c'è una sessione valida.
// onEntrato(utente) avvisa App che l'accesso è riuscito.
function Accesso({ onEntrato }) {
  const azione = useAzione()
  const idPassword = useId()
  const [nome, setNome] = useState('')
  const [password, setPassword] = useState('')
  const [mostraPassword, setMostraPassword] = useState(false)

  async function entra(evento) {
    evento.preventDefault()
    let utente = null
    const ok = await azione.esegui(async () => {
      utente = await invia('/api/accesso/entra', 'POST', { nomeUtente: nome.trim(), password })
    })
    if (ok) onEntrato(utente)
  }

  return (
    <main className="accesso">
      <div className="accesso-logo">
        <img src="/logo.png" alt="" />
      </div>
      <h1>Gestionale</h1>
      <p className="nota">{NOME_AZIENDA}</p>

      <form onSubmit={entra} className="modulo scheda">
        {/* autoComplete: il telefono può ricordare e proporre nome e password */}
        <label className="campo">
          Nome utente
          <input
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            autoComplete="username"
            autoCapitalize="none"
            required
            maxLength={50}
          />
        </label>

        <div className="campo">
          <label htmlFor={idPassword}>Password</label>
          <div className="campo-con-pulsante">
            <input
              id={idPassword}
              type={mostraPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              className="pulsante"
              onClick={() => setMostraPassword((m) => !m)}
              aria-label="Mostra la password"
              aria-pressed={mostraPassword}
            >
              {mostraPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
            </button>
          </div>
        </div>

        {azione.errore && <Errore>{azione.errore}</Errore>}

        <button type="submit" className="pulsante pulsante-primario pulsante-blocco" disabled={azione.inCorso}>
          <LogIn aria-hidden="true" />
          Entra
        </button>
      </form>
    </main>
  )
}

export default Accesso
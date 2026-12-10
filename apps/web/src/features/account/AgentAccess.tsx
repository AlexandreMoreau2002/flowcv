import { useState } from 'react'
import { api } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { PageError } from '../../components/PageError'
import { SkeletonCard } from '../../components/SkeletonCard'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AgentAccess as AgentAccessType, AgentClient } from '../../lib/types'

type AccessResponse = { accesses: AgentAccessType[] }
type CreatedAccess = { token: string; access: AgentAccessType; mcpUrl: string }

const clients: AgentClient[] = ['Claude Code', 'Codex']

function formatDate(value: string) {
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value))
}

function accessDate(access: AgentAccessType) {
  if (access.revokedAt) return 'Accès révoqué'
  return access.lastUsedAt ? `Dernière utilisation : ${formatDate(access.lastUsedAt)}` : 'Jamais utilisé'
}

function setupCommand(client: AgentClient, token: string, mcpUrl: string) {
  if (client === 'Codex') {
    const block = `\\n[mcp_servers.flowcv]\\nurl = "${mcpUrl}"\\nhttp_headers = { Authorization = "Bearer ${token}" }\\n`
    return `mkdir -p ~/.codex && touch ~/.codex/config.toml && sed -i '' -e '/^\\[mcp_servers\\.flowcv\\]$/{N;N;d;}' ~/.codex/config.toml && printf '${block}' >> ~/.codex/config.toml`
  }
  return `claude mcp remove --scope user flowcv 2>/dev/null; claude mcp add --scope user --transport http flowcv ${mcpUrl} --header "Authorization: Bearer ${token}"`
}

function setupMessage(client: AgentClient, token: string, mcpUrl: string) {
  const check = client === 'Codex' ? 'codex mcp list' : 'claude mcp get flowcv'
  return `Branche le serveur MCP flowcv à ${client} pour tous mes projets. Lance exactement cette commande dans un terminal, puis vérifie avec \`${check}\` et dis-moi si flowcv est bien enregistré :\n\n${setupCommand(client, token, mcpUrl)}`
}

const APP_NAME: Record<AgentClient, string> = { 'Claude Code': 'l’app Claude, onglet Code', Codex: 'l’app Codex' }

function setupPreview(client: AgentClient, token: string, mcpUrl: string) {
  const masked = `${token.slice(0, 8)}…`
  if (client === 'Codex') return `[mcp_servers.flowcv]\nurl = "${mcpUrl}"\nhttp_headers = { Authorization = "Bearer ${masked}" }`
  return `claude mcp add --scope user --transport http \\\n  flowcv ${mcpUrl} \\\n  --header "Authorization: Bearer ${masked}"`
}

export function AgentAccess() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [createOpen, setCreateOpen] = useState(false)
  const [client, setClient] = useState<AgentClient>('Claude Code')
  const [created, setCreated] = useState<CreatedAccess | null>(null)
  const [toRevoke, setToRevoke] = useState<AgentAccessType | null>(null)
  const query = useQuery({
    queryKey: ['agent-tokens'],
    queryFn: () => api<AccessResponse>('/api/agent-tokens'),
    retry: false
  })
  const visible = useDelayedVisible(query.isPending)
  const create = useMutation({
    mutationFn: (selectedClient: AgentClient) => api<CreatedAccess>('/api/agent-tokens', {
      body: JSON.stringify({ client: selectedClient }),
      method: 'POST'
    }),
    onSuccess(result) {
      queryClient.invalidateQueries({ queryKey: ['agent-tokens'] })
      setCreateOpen(false)
      setCreated(result)
    },
    onError(error) {
      toast.error({ title: 'Création impossible', message: error.message, retry: () => create.mutate(client) })
    }
  })
  const revoke = useMutation({
    mutationFn: (id: string) => api<{ access: AgentAccessType }>(`/api/agent-tokens/${id}/revoke`, { method: 'POST' }),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ['agent-tokens'] })
      setToRevoke(null)
      toast.success('Accès révoqué')
    },
    onError(error) {
      toast.error({ title: 'Révocation impossible', message: error.message, retry: () => toRevoke && revoke.mutate(toRevoke.id) })
    }
  })

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success('Copié')
    } catch {
      toast.error({ title: 'Copie impossible', message: 'Sélectionne le texte pour le copier manuellement.' })
    }
  }

  if (query.isPending) return visible ? <SkeletonCard /> : null
  if (query.isError) return <PageError retry={() => query.refetch()} />

  const message = created ? setupMessage(created.access.client, created.token, created.mcpUrl) : ''
  return (
    <section aria-busy={query.isFetching} className="card agent-access">
      <div className="agent-heading">
        <div>
          <h2>Accès des agents</h2>
          <p className="mut">Claude Code ou Codex, sur ton Mac, lisent et retouchent tes CV avec ce jeton.</p>
        </div>
        <button className="btn pri" disabled={create.isPending} onClick={() => setCreateOpen(true)} type="button">
          <Icon name="plus" />
          {create.isPending ? 'Création…' : 'Créer un accès'}
        </button>
      </div>
      {!query.data.accesses.length ? (
        <div className="agent-empty" role="status">
          <span aria-hidden="true" className="agent-empty-mark"><Icon name="spark" size={22} /></span>
          <b>Aucun accès agent</b>
          <p className="mut">Crée un accès pour que ton agent lise, retouche et exporte tes CV.</p>
        </div>
      ) : (
        <div className="agent-list">
          {query.data.accesses.map((access) => (
            <div className="agent-row" key={access.id}>
              <span aria-hidden="true" className="av ag"><Icon name="spark" /></span>
              <div className="grow">
                <b>{access.client}</b>
                <p className="mut small">Créé le {formatDate(access.createdAt)} · {accessDate(access)}</p>
              </div>
              {!access.revokedAt && (
                <button className="btn sm danger" onClick={() => setToRevoke(access)} type="button">Révoquer</button>
              )}
            </div>
          ))}
        </div>
      )}
      {createOpen && (
        <Modal onClose={() => setCreateOpen(false)} title="Créer un accès agent">
          <div className="mod-form">
            <p className="mut">Choisis le client qui utilisera cet accès.</p>
            <div className="agent-client-options" role="group" aria-label="Client agent">
              {clients.map((option) => (
                <button
                  aria-pressed={client === option}
                  className={`choice ${client === option ? 'selected' : ''}`}
                  key={option}
                  onClick={() => setClient(option)}
                  type="button"
                >
                  <Icon name="spark" />
                  <span><b>{option}</b><br /><span className="mut">Lecture de ta bibliothèque</span></span>
                </button>
              ))}
            </div>
            <div className="acts">
              <button className="btn" onClick={() => setCreateOpen(false)} type="button">Annuler</button>
              <button className="btn pri" disabled={create.isPending} onClick={() => create.mutate(client)} type="button">Créer l’accès</button>
            </div>
          </div>
        </Modal>
      )}
      {created && (
        <Modal onClose={() => setCreated(null)} title={`Branche ${created.access.client} à flowcv`}>
          <p className="mut">Le jeton ne sera plus affiché après cette fenêtre.</p>
          <ol className="setup-steps">
            <li>
              <span>Colle ce message dans une conversation de {APP_NAME[created.access.client]}.</span>
              <div className="copy-block">
                <pre>{setupPreview(created.access.client, created.token, created.mcpUrl)}</pre>
                <button className="btn sm" onClick={() => copy(message)} type="button">Copier le message</button>
              </div>
            </li>
            <li>Ouvre une nouvelle conversation.</li>
            <li>Demande « Liste mes CV flowcv. »</li>
          </ol>
          <details className="setup-token">
            <summary>Afficher le jeton</summary>
            <div className="copy-line"><code>{created.token}</code><button className="btn sm" onClick={() => copy(created.token)} type="button">Copier</button></div>
          </details>
          <div className="acts"><button className="btn pri" onClick={() => setCreated(null)} type="button">C’est fait</button></div>
        </Modal>
      )}
      {toRevoke && (
        <Modal onClose={() => setToRevoke(null)} title={`Révoquer l’accès ${toRevoke.client} ?`}>
          <p className="mut">L’agent sera refusé dès son prochain appel. Pour le rebrancher, crée un nouvel accès.</p>
          <div className="acts">
            <button className="btn" onClick={() => setToRevoke(null)} type="button">Annuler</button>
            <button className="btn dark" disabled={revoke.isPending} onClick={() => revoke.mutate(toRevoke.id)} type="button">Révoquer</button>
          </div>
        </Modal>
      )}
    </section>
  )
}

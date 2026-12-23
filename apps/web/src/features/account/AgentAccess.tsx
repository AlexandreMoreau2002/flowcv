import { useState } from 'react'
import { api } from '../../lib/api'
import { Icon } from '../../components/Icon'
import { Modal } from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { errorMessage } from '../../lib/errors'
import { useI18n } from '../../i18n/I18nProvider'
import { PageError } from '../../components/PageError'
import { SkeletonCard } from '../../components/SkeletonCard'
import { useDelayedVisible } from '../../components/useDelayedVisible'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AgentAccess as AgentAccessType, AgentClient } from '../../lib/types'

type AccessResponse = { accesses: AgentAccessType[] }
type CreatedAccess = { token: string; access: AgentAccessType; mcpUrl: string }

const clients: AgentClient[] = ['Claude Code', 'Codex']

type Translate = ReturnType<typeof useI18n>['t']
type FormatDate = ReturnType<typeof useI18n>['formatDate']

function accessDate(access: AgentAccessType, t: Translate, formatDate: FormatDate) {
  if (access.revokedAt) return t('account.agents.revoked')
  return access.lastUsedAt ? t('account.agents.lastUsed', { date: formatDate(access.lastUsedAt, 'medium') }) : t('account.agents.neverUsed')
}

function setupCommand(client: AgentClient, token: string, mcpUrl: string) {
  if (client === 'Codex') {
    const block = `\\n[mcp_servers.flowcv]\\nurl = "${mcpUrl}"\\nhttp_headers = { Authorization = "Bearer ${token}" }\\n`
    return `mkdir -p ~/.codex && touch ~/.codex/config.toml && sed -i '' -e '/^\\[mcp_servers\\.flowcv\\]$/{N;N;d;}' ~/.codex/config.toml && printf '${block}' >> ~/.codex/config.toml`
  }
  return `claude mcp remove --scope user flowcv 2>/dev/null; claude mcp add --scope user --transport http flowcv ${mcpUrl} --header "Authorization: Bearer ${token}"`
}

function setupMessage(client: AgentClient, token: string, mcpUrl: string, t: Translate) {
  const check = client === 'Codex' ? 'codex mcp list' : 'claude mcp get flowcv'
  return t('account.agents.setupMessage', { client, check, command: setupCommand(client, token, mcpUrl) })
}

const APP_NAME_KEY = { 'Claude Code': 'account.agents.appClaudeCode', Codex: 'account.agents.appCodex' } as const

function setupPreview(client: AgentClient, token: string, mcpUrl: string) {
  const masked = `${token.slice(0, 8)}…`
  if (client === 'Codex') return `[mcp_servers.flowcv]\nurl = "${mcpUrl}"\nhttp_headers = { Authorization = "Bearer ${masked}" }`
  return `claude mcp add --scope user --transport http \\\n  flowcv ${mcpUrl} \\\n  --header "Authorization: Bearer ${masked}"`
}

export function AgentAccess() {
  const queryClient = useQueryClient()
  const toast = useToast()
  const { formatDate, t } = useI18n()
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
      toast.error({ title: t('account.agents.createFailed'), message: errorMessage(error, t), retry: () => create.mutate(client) })
    }
  })
  const revoke = useMutation({
    mutationFn: (id: string) => api<{ access: AgentAccessType }>(`/api/agent-tokens/${id}/revoke`, { method: 'POST' }),
    onSuccess() {
      queryClient.invalidateQueries({ queryKey: ['agent-tokens'] })
      setToRevoke(null)
      toast.success(t('account.agents.revokedToast'))
    },
    onError(error) {
      toast.error({ title: t('account.agents.revokeFailed'), message: errorMessage(error, t), retry: () => toRevoke && revoke.mutate(toRevoke.id) })
    }
  })

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(t('account.agents.copied'))
    } catch {
      toast.error({ title: t('account.agents.copyFailed'), message: t('account.agents.copyFailedBody') })
    }
  }

  if (query.isPending) return visible ? <SkeletonCard /> : null
  if (query.isLoadingError) return <PageError retry={() => query.refetch()} />

  const message = created ? setupMessage(created.access.client, created.token, created.mcpUrl, t) : ''
  return (
    <section aria-busy={query.isFetching} className="card agent-access">
      <div className="agent-heading">
        <div>
          <h2>{t('account.agents.title')}</h2>
          <p className="mut">{t('account.agents.hint')}</p>
        </div>
        <button className="btn pri" disabled={create.isPending} onClick={() => setCreateOpen(true)} type="button">
          <Icon name="plus" />
          {create.isPending ? t('account.agents.creating') : t('account.agents.create')}
        </button>
      </div>
      {!query.data.accesses.length ? (
        <div className="agent-empty" role="status">
          <span aria-hidden="true" className="agent-empty-mark"><Icon name="spark" size={22} /></span>
          <b>{t('account.agents.emptyTitle')}</b>
          <p className="mut">{t('account.agents.emptyBody')}</p>
        </div>
      ) : (
        <div className="agent-list">
          {query.data.accesses.map((access) => (
            <div className="agent-row" key={access.id}>
              <span aria-hidden="true" className="av ag"><Icon name="spark" /></span>
              <div className="grow">
                <b>{access.client}</b>
                <p className="mut small">{t('account.agents.createdOn', { date: formatDate(access.createdAt, 'medium') })} · {accessDate(access, t, formatDate)}</p>
              </div>
              {!access.revokedAt && (
                <button className="btn sm danger" onClick={() => setToRevoke(access)} type="button">{t('account.agents.revoke')}</button>
              )}
            </div>
          ))}
        </div>
      )}
      {createOpen && (
        <Modal onClose={() => setCreateOpen(false)} title={t('account.agents.createTitle')}>
          <div className="mod-form">
            <p className="mut">{t('account.agents.chooseClient')}</p>
            <div className="agent-client-options" role="group" aria-label={t('account.agents.clientLabel')}>
              {clients.map((option) => (
                <button
                  aria-pressed={client === option}
                  className={`choice ${client === option ? 'selected' : ''}`}
                  key={option}
                  onClick={() => setClient(option)}
                  type="button"
                >
                  <Icon name="spark" />
                  <span><b>{option}</b><br /><span className="mut">{t('account.agents.clientScope')}</span></span>
                </button>
              ))}
            </div>
            <div className="acts">
              <button className="btn" onClick={() => setCreateOpen(false)} type="button">{t('common.cancel')}</button>
              <button className="btn pri" disabled={create.isPending} onClick={() => create.mutate(client)} type="button">{t('account.agents.createSubmit')}</button>
            </div>
          </div>
        </Modal>
      )}
      {created && (
        <Modal onClose={() => setCreated(null)} title={t('account.agents.connectTitle', { client: created.access.client })}>
          <p className="mut">{t('account.agents.tokenWarning')}</p>
          <ol className="setup-steps">
            <li>
              <span>{t('account.agents.pasteIn', { app: t(APP_NAME_KEY[created.access.client]) })}</span>
              <div className="copy-block">
                <pre>{setupPreview(created.access.client, created.token, created.mcpUrl)}</pre>
                <button className="btn sm" onClick={() => copy(message)} type="button">{t('account.agents.copyMessage')}</button>
              </div>
            </li>
            <li>{t('account.agents.stepNew')}</li>
            <li>{t('account.agents.stepAsk')}</li>
          </ol>
          <details className="setup-token">
            <summary>{t('account.agents.showToken')}</summary>
            <div className="copy-line"><code>{created.token}</code><button className="btn sm" onClick={() => copy(created.token)} type="button">{t('account.agents.copy')}</button></div>
          </details>
          <div className="acts"><button className="btn pri" onClick={() => setCreated(null)} type="button">{t('account.agents.done')}</button></div>
        </Modal>
      )}
      {toRevoke && (
        <Modal onClose={() => setToRevoke(null)} title={t('account.agents.revokeTitle', { client: toRevoke.client })}>
          <p className="mut">{t('account.agents.revokeBody')}</p>
          <div className="acts">
            <button className="btn" onClick={() => setToRevoke(null)} type="button">{t('common.cancel')}</button>
            <button className="btn dark" disabled={revoke.isPending} onClick={() => revoke.mutate(toRevoke.id)} type="button">{t('account.agents.revoke')}</button>
          </div>
        </Modal>
      )}
    </section>
  )
}

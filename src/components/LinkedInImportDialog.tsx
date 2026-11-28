import { useEffect, useMemo, useState } from 'react'

import type { CVData, CVSection, CVSkill } from '../App'
import { useI18n } from '../i18n-context'

export interface LinkedInImportCandidate {
  source: 'linkedin'
  status?: 'ready' | 'pending'
  header: Partial<CVData['header']>
  personal: Partial<CVData['personal']>
  skills: CVSkill[]
  links: NonNullable<CVData['links']>
  sections: CVSection[]
  facts: NonNullable<CVData['facts']>
  warnings: string[]
}

interface LinkedInImportDialogProps {
  candidate: LinkedInImportCandidate | null
  loadError: string
  onClose: () => void
  onImport: (candidate: LinkedInImportCandidate, selectedIds: Set<string>) => void
}

type ImportItem = {
  id: string
  title: string
  detail: string
}

const fetchStatus = async () => {
  const response = await fetch(`${import.meta.env.BASE_URL}api/linkedin/status`, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('status')
  return response.json() as Promise<{ configured: boolean; regionRequirement: string }>
}

const LinkedInImportDialog = ({
  candidate,
  loadError,
  onClose,
  onImport,
}: LinkedInImportDialogProps) => {
  const { t } = useI18n()
  const [configured, setConfigured] = useState<boolean | null>(null)
  const [statusError, setStatusError] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())

  const items = useMemo<ImportItem[]>(() => {
    if (!candidate) return []

    const profileItems: ImportItem[] = []
    if (candidate.header.name || candidate.header.title) {
      profileItems.push({
        id: 'header',
        title: t('profileDetails'),
        detail: [candidate.header.name, candidate.header.title].filter(Boolean).join(' · '),
      })
    }

    return [
      ...profileItems,
      ...candidate.skills.map((skill) => ({
        id: `skill:${skill.id}`,
        title: t('skillItem'),
        detail: skill.name,
      })),
      ...candidate.links.map((link) => ({
        id: `link:${link.id}`,
        title: t('linkItem'),
        detail: `${link.label}: ${link.url}`,
      })),
      ...candidate.sections.map((section) => ({
        id: `section:${section.id}`,
        title: section.title,
        detail: section.body.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
      })),
    ]
  }, [candidate, t])

  useEffect(() => {
    if (candidate) {
      setSelectedIds(new Set(items.map((item) => item.id)))
      return
    }

    fetchStatus()
      .then((status) => {
        setConfigured(status.configured)
        setStatusError(false)
      })
      .catch(() => {
        setConfigured(false)
        setStatusError(true)
      })
  }, [candidate, items])

  const toggle = (id: string) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="linkedin-import-modal" role="dialog" aria-modal="true" aria-labelledby="linkedin-import-title">
      <div className="modal-content linkedin-import-content">
        <h2 id="linkedin-import-title">{t('linkedInImportTitle')}</h2>

        {!candidate && (
          <>
            <p className="linkedin-import-privacy">{t('linkedInImportPrivacy')}</p>
            <ol className="linkedin-import-steps">
              <li>{t('linkedInStepOne')}</li>
              <li>{t('linkedInStepTwo')}</li>
              <li>{t('linkedInStepThree')}</li>
            </ol>
            {loadError && <p className="import-error">{loadError}</p>}
            {configured === false && (
              <div className="import-configuration-note">
                <strong>{statusError ? t('linkedInServerUnavailable') : t('linkedInNotConfigured')}</strong>
                <p>{t('linkedInSetupHint')}</p>
              </div>
            )}
            <div className="modal-actions">
              <button className="button-secondary" onClick={onClose}>{t('cancel')}</button>
              <button
                className="button-linkedin"
                disabled={configured !== true}
                onClick={() => window.location.assign(`${import.meta.env.BASE_URL}api/linkedin/auth`)}
              >
                {t('continueLinkedIn')}
              </button>
            </div>
          </>
        )}

        {candidate && (
          <>
            <p className="linkedin-import-privacy">
              {candidate.status === 'pending' ? t('linkedInPreparing') : t('linkedInPreviewDescription')}
            </p>
            {candidate.warnings.length > 0 && (
              <ul className="import-warnings">
                {candidate.warnings.map((warning) => <li key={warning}>{warning}</li>)}
              </ul>
            )}
            <div className="linkedin-import-items">
              {items.map((item) => (
                <label className="linkedin-import-item" key={item.id}>
                  <input
                    type="checkbox"
                    checked={selectedIds.has(item.id)}
                    onChange={() => toggle(item.id)}
                  />
                  <span>
                    <strong>{item.title}</strong>
                    <span>{item.detail || t('noPreview')}</span>
                  </span>
                </label>
              ))}
            </div>
            {items.length === 0 && <p>{candidate.status === 'pending' ? t('linkedInTryLater') : t('linkedInNoData')}</p>}
            <div className="modal-actions">
              <button className="button-secondary" onClick={onClose}>{t('cancel')}</button>
              {candidate.status === 'pending' ? (
                <button className="button-linkedin" onClick={() => window.location.assign(`${import.meta.env.BASE_URL}api/linkedin/auth`)}>
                  {t('retryLinkedIn')}
                </button>
              ) : (
                <button
                  className="button-linkedin"
                  disabled={selectedIds.size === 0}
                  onClick={() => onImport(candidate, selectedIds)}
                >
                  {t('importSelected', { count: String(selectedIds.size) })}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default LinkedInImportDialog

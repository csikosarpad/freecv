import type { CVFact, CVLink } from '../App'
import { useI18n } from '../i18n-context'

interface SidebarListSectionProps {
  kind: 'links' | 'facts'
  items: CVLink[] | CVFact[]
  onUpdate: (id: string, field: 'label' | 'url' | 'detail', value: string) => void
  onAdd: () => void
  onDelete: (id: string) => void
}

const isLink = (item: CVLink | CVFact): item is CVLink => 'url' in item

const SidebarListSection = ({
  kind,
  items,
  onUpdate,
  onAdd,
  onDelete,
}: SidebarListSectionProps) => {
  const { t } = useI18n()
  const title = kind === 'links' ? t('links') : t('additionalDetails')

  return (
    <section className={`sidebar-list-section ${kind}-section`} aria-label={title}>
      <h2>{title}</h2>
      <div className="sidebar-list">
        {items.map((item) => (
          <div className="sidebar-list-item" key={item.id}>
            <input
              className="sidebar-list-label"
              value={item.label}
              onChange={(event) => onUpdate(item.id, 'label', event.target.value)}
              aria-label={t('listLabel', { name: item.label })}
            />
            {isLink(item) ? (
              <input
                className="sidebar-list-value sidebar-link-url"
                type="url"
                value={item.url}
                onChange={(event) => onUpdate(item.id, 'url', event.target.value)}
                aria-label={t('linkUrl', { name: item.label })}
              />
            ) : (
              <textarea
                className="sidebar-list-value"
                value={item.detail}
                rows={1}
                onChange={(event) => onUpdate(item.id, 'detail', event.target.value)}
                aria-label={t('listDetail', { name: item.label })}
              />
            )}
            <button
              type="button"
              className="sidebar-list-delete"
              onClick={() => onDelete(item.id)}
              aria-label={t('deleteListItem', { name: item.label })}
              title={t('delete')}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <button type="button" className="sidebar-list-add" onClick={onAdd}>
        + {kind === 'links' ? t('addLink') : t('addDetail')}
      </button>
    </section>
  )
}

export default SidebarListSection

import { useI18n } from '../i18n-context'
import type { Locale } from '../i18n-data'
import type { CVAccent, CVData, CVFont, CVScale } from '../App'

interface SideBarProps {
  isSaving: boolean
    canUndo: boolean
    canRedo: boolean
    theme: 'light' | 'dark'
    locale: Locale
    accent?: CVAccent
    font?: CVFont
    scale?: CVScale
    visibility?: CVData['visibility']
    onUndo: () => void
    onRedo: () => void
    onToggleTheme: () => void
    onLocaleChange: (locale: Locale) => void
    onAccentChange?: (accent: CVAccent) => void
    onFontChange?: (font: CVFont) => void
    onScaleChange?: (scale: CVScale) => void
    onToggleBlockVisibility?: (block: 'personal' | 'skills' | 'links' | 'facts') => void
  onReset: () => void
  onPrivacy?: () => void
  onErase?: () => void
  onLinkedInImport?: () => void
}

const SideBar = ({
    isSaving,
    canUndo,
    canRedo,
    theme,
    locale,
    accent = 'slate',
    font = 'sans',
    scale = '100',
    visibility,
    onUndo,
    onRedo,
    onToggleTheme,
    onLocaleChange,
    onAccentChange = () => {},
    onFontChange = () => {},
    onScaleChange = () => {},
    onToggleBlockVisibility = () => {},
    onReset,
    onPrivacy = () => {},
    onErase = () => {},
    onLinkedInImport = () => {},
}: SideBarProps) => {
    const { t } = useI18n()
    return (
        <aside className="sidebar frame-container" aria-label="Editor actions">
            <h1>{t('appTitle')}</h1>
            
            <div className="sidebar-status">
                {isSaving && (
                    <output className="saving-status">
                        <span className="saving-dot">●</span>
                        {` ${t('saving')}`}
                    </output>
                )}
                {!isSaving && (
                    <output className="saved-status">
                        {`✓ ${t('saved')}`}
                    </output>
                )}
            </div>

            <div className="sidebar-actions">
                <div className="sidebar-preferences">
                    <button onClick={onToggleTheme} className="button-secondary theme-button" type="button">
                        <span aria-hidden="true">{theme === 'light' ? '☾' : '☀'}</span>
                        {theme === 'light' ? t('darkMode') : t('lightMode')}
                    </button>
                    <label className="sidebar-select-field">
                        <span>{t('language')}</span>
                        <select
                            className="sidebar-select"
                            value={locale}
                            onChange={(event) => onLocaleChange(event.target.value as Locale)}
                        >
                            <option value="en">{t('english')}</option>
                            <option value="hu">{t('hungarian')}</option>
                        </select>
                    </label>
                </div>
                <div className="history-actions" aria-label={t('historyActions')}>
                    <button onClick={onUndo} className="button-secondary" disabled={!canUndo}>
                        {t('undo')}
                    </button>
                    <button onClick={onRedo} className="button-secondary" disabled={!canRedo}>
                        {t('redo')}
                    </button>
                </div>
                <button 
                    onClick={() => globalThis.print()} 
                    className="button-print" 
                    title={t('printCvTitle')}
                >
                    {`▣ ${t('printCv')}`}
                </button>
                <button type="button" className="button-linkedin" onClick={onLinkedInImport}>
                    {t('linkedInImport')}
                </button>
                <button onClick={onReset} className="button-reset" title={t('resetAllTitleAttr')}>
                    {t('resetAll')}
                </button>
                <button type="button" className="button-security" onClick={onPrivacy}>
                    {t('safeUse')}
                </button>
                <button type="button" className="button-erase" onClick={onErase}>
                    {t('finishedErase')}
                </button>
                <div className="sidebar-settings">
                    <fieldset className="sidebar-blocks">
                        <legend>{t('visibleBlocks')}</legend>
                        {(['personal', 'skills', 'links', 'facts'] as const).map((block) => (
                            <label key={block}>
                                <input
                                    type="checkbox"
                                    checked={visibility?.[block] !== false}
                                    onChange={() => onToggleBlockVisibility(block)}
                                />
                                <span>{t(block === 'facts' ? 'additionalDetails' : block)}</span>
                            </label>
                        ))}
                    </fieldset>
                    <div className="palette-control" aria-label={t('colorPalette')}>
                        {(['blue', 'slate', 'green', 'plum', 'sky', 'charcoal', 'teal', 'violet'] as CVAccent[]).map((color) => (
                            <button
                                key={color}
                                type="button"
                                className={`palette-swatch${accent === color ? ' selected' : ''}`}
                                data-accent={color}
                                onClick={() => onAccentChange(color)}
                                aria-label={`${t('color')}: ${color}`}
                                aria-pressed={accent === color}
                            />
                        ))}
                    </div>
                    <label className="sidebar-select-field">
                        <span>{t('font')}</span>
                        <select
                            className="sidebar-select"
                            value={font}
                            onChange={(event) => onFontChange(event.target.value as CVFont)}
                        >
                            <option value="sans">{t('sansFont')}</option>
                            <option value="serif">{t('serifFont')}</option>
                            <option value="mono">{t('monoFont')}</option>
                        </select>
                    </label>
                    <label className="sidebar-select-field">
                        <span>{t('zoom')}</span>
                        <select
                            className="sidebar-select"
                            value={scale}
                            onChange={(event) => onScaleChange(event.target.value as CVScale)}
                        >
                            <option value="90">90%</option>
                            <option value="100">100%</option>
                            <option value="110">110%</option>
                        </select>
                    </label>
                </div>
            </div>
        </aside>
    )
}

export default SideBar
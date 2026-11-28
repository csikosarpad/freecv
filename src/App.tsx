import './App.css'

import { useEffect, useState } from 'react'
import SideBar from './components/SideBar.tsx'
import LinkedInImportDialog, { type LinkedInImportCandidate } from './components/LinkedInImportDialog.tsx'
import CVEditor from './components/CVEditor.tsx'
import { useLocalStorage, removeFromLocalStorage } from './hooks/useLocalStorage.ts'
import { useHistoryState } from './hooks/useHistoryState.ts'
import { I18nProvider } from './i18n.tsx'
import { getTranslations, type Locale } from './i18n-data'

export type CVHeaderData = {
  name: string
  title: string
}

export type CVPersonalData = {
  phone: string
  email: string
}

export type CVSkill = {
  id: string
  name: string
  progress: number
}

export type CVLink = {
  id: string
  label: string
  url: string
}

export type CVFact = {
  id: string
  label: string
  detail: string
}

export type CVSection = {
  id: string
  title: string
  body: string
  locked?: boolean
}

export type CVData = {
  header: CVHeaderData
  personal: CVPersonalData
  skills: CVSkill[]
  links?: CVLink[]
  facts?: CVFact[]
  sections: CVSection[]
  visibility?: {
    personal?: boolean
    skills?: boolean
    links?: boolean
    facts?: boolean
  }
}

type Theme = 'light' | 'dark'
export type CVAccent = 'blue' | 'slate' | 'green' | 'plum' | 'sky' | 'charcoal' | 'teal' | 'violet'
export type CVFont = 'sans' | 'serif' | 'mono'
export type CVScale = '90' | '100' | '110'

const initialCVData: CVData = {
  header: {
    name: 'Arpad Csikos',
    title: 'Senior UI Developer',
  },
  personal: {
    phone: '+36302807143',
    email: 'arpad.csikos@gmail.com',
  },
  skills: [
    { id: 'react', name: 'React.js', progress: 80 },
    { id: 'js', name: 'JavaScript, Ecmascript', progress: 80 },
    { id: 'ts', name: 'TypeScript', progress: 80 },
    { id: 'css', name: 'CSS, Sass', progress: 80 },
  ],
  links: [
    { id: 'linkedin', label: 'LinkedIn', url: 'https://www.linkedin.com/' },
  ],
  facts: [
    {
      id: 'applied-sciences',
      label: 'Applied Sciences',
      detail: 'Design patterns, Clean Code',
    },
    {
      id: 'digital-engagement',
      label: 'Digital Engagement',
      detail: 'UX Design, Web Performance',
    },
    {
      id: 'analysis-optimization',
      label: 'Analysis and Optimization',
      detail: '',
    },
  ],
  sections: [
    {
      id: 'summary',
      title: 'Summary',
      body:
        'Web UI developer with over 15 years of experience, passionate about creating intuitive, user-friendly websites and applications.',
    },
    {
      id: 'experience',
      title: 'Experience',
      body:
        'Senior UI Developer delivering React and TypeScript solutions, collaborating in agile teams, and improving product quality through maintainable frontend architecture.',
    },
    {
      id: 'projects',
      title: 'Projects',
      body:
        'Built admin dashboards, design system components, and internal tooling with a focus on performance and accessibility.',
    },
  ],
}

const emptyCVData: CVData = {
  header: { name: '', title: '' },
  personal: { phone: '', email: '' },
  skills: [],
  links: [],
  facts: [],
  sections: [],
  visibility: {
    personal: true,
    skills: true,
    links: true,
    facts: true,
  },
}

function App() {
  const [storedCvData, setStoredCvData, isSaving, clearStoredCvData] = useLocalStorage<CVData>('cv-data', initialCVData)
  const [theme, setTheme, , clearStoredTheme] = useLocalStorage<Theme>('cv-theme', 'light')
  const [locale, setLocale, , clearStoredLocale] = useLocalStorage<Locale>('cv-locale', 'en')
  const [accent, setAccent, , clearStoredAccent] = useLocalStorage<CVAccent>('cv-accent', 'slate')
  const [font, setFont, , clearStoredFont] = useLocalStorage<CVFont>('cv-font', 'sans')
  const [scale, setScale, , clearStoredScale] = useLocalStorage<CVScale>('cv-scale', '100')
  const {
    value: cvData,
    setValue: setCVData,
    undo,
    redo,
    clearHistory,
    canUndo,
    canRedo,
  } = useHistoryState(storedCvData, setStoredCvData)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false)
  const [showEraseConfirm, setShowEraseConfirm] = useState(false)
  const [showLinkedInImport, setShowLinkedInImport] = useState(false)
  const [linkedInCandidate, setLinkedInCandidate] = useState<LinkedInImportCandidate | null>(null)
  const [linkedInLoadError, setLinkedInLoadError] = useState('')
  const messages = getTranslations(locale)

  useEffect(() => {
    document.body.dataset.theme = theme
    document.body.dataset.cvAccent = accent
    document.body.dataset.cvFont = font
    document.body.dataset.cvScale = scale

    return () => {
      delete document.body.dataset.theme
      delete document.body.dataset.cvAccent
      delete document.body.dataset.cvFont
      delete document.body.dataset.cvScale
    }
  }, [theme, accent, font, scale])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const importId = params.get('linkedinImport')
    const importError = params.get('linkedinImportError')

    if (importError) {
      setLinkedInLoadError(
        importError === 'user_cancelled_authorize' || importError === 'user_cancelled_login'
          ? 'LinkedIn authorization was cancelled.'
          : importError === 'invalid_scope_error'
            ? 'LinkedIn rejected the data-portability permission. Add and approve the Member Data Portability (Member) product in the LinkedIn developer app.'
            : 'LinkedIn import could not be completed.',
      )
      setShowLinkedInImport(true)
    } else if (importId) {
      fetch(`${import.meta.env.BASE_URL}api/linkedin/import/${encodeURIComponent(importId)}`)
        .then(async (response) => {
          if (!response.ok) throw new Error('expired')
          const result = await response.json() as { candidate: LinkedInImportCandidate }
          setLinkedInCandidate(result.candidate)
          setShowLinkedInImport(true)
        })
        .catch(() => {
          setLinkedInLoadError('The LinkedIn import preview expired. Start the import again.')
          setShowLinkedInImport(true)
        })
    }

    if (importId || importError) {
      const nextUrl = `${window.location.pathname}${window.location.hash}`
      window.history.replaceState({}, '', nextUrl)
    }
  }, [])

  const handleReset = () => {
    removeFromLocalStorage('cv-data')
    setCVData(initialCVData)
    clearHistory()
    setShowResetConfirm(false)
  }

  const toggleTheme = () => {
    setTheme((currentTheme) => (currentTheme === 'light' ? 'dark' : 'light'))
  }

  const handleEraseAll = () => {
    clearHistory()
    clearStoredCvData(emptyCVData)
    clearStoredTheme('light')
    clearStoredLocale('en')
    clearStoredAccent('slate')
    clearStoredFont('sans')
    clearStoredScale('100')
    setShowEraseConfirm(false)
  }

  return (
    <I18nProvider locale={locale}>
      <div className="main-container">
        <SideBar
          isSaving={isSaving}
          canUndo={canUndo}
          canRedo={canRedo}
          theme={theme}
          locale={locale}
          accent={accent}
          font={font}
          scale={scale}
          visibility={cvData.visibility}
          onUndo={undo}
          onRedo={redo}
          onToggleTheme={toggleTheme}
          onLocaleChange={setLocale}
          onAccentChange={setAccent}
          onFontChange={setFont}
          onScaleChange={setScale}
          onReset={() => setShowResetConfirm(true)}
          onPrivacy={() => setShowPrivacyInfo(true)}
          onErase={() => setShowEraseConfirm(true)}
          onLinkedInImport={() => {
            setLinkedInCandidate(null)
            setLinkedInLoadError('')
            setShowLinkedInImport(true)
          }}
          onToggleBlockVisibility={(block) => setCVData((prev) => ({
            ...prev,
            visibility: {
              ...prev.visibility,
              [block]: prev.visibility?.[block] === false,
            },
          }))}
        />
        {showResetConfirm && (
          <div className="reset-confirm-modal" role="alertdialog" aria-modal="true">
            <div className="modal-content">
              <h2>{messages.resetAllTitle}</h2>
              <p>{messages.resetAllDescription}</p>
              <div className="modal-actions">
                <button onClick={() => setShowResetConfirm(false)}>{messages.cancel}</button>
                <button onClick={handleReset} className="button-destructive">
                  {messages.resetAll}
                </button>
              </div>
            </div>
          </div>
        )}
        {showPrivacyInfo && (
          <div className="privacy-modal" role="dialog" aria-modal="true" aria-labelledby="privacy-title">
            <div className="modal-content">
              <h2 id="privacy-title">{messages.safeUseTitle}</h2>
              <ul className="privacy-list">
                <li>{messages.safeUseOwnDevice}</li>
                <li>{messages.safeUseSharedDevice}</li>
                <li>{messages.safeUseLocalStorage}</li>
                <li>{messages.safeUseEraseReminder}</li>
              </ul>
              <button className="button-secondary privacy-close" onClick={() => setShowPrivacyInfo(false)}>
                {messages.close}
              </button>
            </div>
          </div>
        )}
        {showEraseConfirm && (
          <div className="erase-confirm-modal" role="alertdialog" aria-modal="true">
            <div className="modal-content">
              <h2>{messages.eraseAllTitle}</h2>
              <p>{messages.eraseAllDescription}</p>
              <div className="modal-actions">
                <button onClick={() => setShowEraseConfirm(false)}>{messages.cancel}</button>
                <button className="button-destructive" onClick={handleEraseAll}>
                  {messages.eraseAll}
                </button>
              </div>
            </div>
          </div>
        )}
        {showLinkedInImport && (
          <LinkedInImportDialog
            candidate={linkedInCandidate}
            loadError={linkedInLoadError}
            onClose={() => {
              setShowLinkedInImport(false)
              setLinkedInCandidate(null)
              setLinkedInLoadError('')
            }}
            onImport={(candidate, selectedIds) => {
              setCVData((prev) => {
                const selectedSkills = candidate.skills.filter((skill) => selectedIds.has(`skill:${skill.id}`))
                const selectedLinks = candidate.links.filter((link) => selectedIds.has(`link:${link.id}`))
                const selectedSections = candidate.sections.filter((section) => selectedIds.has(`section:${section.id}`))
                const existingSkillNames = new Set(prev.skills.map((skill) => skill.name.toLocaleLowerCase()))
                const existingUrls = new Set((prev.links ?? []).map((link) => link.url))

                return {
                  ...prev,
                  header: selectedIds.has('header')
                    ? {
                        name: candidate.header.name || prev.header.name,
                        title: candidate.header.title || prev.header.title,
                      }
                    : prev.header,
                  skills: [
                    ...prev.skills,
                    ...selectedSkills.filter((skill) => !existingSkillNames.has(skill.name.toLocaleLowerCase())),
                  ],
                  links: [
                    ...(prev.links ?? []),
                    ...selectedLinks.filter((link) => !existingUrls.has(link.url)),
                  ],
                  sections: [...prev.sections, ...selectedSections],
                }
              })
              setShowLinkedInImport(false)
              setLinkedInCandidate(null)
            }}
          />
        )}
        <CVEditor cvData={cvData} setCVData={setCVData} isSaving={isSaving} />
      </div>
    </I18nProvider>
  )
}

export default App

const LINKEDIN_API_ORIGIN = 'https://api.linkedin.com'
const DEFAULT_DOMAINS = [
  'PROFILE',
  'POSITIONS',
  'EDUCATION',
  'SKILLS',
  'PROJECTS',
  'CERTIFICATIONS',
  'COURSES',
  'LANGUAGES',
  'PUBLICATIONS',
  'ORGANIZATIONS',
  'HONORS',
  'VOLUNTEERING_EXPERIENCES',
]

const text = (value) => (typeof value === 'string' ? value.trim() : '')

const first = (record, keys) => {
  for (const key of keys) {
    const value = text(record[key])
    if (value) return value
  }
  return ''
}

const escapeHtml = (value) => text(value)
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#039;')

const dateRange = (record) => {
  const start = first(record, ['Started On', 'Start Date', 'From Date', 'Start Month Year'])
  const end = first(record, ['Finished On', 'End Date', 'To Date', 'End Month Year', 'End'])
  return [start, end].filter(Boolean).join(' – ') || ''
}

const list = (snapshots, domain) => {
  return snapshots
    .filter((item) => item.snapshotDomain === domain)
    .flatMap((item) => Array.isArray(item.snapshotData) ? item.snapshotData : [])
    .filter((item) => item && typeof item === 'object')
}

const createSection = (title, records, render) => {
  const entries = records.map(render).filter(Boolean)
  return entries.length ? { id: `${title.toLowerCase().replaceAll(' ', '-')}-${Date.now()}`, title, body: entries.join('') } : null
}

export const normalizeLinkedInSnapshots = (snapshots) => {
  const safeSnapshots = Array.isArray(snapshots) ? snapshots : []
  const profile = list(safeSnapshots, 'PROFILE')[0] ?? {}
  const sections = []
  const warnings = []

  const name = [first(profile, ['First Name', 'Given Name']), first(profile, ['Last Name', 'Family Name'])]
    .filter(Boolean)
    .join(' ')
  const title = first(profile, ['Headline', 'Localized Headline'])
  const summary = first(profile, ['Summary', 'Description'])

  if (summary) {
    sections.push({
      id: `linkedin-summary-${Date.now()}`,
      title: 'Summary',
      body: `<p>${escapeHtml(summary).replaceAll('\n', '<br>')}</p>`,
    })
  }

  const experience = createSection(
    'Experience',
    list(safeSnapshots, 'POSITIONS'),
    (record) => {
      const role = first(record, ['Title', 'Position', 'Role'])
      const company = first(record, ['Company Name', 'Company', 'Organization Name'])
      const location = first(record, ['Location'])
      const description = first(record, ['Description'])
      if (!role && !company) return ''
      const heading = `<strong>${escapeHtml(role || company)}</strong>${role && company ? `, ${escapeHtml(company)}` : ''}`
      const meta = [dateRange(record), location].filter(Boolean).join(' · ')
      return `<p>${heading}${meta ? `<br><em>${escapeHtml(meta)}</em>` : ''}${description ? `<br>${escapeHtml(description).replaceAll('\n', '<br>')}` : ''}</p>`
    },
  )
  if (experience) sections.push(experience)

  const simpleSections = [
    ['Education', 'EDUCATION', ['Degree Name', 'Degree', 'School Name', 'School', 'Field of Study']],
    ['Projects', 'PROJECTS', ['Title', 'Name', 'Project Name']],
    ['Certifications', 'CERTIFICATIONS', ['Name', 'Title', 'Certification Name']],
    ['Publications', 'PUBLICATIONS', ['Name', 'Title', 'Publication Title']],
    ['Courses', 'COURSES', ['Name', 'Title', 'Course Name']],
    ['Organizations', 'ORGANIZATIONS', ['Name', 'Organization Name']],
    ['Honors', 'HONORS', ['Title', 'Name']],
    ['Volunteering', 'VOLUNTEERING_EXPERIENCES', ['Role', 'Title', 'Organization Name']],
  ]

  for (const [sectionTitle, domain, keys] of simpleSections) {
    const section = createSection(
      sectionTitle,
      list(safeSnapshots, domain),
      (record) => {
        const label = first(record, keys)
        const description = first(record, ['Description', 'Activities and Societies', 'Field Of Study', 'Field of Study'])
        if (!label && !description) return ''
        const meta = dateRange(record)
        return `<p><strong>${escapeHtml(label)}</strong>${meta ? `<br><em>${escapeHtml(meta)}</em>` : ''}${description ? `<br>${escapeHtml(description).replaceAll('\n', '<br>')}` : ''}</p>`
      },
    )
    if (section) sections.push(section)
  }

  const languages = list(safeSnapshots, 'LANGUAGES')
    .map((record) => [first(record, ['Name', 'Language']), first(record, ['Proficiency'])].filter(Boolean).join(': '))
    .filter(Boolean)
  if (languages.length) {
    sections.push({
      id: `linkedin-languages-${Date.now()}`,
      title: 'Languages',
      body: `<ul>${languages.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`,
    })
  }

  const skills = list(safeSnapshots, 'SKILLS')
    .map((record) => first(record, ['Name', 'Skill Name', 'Skill']))
    .filter(Boolean)

  const rawWebsite = first(profile, ['Websites', 'Website'])
  const links = rawWebsite
    .split(/[\s,;]+/)
    .filter((value) => /^https?:\/\//i.test(value))
    .map((url, index) => ({ id: `linkedin-link-${index}-${Date.now()}`, label: index ? `Website ${index + 1}` : 'LinkedIn profile', url }))

  if (!name && !sections.length && !skills.length) {
    warnings.push('LinkedIn returned no CV-compatible profile fields. The snapshot may still be preparing; try again later.')
  }
  if (skills.length === 0) warnings.push('No skill entries were available in the selected LinkedIn snapshot.')

  return {
    source: 'linkedin',
    header: { name, title },
    personal: { phone: '', email: '' },
    skills: [...new Set(skills)].map((skill, index) => ({
      id: `linkedin-skill-${index}-${Date.now()}`,
      name: skill,
      progress: 50,
    })),
    links,
    facts: [],
    sections,
    warnings,
  }
}

const readSnapshotDomain = async (token, domain) => {
  const elements = []
  let href = `/rest/memberSnapshotData?q=criteria&domain=${encodeURIComponent(domain)}&count=50`

  for (let page = 0; page < 25 && href; page += 1) {
    const response = await fetch(new URL(href, LINKEDIN_API_ORIGIN), {
      headers: {
        Authorization: `Bearer ${token}`,
        'Linkedin-Version': '202312',
        Accept: 'application/json',
      },
    })

    if (response.status === 404 || response.status === 422) break
    if (!response.ok) {
      const error = new Error(`LinkedIn ${domain} request failed with ${response.status}`)
      error.status = response.status
      throw error
    }

    const body = await response.json()
    if (Array.isArray(body.elements)) elements.push(...body.elements)
    href = body.paging?.links?.find((link) => link.rel === 'next')?.href ?? ''
  }

  return elements
}

export const fetchLinkedInCandidate = async (token) => {
  const snapshots = []
  const warnings = []

  for (const domain of DEFAULT_DOMAINS) {
    try {
      snapshots.push(...await readSnapshotDomain(token, domain))
    } catch (error) {
      if (error.status === 429 || error.status === 503) throw error
      warnings.push(`${domain}: LinkedIn returned ${error.status ?? 'an unknown error'}.`)
    }
  }

  const candidate = normalizeLinkedInSnapshots(snapshots)
  candidate.warnings.push(...warnings)
  candidate.status = candidate.header.name || candidate.header.title
    || candidate.skills.length || candidate.links.length || candidate.sections.length
    ? 'ready'
    : 'pending'
  return candidate
}

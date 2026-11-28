import { describe, expect, it } from 'vitest'

import { normalizeLinkedInSnapshots } from './linkedin.mjs'

describe('normalizeLinkedInSnapshots', () => {
  it('maps profile, skill, position, and education domains into a CV preview', () => {
    const candidate = normalizeLinkedInSnapshots([
      {
        snapshotDomain: 'PROFILE',
        snapshotData: [{
          'First Name': 'Árpád',
          'Last Name': 'Csikós',
          Headline: 'Senior UI Developer',
          Websites: 'https://www.linkedin.com/in/csikosarpad/',
        }],
      },
      {
        snapshotDomain: 'SKILLS',
        snapshotData: [{ Name: 'TypeScript' }, { Name: 'React' }],
      },
      {
        snapshotDomain: 'POSITIONS',
        snapshotData: [{
          Title: 'Senior UI Developer',
          'Company Name': 'Example Ltd.',
          'Start Date': '2020',
          Description: 'Built accessible interfaces',
        }],
      },
      {
        snapshotDomain: 'EDUCATION',
        snapshotData: [{
          'Degree Name': 'Computer Science',
          'School Name': 'Example University',
        }],
      },
    ])

    expect(candidate.header).toEqual({ name: 'Árpád Csikós', title: 'Senior UI Developer' })
    expect(candidate.skills.map((skill) => skill.name)).toEqual(['TypeScript', 'React'])
    expect(candidate.links).toHaveLength(1)
    expect(candidate.sections.map((section) => section.title)).toEqual(['Experience', 'Education'])
  })

  it('escapes imported text so it cannot inject arbitrary HTML', () => {
    const candidate = normalizeLinkedInSnapshots([
      {
        snapshotDomain: 'POSITIONS',
        snapshotData: [{
          Title: '<img src=x onerror=alert(1)>',
          'Company Name': '<script>alert(1)</script>',
          Description: '<b>not markup</b>',
        }],
      },
    ])

    const body = candidate.sections[0].body
    expect(body).toContain('&lt;img')
    expect(body).toContain('&lt;script&gt;')
    expect(body).not.toContain('<script>')
  })
})

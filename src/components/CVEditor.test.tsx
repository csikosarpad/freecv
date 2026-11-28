import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import CVEditor from './CVEditor'
import type { CVData } from '../App'

const mockCVData: CVData = {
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
  ],
  sections: [
    {
      id: 'summary',
      title: 'Summary',
      body: 'Web UI developer with over 15 years of experience',
    },
    {
      id: 'projects',
      title: 'Projects',
      body: 'Built admin dashboards and design system components',
    },
  ],
}

describe('CVEditor', () => {
  it('renders base CV content', () => {
    render(
      <CVEditor 
        cvData={mockCVData} 
        setCVData={() => {}} 
        isSaving={false}
      />
    )

    expect(screen.getByRole('heading', { name: /arpad csikos/i })).toBeInTheDocument()
    expect(screen.getByText(/personal/i)).toBeInTheDocument()
    expect(screen.getByText(/skills/i)).toBeInTheDocument()
  })

  it('renders all CV sections', () => {
    render(
      <CVEditor 
        cvData={mockCVData} 
        setCVData={() => {}} 
        isSaving={false}
      />
    )

    expect(screen.getByDisplayValue('Summary')).toBeInTheDocument()
    expect(screen.getByDisplayValue('Projects')).toBeInTheDocument()
  })

  it('displays header with correct name and title', () => {
    render(
      <CVEditor 
        cvData={mockCVData} 
        setCVData={() => {}} 
        isSaving={false}
      />
    )

    const nameHeading = screen.getByRole('heading', { level: 2, name: /arpad csikos/i })
    expect(nameHeading).toBeInTheDocument()

    const titleHeading = screen.getByRole('heading', { level: 3, name: /senior ui developer/i })
    expect(titleHeading).toBeInTheDocument()
  })

  it('renders section formatting controls and rich content', () => {
    render(
      <CVEditor
        cvData={{
          ...mockCVData,
          sections: [{
            id: 'formatted',
            title: 'Experience',
            body: '<strong>Frontend</strong><ul><li>React</li></ul>',
          }],
        }}
        setCVData={() => {}}
        isSaving={false}
      />
    )

    expect(screen.getByRole('toolbar', { name: /text formatting/i })).toBeInTheDocument()
    expect(screen.getByText('Frontend').tagName).toBe('STRONG')
    expect(screen.getByText('React').tagName).toBe('LI')
  })

  it('updates rich text section content', async () => {
    const user = userEvent.setup()
    const setCVData = vi.fn()

    render(
      <CVEditor
        cvData={mockCVData}
        setCVData={setCVData}
        isSaving={false}
      />,
    )

    const editor = screen.getAllByRole('textbox', { name: 'Section body' })[0]
    await user.click(editor)
    editor.innerHTML = 'Updated <strong>content</strong>'
    editor.dispatchEvent(new InputEvent('input', { bubbles: true }))

    expect(setCVData).toHaveBeenCalled()
  })

  it('renders editable links and additional details for older CV data', async () => {
    const user = userEvent.setup()
    const setCVData = vi.fn()

    render(
      <CVEditor
        cvData={mockCVData}
        setCVData={setCVData}
        isSaving={false}
      />,
    )

    expect(screen.getByRole('region', { name: 'Links' })).toBeInTheDocument()
    expect(screen.getByRole('region', { name: 'Applied Knowledge' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /add link/i }))
    await user.click(screen.getByRole('button', { name: /add item/i }))

    expect(setCVData).toHaveBeenCalledTimes(2)
  })

  it('hides disabled sidebar blocks without deleting their data', () => {
    render(
      <CVEditor
        cvData={{
          ...mockCVData,
          links: [{ id: 'linkedin', label: 'LinkedIn', url: 'https://linkedin.com' }],
          facts: [{ id: 'fact', label: 'Applied Sciences', detail: 'Clean Code' }],
          visibility: {
            personal: false,
            skills: false,
            links: false,
            facts: false,
          },
        }}
        setCVData={() => {}}
        isSaving={false}
      />,
    )

    expect(screen.queryByText('Personal')).not.toBeInTheDocument()
    expect(screen.queryByText('Skills')).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Links' })).not.toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Applied Knowledge' })).not.toBeInTheDocument()
  })
})

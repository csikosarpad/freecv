import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { useI18n } from '../i18n-context'

interface RichTextEditorProps {
  id: string
  className?: string
  value: string
  readOnly: boolean
  onChange: (value: string) => void
}

const ALLOWED_TAGS = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'BR', 'UL', 'OL', 'LI', 'DIV', 'P'])

const sanitizeHtml = (html: string) => {
  const container = document.createElement('div')
  container.innerHTML = html

  const visit = (node: Node) => {
    for (const child of Array.from(node.childNodes)) {
      if (!(child instanceof HTMLElement)) {
        continue
      }

      visit(child)

      if (!ALLOWED_TAGS.has(child.tagName)) {
        child.replaceWith(...Array.from(child.childNodes))
        continue
      }

      for (const attribute of Array.from(child.attributes)) {
        child.removeAttribute(attribute.name)
      }
    }
  }

  visit(container)
  return container.innerHTML
}

const RichTextEditor = forwardRef<HTMLElement, RichTextEditorProps>(
  ({ id, className, value, readOnly, onChange }, forwardedRef) => {
    const editorRef = useRef<HTMLDivElement>(null)
    const { t } = useI18n()

    useImperativeHandle(forwardedRef, () => editorRef.current as HTMLDivElement)

    useEffect(() => {
      const editor = editorRef.current
      const sanitizedValue = sanitizeHtml(value)

      if (editor && editor.innerHTML !== sanitizedValue) {
        editor.innerHTML = sanitizedValue
      }
    }, [value])

    const applyCommand = (command: 'bold' | 'italic' | 'underline' | 'insertUnorderedList' | 'insertOrderedList') => {
      editorRef.current?.focus()
      document.execCommand(command)
      onChange(sanitizeHtml(editorRef.current?.innerHTML ?? ''))
    }

    return (
      <div className={`rich-text-field${readOnly ? ' read-only' : ''}`}>
        {!readOnly && (
          <div className="rich-text-toolbar" role="toolbar" aria-label={t('textFormatting')}>
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => applyCommand('bold')} aria-label={t('bold')}>
              <strong>B</strong>
            </button>
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => applyCommand('italic')} aria-label={t('italic')}>
              <em>I</em>
            </button>
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => applyCommand('underline')} aria-label={t('underline')}>
              <u>U</u>
            </button>
            <span className="toolbar-separator" aria-hidden="true" />
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => applyCommand('insertUnorderedList')} aria-label={t('bulletedList')}>
              •
            </button>
            <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => applyCommand('insertOrderedList')} aria-label={t('numberedList')}>
              1.
            </button>
          </div>
        )}
        <div
          id={id}
          ref={editorRef}
          className={className}
          role="textbox"
          aria-label={t('sectionBody')}
          aria-multiline="true"
          contentEditable={!readOnly}
          suppressContentEditableWarning
          onInput={(event) => onChange(sanitizeHtml(event.currentTarget.innerHTML))}
          onPaste={(event) => {
            event.preventDefault()
            document.execCommand('insertText', false, event.clipboardData.getData('text/plain'))
          }}
        />
      </div>
    )
  },
)

RichTextEditor.displayName = 'RichTextEditor'

export default RichTextEditor

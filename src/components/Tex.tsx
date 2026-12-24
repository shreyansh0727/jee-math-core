import katex from 'katex'
import 'katex/dist/katex.min.css'

type TexProps = {
  tex: string
  block?: boolean
  className?: string
}

export function Tex({ tex, block = false, className = '' }: TexProps) {
  let html = ''
  try {
    html = katex.renderToString(tex, {
      displayMode: block,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'htmlAndMathml',
    })
  } catch {
    html = tex
  }
  return (
    <span
      className={`tex ${block ? 'tex-block' : ''} ${className}`.trim()}
      // Static, bundled strings only — never user input.
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

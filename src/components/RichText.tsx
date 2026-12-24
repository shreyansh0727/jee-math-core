import { Tex } from './Tex'

export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const parts = text.split('$')
  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (!part) return null
        if (index % 2 === 1) return <Tex key={index} tex={part} />
        return <span key={index}>{part}</span>
      })}
    </span>
  )
}

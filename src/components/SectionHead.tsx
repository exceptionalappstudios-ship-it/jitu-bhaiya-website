import type { ReactNode } from 'react'
import Rise from './Rise'
import Star from './Star'

/** Kicker tag, section headline and optional lead paragraph, used at the top of every section. */
export default function SectionHead({
  kicker,
  title,
  children,
  center,
  id,
}: {
  kicker: string
  title: ReactNode
  children?: ReactNode
  center?: boolean
  id?: string
}) {
  return (
    <Rise className={`head ${center ? 'head--center' : ''}`}>
      <p className="kicker">
        <Star className="kicker__star" />
        <span>{kicker}</span>
      </p>
      <h2 className="h2" id={id}>
        {title}
      </h2>
      {children && <p className="lead">{children}</p>}
    </Rise>
  )
}

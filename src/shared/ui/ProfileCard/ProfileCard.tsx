import { Fragment, type ReactNode } from 'react'
import { DetailCard } from '../DetailCard/DetailCard'
import { PersonAvatar } from '../PersonAvatar/PersonAvatar'
import './profile-card.css'

export function ProfileCard({ title, name, subtitle, image, facts, children }: {
  title: string
  name: string
  subtitle?: string
  image?: string
  facts: { label: string; value: ReactNode }[]
  children?: ReactNode
}) {
  return <DetailCard title={title}>
    <div className="profileCardIdentity">
      <PersonAvatar name={name} src={image} size={64} />
      <div><h3>{name}</h3>{subtitle && <p>{subtitle}</p>}</div>
    </div>
    <dl className="profileCardFacts">
      {facts.map(({ label, value }) => <Fragment key={label}><dt>{label}</dt><dd>{value}</dd></Fragment>)}
    </dl>
    {children}
  </DetailCard>
}

import { Clock3, MapPin, Phone, Store } from 'lucide-react'
import { shopProfile, type IdentityShop } from '../../domain/identity-access'
import { DetailCard, PhoneLink } from '../../shared/ui'

export function ShopAbout({ shop, administrators }: { shop: IdentityShop; administrators: string[] }) {
  const { province, city, commune, address, phone, email, hours } = shopProfile(shop)

  return <DetailCard title="Informations du shop">
    <div className="shopAboutGrid">
      <section className="shopAboutTile">
        <span className="shopAboutIcon shopAboutIcon--orange"><Store size={19} aria-hidden="true" /></span>
        <div>
          <h3>Identification</h3>
          <dl>
            <dt>Nom du shop</dt><dd>{shop.name}</dd>
            <dt>ID du shop</dt><dd>{shop.id}</dd>
            <dt>Code</dt><dd>{shop.code || 'Non renseigné'}</dd>
            <dt>État</dt><dd>{shop.active ? 'Actif' : 'Inactif'}</dd>
            <dt>{administrators.length > 1 ? 'Administrateurs' : 'Administrateur'}</dt>
            <dd>{administrators.join(', ') || 'Aucun administrateur attribué'}</dd>
          </dl>
        </div>
      </section>
      <section className="shopAboutTile">
        <span className="shopAboutIcon shopAboutIcon--purple"><MapPin size={19} aria-hidden="true" /></span>
        <div><h3>Localisation</h3><dl>
          <dt>Province</dt><dd>{province || 'Non renseignée'}</dd>
          <dt>Ville</dt><dd>{city || 'Non renseignée'}</dd>
          <dt>Commune</dt><dd>{commune || 'Non renseignée'}</dd>
          <dt>Adresse</dt><dd>{address || 'Non renseignée'}</dd>
        </dl></div>
      </section>
      <section className="shopAboutTile">
        <span className="shopAboutIcon shopAboutIcon--blue"><Phone size={19} aria-hidden="true" /></span>
        <div><h3>Coordonnées</h3><dl>
          <dt>Téléphone</dt><dd>{phone ? <PhoneLink phone={phone} /> : 'Non renseigné'}</dd>
          <dt>E-mail</dt><dd>{email ? <a href={`mailto:${email}`}>{email}</a> : 'Non renseigné'}</dd>
        </dl></div>
      </section>
      <section className="shopAboutTile">
        <span className="shopAboutIcon shopAboutIcon--green"><Clock3 size={19} aria-hidden="true" /></span>
        <div><h3>Horaires d’ouverture</h3><p>{hours || 'Non renseignés'}</p></div>
      </section>
    </div>
  </DetailCard>
}

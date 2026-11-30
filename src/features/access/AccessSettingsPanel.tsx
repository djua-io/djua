import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Building2, CheckCircle2, ClipboardCheck, KeyRound, LogOut, Mail, Plus, Search, ShieldCheck, Store, UserCheck, UsersRound, UserX } from 'lucide-react'
import { activatableRow, Button, DetailCard, PhoneLink, FilterTabs, Input, KpiCard, KpiGrid, PersonAvatar, Select, TableEmptyState } from '../../shared/ui'
import { canManageUsers, identityName, identityRoleLabels, userManagementError, visibleShops, visibleUsers, visibleWork, type IdentityUser, type IdentityWork } from '../../domain/identity-access'
import { assignWork, changeStatus, renewInvitation, signOut, type InvitationReceipt } from './access-repository'
import type { AccessDirectory } from '../../domain/identity-access'
import { organizationCreationPath, userCreationPath, type AccessSection } from './access-navigation'
import { InvitationPreview, MembershipEditor } from './AccessForms'
const workPath = (item: IdentityWork) => item.kind === 'commissioning' ? '/mise-en-service?dossier=' + encodeURIComponent(item.id) : '/interventions?ticket=' + encodeURIComponent(item.id)
const statusLabel = { active: 'Actif', invited: 'Invitation à transmettre', suspended: 'Suspendu' }
export function AccessSettingsPanel({ user, data, section, shopId, pageHeading }: {
 user: IdentityUser; data: AccessDirectory; section: AccessSection; shopId?: string
 pageHeading?: { title: string; description: string }
}) {
 const navigate = useNavigate()
 const [params, setParams] = useSearchParams()
 const [query, setQuery] = useState(''), [status, setStatus] = useState('all'), [roleFilter, setRoleFilter] = useState('all'), [target, setTarget] = useState<IdentityUser | null>(null), [receipts, setReceipts] = useState<InvitationReceipt[]>([]), [error, setError] = useState(''), [message, setMessage] = useState(''), [busy, setBusy] = useState(false)
 const platform = user.role === 'platform-admin'
 const manager = canManageUsers(user)
 const showAccessGuide = !shopId && !pageHeading
 const requestedOrganization = params.get('organization')
 const organizationId = platform
  ? data.organizations.find(item => item.id === requestedOrganization)?.id ?? data.organizations[0]?.id
  : user.organizationId
 const org = data.organizations.find(item => item.id === organizationId)
 const shops = visibleShops(user, data).filter(shop => shop.organizationId === organizationId), members = visibleUsers(user, data).filter(member => member.organizationId === organizationId), work = visibleWork(user, data), terms = query.toLocaleLowerCase('fr-FR')
 const chooseNav = () => { setQuery(''); setStatus('all'); setRoleFilter('all'); setError(''); setMessage('') }
 const feedback = (text: string) => { setMessage(text); setError(''); setTarget(null) }
 const action = async (run: () => void | Promise<void>) => { setBusy(true); setError(''); setMessage(''); try { await run() } catch (cause) { setError((cause as Error).message) } finally { setBusy(false) } }
 const shopFilter = shopId ?? params.get('shop')
 const membersInShop = shopFilter ? members.filter(member => member.shopIds.includes(shopFilter)) : members
 const memberCounts = { invited: 0, active: 0, suspended: 0 }
 for (const member of membersInShop) memberCounts[member.status]++
 const clearShop = () => {
  const next = new URLSearchParams(params)
  next.delete('shop')
  setParams(next)
 }
 const filteredMembers = membersInShop.filter(member => (status === 'all' || status === member.status) && (roleFilter === 'all' || roleFilter === member.role) && `${identityName(member)} ${member.email} ${member.phone}`.toLowerCase().includes(terms))
 const createUserButton = <Button disabled={!org?.active || Boolean(shopId && !shops.some(shop => shop.id === shopId && shop.active))} onClick={() => {
  const search = new URLSearchParams()
  if (platform && organizationId) search.set('organization', organizationId)
  if (shopFilter) search.set('shop', shopFilter)
  if (shopId) search.set('origine', 'shop')
  navigate({ pathname: userCreationPath, search: search.toString() })
 }}>
  <Plus size={18} />{shopId ? 'Ajouter un agent' : 'Créer un utilisateur'}
 </Button>
 return <>
  {pageHeading && <header className="workspaceHeading workspacePageHeader">
   <div><h1>{pageHeading.title}</h1><p>{pageHeading.description}</p></div>
   {manager && <div className="workspaceActions">{createUserButton}</div>}
  </header>}
  <div className="accessSettingsPanel">
  {section === 'organizations' && <div className="accessActions">
   <Button onClick={() => navigate(organizationCreationPath)}><Plus size={18} />Créer une organisation</Button>
  </div>}
  {section === 'access' && manager && !shopId && !pageHeading && <div className="accessActions">
   {platform && <label className="accessOrgSelector">Organisation
    <Select value={organizationId ?? ''} onChange={event => {
     setParams({ section: 'access', organization: event.target.value })
     chooseNav()
    }}>
     {data.organizations.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </Select>
   </label>}
   {createUserButton}
  </div>}
  {message && <p role="status" className="accessSuccess"><CheckCircle2 size={18} />{message}</p>}
  {error && <p role="alert" className="accessError">{error}</p>}
  {section === 'access' && shopId && <KpiGrid label="Indicateurs des agents">
   <KpiCard icon={UsersRound} tone="blue" label="Agents" value={membersInShop.length} description="Membres rattachés au shop" />
   <KpiCard icon={UserCheck} tone="green" label="Actifs" value={memberCounts.active} description="Comptes activés" />
   <KpiCard icon={Mail} tone="amber" label="Invitations" value={memberCounts.invited} description="Comptes en attente d’activation" />
   <KpiCard icon={UserX} tone="neutral" label="Suspendus" value={memberCounts.suspended} description="Accès suspendus" />
  </KpiGrid>}

 {section === 'organizations' && <><KpiGrid columns={3} label="Réseau des organisations"><KpiCard icon={Building2} label="Organisations" value={data.organizations.length} description="Espaces clients distincts" tone="orange" /><KpiCard icon={Store} label="Shops" value={data.shops.length} description="Points de vente du réseau" tone="blue" /><KpiCard icon={ShieldCheck} label="Administrateurs" value={data.users.filter(item => item.role === 'admin' && item.status !== 'suspended').length} description="Responsables d’organisation" tone="green" /></KpiGrid><DetailCard title="Espaces clients"><div className="accessTableScroll"><table className="accessTable"><thead><tr><th>Organisation</th><th>Administrateurs</th><th>Shops</th><th>État</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{data.organizations.map(item => <tr key={item.id} aria-label={`Gérer les accès de ${item.name}`} {...activatableRow(() => setParams({ section: 'access', organization: item.id }))}><td><b>{item.name}</b><small>Créée le {new Date(item.createdAt).toLocaleDateString('fr-FR')}</small></td><td>{data.users.filter(member => member.organizationId === item.id && member.role === 'admin').map(member => <small key={member.id}>{identityName(member)} · {statusLabel[member.status]}</small>)}</td><td>{data.shops.filter(shop => shop.organizationId === item.id).length}</td><td><span className="accessTag">Active</span></td><td><Button secondary onClick={() => { setParams({ section: 'access', organization: item.id }) }}>Gérer les accès<ArrowRight size={16} /></Button></td></tr>)}</tbody></table></div></DetailCard></>}
 {section === 'access' && <div className={showAccessGuide ? 'accessContentColumns' : undefined}><DetailCard title={`${shopId || pageHeading ? 'Agents' : 'Membres'} (${membersInShop.length})`} meta={shopId && manager ? createUserButton : undefined}><div className="accessTools">{shopFilter && !shopId && <Button secondary onClick={clearShop}>Tous les shops</Button>}<label className="accessSearch"><Search size={17} /><Input placeholder="Nom, e-mail ou téléphone…" aria-label="Rechercher un membre" value={query} onChange={e => setQuery(e.target.value)} /></label><Select aria-label="Filtrer par rôle" value={roleFilter} onChange={e => setRoleFilter(e.target.value)}><option value="all">Tous les rôles</option>{Object.entries(identityRoleLabels).filter(([id]) => id !== 'platform-admin').map(([id, label]) => <option key={id} value={id}>{label}</option>)}</Select></div><FilterTabs label="État des comptes" value={status} onChange={setStatus} options={[{ value: 'all', label: 'Tous', count: membersInShop.length }, ...(['invited', 'active', 'suspended'] as const).map(id => ({ value: id, label: statusLabel[id], count: memberCounts[id] }))]} />{filteredMembers.length ? <div className="accessTableScroll"><table className="accessTable"><thead><tr><th>Utilisateur</th><th>Rôle / Shops</th><th>État</th><th>Actions</th></tr></thead><tbody>{filteredMembers.map(member => { const manageable = !userManagementError(user, member); const canOpen = manageable && !busy && member.role !== 'admin'; return <tr key={member.id} {...(canOpen ? { 'aria-label': `Gérer les shops de ${identityName(member)}`, ...activatableRow(() => setTarget(member)) } : {})}><td><div className="accessPerson"><PersonAvatar name={identityName(member)} size={36} /><div><b>{identityName(member)}</b>{member.email && <small>{member.email}</small>}{member.phone && <small><PhoneLink phone={member.phone} /></small>}</div></div></td><td><b>{identityRoleLabels[member.role]}</b><small>{member.role === 'admin' ? 'Tous les shops de l’organisation' : member.shopIds.map(id => data.shops.find(shop => shop.id === id)?.name).join(', ') || 'Aucun shop attribué'}</small></td><td><span className={'accessTag ' + member.status}>{statusLabel[member.status]}</span></td><td><div className="accessRowActions">{manageable ? <>{member.role !== 'admin' && <Button secondary disabled={busy} onClick={() => setTarget(member)}>Shops</Button>}<Button secondary disabled={busy} onClick={() => action(async () => { setReceipts([await renewInvitation(member.id)]) })}>{member.status === 'invited' ? 'Renouveler l’invitation' : 'Réinitialiser l’accès'}</Button>{member.status !== 'invited' && <Button secondary disabled={busy} onClick={() => action(() => { changeStatus(member.id, member.status === 'suspended' ? 'active' : 'suspended'); feedback('Accès mis à jour.') })}>{member.status === 'suspended' ? 'Réactiver' : 'Suspendre'}</Button>}</> : <small>{member.id === user.id ? 'Votre compte' : 'Géré par Djúa / l’organisation'}</small>}</div></td></tr> })}</tbody></table></div> : <TableEmptyState title="Aucun membre trouvé" description="Modifiez les filtres ou invitez un membre dans un shop de votre périmètre." onReset={() => { chooseNav(); if (!shopId) clearShop() }} />}</DetailCard>{showAccessGuide && <aside><DetailCard title="Qui peut faire quoi ?"><div className="accessRoleGuide"><p><ShieldCheck size={19} /><span><b>Djúa</b>Crée les organisations et leurs premiers administrateurs.</span></p><p><Building2 size={19} /><span><b>Administrateur d’organisation</b>Crée les shops, leurs responsables et leurs équipes.</span></p><p><Store size={19} /><span><b>Administrateur de shop</b>Crée les commerciaux et techniciens de ses shops.</span></p></div></DetailCard><DetailCard title="Activation du compte"><ol className="accessGuide"><li>Créer l’utilisateur et ses accès.</li><li>Transmettre l’invitation par e-mail ou WhatsApp.</li><li>Choisir un mot de passe à la première connexion.</li><li>Accéder aux activités de ses shops.</li></ol></DetailCard></aside>}</div>}
 {section === 'shops' && <DetailCard title={user.role === 'shop-admin' && shops.length === 1 ? 'Informations du shop' : `Shops accessibles (${shops.length})`}>
  {shops.length ? <div className="accessShopGrid">{shops.map(shop => {
   const team = data.users.filter(member => member.organizationId === organizationId && member.shopIds.includes(shop.id))
   return <article className="accessShopCard" key={shop.id}>
    <span className="accessIcon"><Store size={23} /></span><h3>{shop.name}</h3>
    <p>{shop.city} · {shop.commune}{!shop.active && ' · Inactif'}</p>
    <dl className="accessShopDetails">
     <dt>Code du shop</dt><dd>{shop.code || 'Non renseigné'}</dd>
     <dt>Adresse</dt><dd>{shop.address || 'Non renseignée'}</dd>
     <dt>Téléphone</dt><dd>{shop.phone ? <a href={'tel:' + shop.phone.replace(/[^+0-9]/g, '')}>{shop.phone}</a> : 'Non renseigné'}</dd>
     <dt>E-mail</dt><dd>{shop.email ? <a href={'mailto:' + shop.email}>{shop.email}</a> : 'Non renseigné'}</dd>
     <dt>Horaires d’ouverture</dt><dd>{shop.hours || 'Non renseignés'}</dd>
    </dl>
    <dl><dt>Administrateurs de shop</dt><dd>{team.filter(member => member.role === 'shop-admin').length}</dd><dt>Commerciaux</dt><dd>{team.filter(member => member.role === 'sales').length}</dd><dt>Techniciens</dt><dd>{team.filter(member => member.role === 'technician').length}</dd></dl>
    <div className="accessActions">
     {manager && <Button secondary onClick={() => setParams({ section: 'access', shop: shop.id })}>Gérer les membres<ArrowRight size={16} /></Button>}
    </div>
   </article>
  })}</div> : <TableEmptyState icon={Store} title="Aucun shop pour le moment" description={user.role === 'admin' ? 'Créez votre premier shop, puis invitez son administrateur et ses équipes.' : 'Votre administrateur peut vous attribuer un shop.'} />}
 </DetailCard>}
 {section === 'assignments' && <DetailCard title={manager ? 'Mises en service & interventions' : 'Activités qui me sont attribuées'}><FilterTabs label="Types d’activité" value={status} onChange={setStatus} options={[{ value: 'all', label: 'Toutes', count: work.length }, { value: 'commissioning', label: 'Mise en service', count: work.filter(item => item.kind === 'commissioning').length }, { value: 'intervention', label: 'Interventions', count: work.filter(item => item.kind === 'intervention').length }]} />{work.filter(item => status === 'all' || item.kind === status).length ? <div className="accessTableScroll"><table className="accessTable"><thead><tr><th>Activité / Client</th><th>Shop</th><th>Statut</th><th>Responsable</th></tr></thead><tbody>{work.filter(item => status === 'all' || item.kind === status).map(item => <tr key={item.id} aria-label={`Ouvrir ${item.id} · ${item.client}`} {...activatableRow(() => navigate(workPath(item)))}><td><Link to={workPath(item)}><b>{item.id} · {item.client}</b></Link><small>{item.kind === 'commissioning' ? 'Mise en service' : 'Intervention'} · {item.subject}</small></td><td>{data.shops.find(shop => shop.id === item.shopId)?.name}</td><td><span className="accessTag">{item.status}</span></td><td>{manager ? <AssignmentControl key={item.id + item.assigneeId} work={item} users={data.users} onAssign={userId => action(() => { assignWork(item.id, userId, item.kind); feedback('Affectation enregistrée. Le membre retrouve cette activité dans son espace.') })} disabled={busy} /> : item.assigneeId === user.id ? identityName(user) : 'Installateur affecté'}</td></tr>)}</tbody></table></div> : <TableEmptyState icon={ClipboardCheck} title="Aucune activité dans ce périmètre" description={manager ? 'Les activités apparaîtront ici après création d’un dossier depuis un devis accepté ou détection d’une anomalie.' : 'Votre responsable de shop peut vous affecter une mise en service ou une intervention.'} onReset={() => setStatus('all')} /> }<p className="accessHint">Seuls les membres actifs du même shop peuvent recevoir une activité. Les interventions sont réservées aux techniciens.</p></DetailCard>}
 {section === 'account' && <div className="accessContentColumns"><DetailCard title="Mon profil"><div className="accessPerson"><PersonAvatar name={identityName(user)} size={64} /><div><h2>{identityName(user)}</h2><p>{identityRoleLabels[user.role]}</p></div></div><dl className="accessProfileFacts"><dt>Identifiant e-mail</dt><dd>{user.email || 'Non renseigné'}</dd><dt>Identifiant WhatsApp</dt><dd>{user.phone || 'Non renseigné'}</dd><dt>Organisation</dt><dd>{org?.name || 'Djúa · plateforme'}</dd><dt>Shops</dt><dd>{user.role === 'admin' ? 'Tous les shops de mon organisation' : shops.map(shop => shop.name).join(', ') || 'Aucun shop attribué'}</dd></dl>{params.get('updated') === '1' && <p role="status" className="accessSuccess">Votre mot de passe a été modifié.</p>}</DetailCard><aside><DetailCard title="Sécurité"><p>Vous pouvez modifier votre mot de passe ou récupérer votre accès depuis la page de connexion.</p><Link className="button secondary" to="/modifier-mot-de-passe"><KeyRound size={17} />Modifier le mot de passe</Link><p className="accessHint">Les profils d’exploration n’ont pas de mot de passe. Créez une invitation de test pour parcourir l’activation et la récupération.</p><Button secondary onClick={() => { signOut(); navigate('/connexion') }}><LogOut size={17} />Se déconnecter</Button></DetailCard></aside></div>}
 {target && <MembershipEditor actor={user} target={target} data={data} onClose={() => setTarget(null)} onSaved={() => feedback('Affectations aux shops enregistrées.')} />}{receipts.length > 0 && <InvitationPreview receipts={receipts} onClose={() => setReceipts([])} />}</div></>
}
function AssignmentControl({ work, users, disabled, onAssign }: { work: IdentityWork; users: IdentityUser[]; disabled: boolean; onAssign: (id: string) => void }) { const [selected, setSelected] = useState(work.assigneeId), candidates = users.filter(user => user.organizationId === work.organizationId && user.status === 'active' && !user.mustChangePassword && user.shopIds.includes(work.shopId) && (work.kind === 'intervention' ? user.role === 'technician' : ['sales', 'technician'].includes(user.role))); return <div className="accessAssignment"><Select aria-label={`Responsable de ${work.id}`} disabled={work.completed || disabled} value={selected} onChange={e => setSelected(e.target.value)}><option value="">Choisir un membre</option>{candidates.map(user => <option key={user.id} value={user.id}>{identityName(user)} · {identityRoleLabels[user.role]}</option>)}</Select><Button secondary disabled={!selected || selected === work.assigneeId || work.completed || disabled} onClick={() => onAssign(selected)}>Affecter</Button>{!candidates.length && <small>Aucun membre activé dans ce shop.</small>}</div> }

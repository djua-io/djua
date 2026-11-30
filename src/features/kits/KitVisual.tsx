import { Package } from 'lucide-react'
import kitTvPhoto from '../../assets/kit-tv-demo.jpg'
import { tvKitId } from './kit-fixtures'

export function KitVisual({ kitId, thumbnail = false }: { kitId: string; thumbnail?: boolean }) {
  return <span className={'kitVisual ' + (thumbnail ? 'kitVisual--thumbnail' : 'kitVisual--hero')} aria-hidden="true">
    {kitId === tvKitId ? <img src={kitTvPhoto} alt="" /> : <Package size={thumbnail ? 22 : 46} />}
  </span>
}

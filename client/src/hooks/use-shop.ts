import { whatsappLink } from '@/components/shared/misc'
import { useShopSetting } from './queries'

/** Tautan chat WhatsApp toko dengan pesan awal; undefined selama data toko dimuat */
export function useWaLink(message: string) {
  const shop = useShopSetting().data
  return shop ? whatsappLink(shop.whatsappAdmin, message) : undefined
}

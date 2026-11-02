import { Link } from 'react-router-dom'
import { SearchX } from 'lucide-react'
import { EmptyState } from '@/components/shared/states'
import { Button } from '@/components/ui/button'

export default function AdminNotFound() {
  return (
    <EmptyState
      icon={<SearchX aria-hidden="true" />}
      title="Halaman admin tidak ditemukan"
      description="Menu yang Anda buka tidak tersedia. Kembali ke ringkasan untuk melanjutkan pekerjaan."
      action={
        <Button asChild>
          <Link to="/admin/dashboard">Ke Ringkasan</Link>
        </Button>
      }
    />
  )
}

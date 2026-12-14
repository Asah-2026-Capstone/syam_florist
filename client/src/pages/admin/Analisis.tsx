// Dashboard analisis dari tim Data Science (Streamlit), ditampilkan lewat iframe.
import * as React from 'react'
import { ExternalLink, LineChart, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

const DASHBOARD_URL = 'https://syamflorist-dashboard.streamlit.app/'
const EMBED_URL = `${DASHBOARD_URL}?embed=true`

export default function Analisis() {
  const [loaded, setLoaded] = React.useState(false)

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <CardTitle className="flex items-center gap-2">
            <LineChart className="size-5 text-secondary" aria-hidden="true" />
            Dashboard Analisis Penjualan
          </CardTitle>
          <CardDescription>Dibuat oleh tim Data Science. Bila tampilan belum muncul, tunggu sebentar atau buka di tab baru.</CardDescription>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href={DASHBOARD_URL} target="_blank" rel="noopener noreferrer">
            <ExternalLink aria-hidden="true" />
            Buka di tab baru
          </a>
        </Button>
      </CardHeader>
      <CardContent>
        <div className="relative h-[75vh] min-h-[480px] overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low">
          {!loaded && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-body-sm text-on-surface-variant">
              <Loader2 className="size-6 animate-spin" aria-hidden="true" />
              Memuat dashboard…
            </div>
          )}
          <iframe
            src={EMBED_URL}
            title="Dashboard analisis penjualan Syam Florist"
            className="relative size-full border-0"
            onLoad={() => setLoaded(true)}
            allow="clipboard-write; fullscreen"
          />
        </div>
      </CardContent>
    </Card>
  )
}

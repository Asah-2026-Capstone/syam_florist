import * as React from 'react'
import { Outlet, ScrollRestoration, createBrowserRouter } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { ConnectingIndicator } from '@/components/shared/connecting-indicator'
import { AdminLayout, type RouteHandle } from './layouts/admin-layout'
import { AuthLayout } from './layouts/auth-layout'
import { PublicLayout } from './layouts/public-layout'

// Halaman dimuat terpisah (React.lazy) agar bundel awal tetap kecil.
const lazyPage = (load: () => Promise<{ default: React.ComponentType }>) => {
  const Page = React.lazy(load)
  return (
    <React.Suspense fallback={<PageFallback />}>
      <Page />
    </React.Suspense>
  )
}

function PageFallback() {
  return (
    <div className="flex min-h-[50vh] items-center justify-center text-on-surface-variant" role="status">
      <Loader2 className="mr-2 size-5 animate-spin" aria-hidden="true" />
      Memuat halaman...
    </div>
  )
}

function RootLayout() {
  return (
    <>
      <ScrollRestoration />
      <ConnectingIndicator />
      <Outlet />
    </>
  )
}

const handle = (title: string): RouteHandle => ({ title })

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, element: lazyPage(() => import('@/pages/public/Beranda')) },
          { path: 'katalog', element: lazyPage(() => import('@/pages/public/Katalog')) },
          { path: 'produk/:slug', element: lazyPage(() => import('@/pages/public/DetailProduk')) },
          { path: 'rekomendasi', element: lazyPage(() => import('@/pages/public/Rekomendasi')) },
          { path: 'pesan', element: lazyPage(() => import('@/pages/public/Pesan')) },
          { path: 'pesan/sukses/:kode', element: lazyPage(() => import('@/pages/public/SuksesPesan')) },
          { path: 'cek-pesanan', element: lazyPage(() => import('@/pages/public/CekPesanan')) },
          { path: 'tentang', element: lazyPage(() => import('@/pages/public/Tentang')) },
          { path: 'kontak', element: lazyPage(() => import('@/pages/public/Kontak')) },
          { path: '*', element: lazyPage(() => import('@/pages/public/NotFound')) },
        ],
      },
      // Wizard pesanan custom: alur fokus dengan bar atas sendiri (tanpa header & footer situs)
      { path: 'pesan/custom', element: lazyPage(() => import('@/pages/public/PesanCustom')) },
      {
        path: 'admin/login',
        element: <AuthLayout />,
        children: [{ index: true, element: lazyPage(() => import('@/pages/admin/Login')) }],
      },
      {
        path: 'admin',
        element: <AdminLayout />,
        children: [
          { index: true, element: lazyPage(() => import('@/pages/admin/Dashboard')), handle: handle('Ringkasan') },
          { path: 'dashboard', element: lazyPage(() => import('@/pages/admin/Dashboard')), handle: handle('Ringkasan') },
          { path: 'pesanan', element: lazyPage(() => import('@/pages/admin/Pesanan')), handle: handle('Daftar Pesanan') },
          { path: 'pesanan/:id', element: lazyPage(() => import('@/pages/admin/DetailPesanan')), handle: handle('Detail Pesanan') },
          { path: 'transaksi/baru', element: lazyPage(() => import('@/pages/admin/TransaksiBaru')), handle: handle('Transaksi Baru') },
          { path: 'produk', element: lazyPage(() => import('@/pages/admin/Produk')), handle: handle('Kelola Produk') },
          { path: 'produk/baru', element: lazyPage(() => import('@/pages/admin/FormProduk')), handle: handle('Tambah Produk') },
          { path: 'produk/:id/edit', element: lazyPage(() => import('@/pages/admin/FormProduk')), handle: handle('Ubah Produk') },
          { path: 'ulasan', element: lazyPage(() => import('@/pages/admin/Ulasan')), handle: handle('Ulasan Pelanggan') },
          { path: 'laporan', element: lazyPage(() => import('@/pages/admin/Laporan')), handle: handle('Laporan Penjualan') },
          { path: 'analisis', element: lazyPage(() => import('@/pages/admin/Analisis')), handle: handle('Analisis Data') },
          { path: 'staf', element: lazyPage(() => import('@/pages/admin/Staf')), handle: handle('Kelola Staf') },
          { path: '*', element: lazyPage(() => import('@/pages/admin/AdminNotFound')), handle: handle('Halaman Tidak Ditemukan') },
        ],
      },
    ],
  },
])

import React from 'react'

export default function Footer() {
  return (
    <footer className="bg-gradient-to-r from-[#001933] to-[#002855] text-white py-12">
      <div className="max-w-7xl mx-auto px-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-24 mb-10 font-inter">
          {/* Column 1 */}
          <div className="flex flex-col">
            {/* Row 1: Logo & Company Name */}
            <div className="h-12 flex items-center mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 flex items-center justify-center flex-shrink-0">
                  <img src="/assets/images/logo-bps.png" alt="Logo BPS" className="w-full h-full object-contain" />
                </div>
                <h3 className="text-lg font-bold leading-tight">BADAN PUSAT STATISTIK</h3>
              </div>
            </div>

            {/* Row 2: Contact Info & Social Links */}
            <div>
              <p className="text-[#B0C4DE] text-sm leading-relaxed mb-2">
                Badan Pusat Statistik Provinsi Nusa Tenggara Timur<br />
                <span className="text-xs">(Statistics of Nusa Tenggara Timur Province)</span>
              </p>
              <p className="text-[#B0C4DE] text-sm leading-relaxed mb-2">Jl. R. Suprapto No. 5 Kupang - 85111</p>
              <p className="text-[#B0C4DE] text-sm leading-relaxed mb-2">Telp (0380) 826289; 821755; Faks (0380) 833124</p>
              <p className="text-[#B0C4DE] text-sm leading-relaxed mb-4">
                Mailbox: pst5300@bps.go.id<br />
                bps5300@bps.go.id
              </p>

              {/* Social Links*/}
              <div className="flex gap-4">
                <a 
                  href="https://web.facebook.com/bps5300"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-12 h-12 rounded-full flex items-center justify-center hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#1977F3' }}
                >
                  <img src="/assets/images/facebook-icon.png" alt="Facebook" className="w-6 h-6" />
                </a>
                <a 
                  href="https://www.instagram.com/bps.ntt/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-12 h-12 bg-white rounded-full flex items-center justify-center hover:opacity-90 transition-opacity"
                >
                  <img src="/assets/images/instagram-icon.png" alt="Instagram" className="w-6 h-6" />
                </a>
                <a 
                  href="https://www.x.com/bps_statistics"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-12 h-12 bg-black rounded-full flex items-center justify-center hover:bg-gray-800 transition-colors"
                >
                  <img src="/assets/images/x-icon.png" alt="X" className="w-6 h-6" />
                </a>
                <a 
                  href="https://www.youtube.com/channel/UCToBos26nIog1oKbN4OPP0Q"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center hover:bg-red-700 transition-colors"
                >
                  <img src="/assets/images/youtube-icon.png" alt="YouTube" className="w-10 h-10" />
                </a>
              </div>
            </div>
          </div>

          {/* Column 2: Tentang Kami */}
          <div className="flex flex-col">
            {/* Row 1: Title */}
            <div className="h-12 flex items-center mb-4">
              <h3 className="text-lg font-bold">Tentang Kami</h3>
            </div>

            {/* Row 2: Links */}
            <div>
              <a href="https://ppid.bps.go.id/app/konten/5300/Profil-BPS.html?_gl=1*11iwwzr*_ga*ODAzMjM5NTU2LjE3NTMyMTM3NDQ.*_ga_XXTTVXWHDB*czE3NjQ5OTUwMjkkbzUkZzEkdDE3NjQ5OTYzOTAkajYwJGwwJGgw" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">Profil BPS</a>
              <a href="https://ppid.bps.go.id/?mfd=5300&_gl=1*11iwwzr*_ga*ODAzMjM5NTU2LjE3NTMyMTM3NDQ.*_ga_XXTTVXWHDB*czE3NjQ5OTUwMjkkbzUkZzEkdDE3NjQ5OTYzOTAkajYwJGwwJGgw" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">PPID</a>
              <a href="https://ppid.bps.go.id/app/konten/0000/Layanan-BPS.html?_gl=1*11iwwzr*_ga*ODAzMjM5NTU2LjE3NTMyMTM3NDQ.*_ga_XXTTVXWHDB*czE3NjQ5OTUwMjkkbzUkZzEkdDE3NjQ5OTYzOTAkajYwJGwwJGgw#pills-3" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">Kebijakan Diseminasi</a>
            </div>
          </div>

          {/* Column 3: Tautan Lainnya */}
          <div className="flex flex-col">
            {/* Row 1: Title */}
            <div className="h-12 flex items-center mb-4">
              <h3 className="text-lg font-bold">Tautan Lainnya</h3>
            </div>

            {/* Row 2: Links */}
            <div>
              <a href="https://www.aseanstats.org/" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">ASEAN Stats</a>
              <a href="https://fmsindonesia.id/" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">Forum Masyarakat Statistik</a>
              <a href="https://rb.bps.go.id/?_gl=1*1jcmffx*_ga*ODAzMjM5NTU2LjE3NTMyMTM3NDQ.*_ga_XXTTVXWHDB*czE3NjQ5OTUwMjkkbzUkZzAkdDE3NjQ5OTUwMzAkajU5JGwwJGgw" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">Reformasi Birokrasi</a>
              <a href="https://www.stis.ac.id/" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">Politeknik Statistika STIS</a>
              <a href="https://pusdiklat.bps.go.id/?_gl=1*1jcmffx*_ga*ODAzMjM5NTU2LjE3NTMyMTM3NDQ.*_ga_XXTTVXWHDB*czE3NjQ5OTUwMjkkbzUkZzAkdDE3NjQ5OTUwMzAkajU5JGwwJGgw" target="_blank" rel="noopener noreferrer" className="block text-[#B0C4DE] text-sm mb-2 hover:text-white transition-colors">Pusdiklat BPS</a>
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="border-t border-white/10 pt-6 text-center">
          <p className="text-[#B0C4DE] text-xs">Hak Cipta © {new Date().getFullYear()} Badan Pusat Statistik</p>
        </div>
      </div>
    </footer>
  )
}

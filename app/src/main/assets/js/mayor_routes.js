/**
 * 5 Jalur Takdir Walikota (Identity Routes)
 * Ensures every mayoral candidate opens with a distinct Day-1 crisis,
 * progresses through a guaranteed 3-episode personal questline (Year 1, 2, 3),
 * faces a unique named rival tied to their human weakness,
 * and earns a tailored Route Verdict inside Warta Nusapura.
 */

const MayorRoutes = (function () {
  const ROUTES = {
    ardhan: {
      id: 'ardhan',
      label: 'Jalur Masterplan & Air',
      labelEn: 'Masterplan & Water Route',
      rivalName: 'PT Tirta Beton',
      rivalRole: 'Pengembang Kawasan Banjir',
      accent: '#38bdf8',
      episodes: [
        {
          id: 'route_ardhan_ep1',
          year: 1,
          cat: 'JALUR TAKDIR • BABAK 1/3',
          cat_en: 'IDENTITY ROUTE • ACT 1/3',
          icon: '🌧️',
          actor: 'Investor',
          title: 'Banjir Pertama di Meja Arsitek',
          title_en: 'First Flood on the Architect’s Desk',
          text: 'Hujan lebat malam pelantikan merendam 3 kelurahan. Laporan menyebut proyek beton PT Tirta Beton menutup resapan sungai, sementara warga menunggu bukti nyata dari masterplan Anda.',
          text_en: 'Heavy rain on inauguration night floods 3 wards. Reports blame PT Tirta Beton for sealing the river basin while citizens await proof of your masterplan.',
          choices: [
            { t: 'Segel Proyek & Buka Tanggul Darurat', t_en: 'Seal Site & Open Spillway', d: 'Tegas pada pengembang. +5% Kepuasan, -0.25T APBD, Risiko -4.', d_en: 'Tough on developer. +5% Approval, -0.25T APBD, Risk -4.', fx: { sat: 5, apbd: -0.25, risk: -4 }, news: 'Walikota Ardhan menyegel proyek beton penyebab banjir di hari pertama!' },
            { t: 'Negosiasi Kolam Retensi Bersama', t_en: 'Negotiate Shared Retention Pond', d: 'Ajak pengembang berbagi biaya. +2% Kepuasan, +0.1T APBD.', d_en: 'Split cost with developer. +2% Approval, +0.1T APBD.', fx: { sat: 2, apbd: 0.1, risk: 0 }, news: 'Ardhan meneken kesepakatan kolam retensi dengan pengembang kawasan.' },
            { t: 'Tunda & Fokus Kajian Teknis Dulu', t_en: 'Delay for Technical Study', d: 'Cepat secara kertas tapi warga kecewa. -3% Kepuasan, Risiko +2.', d_en: 'Neat on paper, citizens frustrated. -3% Approval, Risk +2.', fx: { sat: -3, apbd: 0, risk: 2 }, news: 'Warga mengkritik penundaan aksi banjir demi kajian teknis tambahan.' }
          ]
        },
        {
          id: 'route_ardhan_ep2',
          year: 2,
          cat: 'JALUR TAKDIR • BABAK 2/3',
          cat_en: 'IDENTITY ROUTE • ACT 2/3',
          icon: '🏗️',
          actor: 'Warga',
          title: 'Sengketa Normalisasi & Relokasi',
          title_en: 'River Widening & Relocation Dispute',
          text: 'PT Tirta Beton menawarkan dana besar jika bantaran sungai diperlebar cepat — artinya puluhan keluarga harus pindah bulan ini sebelum rusunawa siap.',
          text_en: 'PT Tirta Beton offers heavy funding if riverbanks clear fast — meaning dozens of families must move before replacement flats are ready.',
          choices: [
            { t: 'Tunggu Rusunawa Siap & Relokasi Manusiawi', t_en: 'Wait for Housing & Humane Move', d: 'Lambat tapi berpihak pada warga. +6% Kepuasan, -0.35T APBD.', d_en: 'Slower but humane. +6% Approval, -0.35T APBD.', fx: { sat: 6, apbd: -0.35, risk: -3 }, news: 'Ardhan menolak penggusuran cepat dan menunggu rusunawa layak huni rampung.' },
            { t: 'Beri Uang Kerohiman & Relokasi Bertahap', t_en: 'Compensate & Phase Relocation', d: 'Jalan tengah terukur. +2% Kepuasan, -0.15T APBD.', d_en: 'Measured middle path. +2% Approval, -0.15T APBD.', fx: { sat: 2, apbd: -0.15, risk: 1 }, news: 'Skema relokasi bertahap mulai dijalankan di sepanjang bantaran sungai.' },
            { t: 'Kebut Proyek Demi Target Masterplan', t_en: 'Rush Project for Masterplan', d: 'Proyek mulus tapi protes memanas. -5% Kepuasan, +0.3T APBD, Risiko +5.', d_en: 'On schedule but sparks protest. -5% Approval, +0.3T APBD, Risk +5.', fx: { sat: -5, apbd: 0.3, risk: 5 }, news: 'Penggusuran cepat bantaran sungai memicu gelombang protes warga.' }
          ]
        },
        {
          id: 'route_ardhan_ep3',
          year: 3,
          cat: 'JALUR TAKDIR • BABAK 3/3',
          cat_en: 'IDENTITY ROUTE • ACT 3/3',
          icon: '🌉',
          actor: 'DPRD',
          title: 'Klimaks: Bendungan Hijau vs Menara Bisnis',
          title_en: 'Climax: Green Dam vs Business Tower',
          text: 'DPRD terbelah antara menyetujui bendungan hijau warisan Anda atau proposal menara komersial PT Tirta Beton yang menjanjikan pajak cepat.',
          text_en: 'Council is split between your legacy green dam and PT Tirta Beton’s high-tax commercial tower.',
          choices: [
            { t: 'Kunci Lahan untuk Bendungan & Taman Kota', t_en: 'Lock Land for Green Dam & Park', d: 'Warisan hijau abadi! +7% Kepuasan, -0.3T APBD, Risiko -5.', d_en: 'Lasting green legacy! +7% Approval, -0.3T APBD, Risk -5.', fx: { sat: 7, apbd: -0.3, risk: -5 }, news: 'Ardhan mengunci lahan hijau: Bendungan Nusapura resmi dimulai!' },
            { t: 'Padukan Menara Terbatas + Wajib Resapan', t_en: 'Mix Limited Tower + Sponge Park', d: 'Seimbangkan kas & ekologi. +3% Kepuasan, +0.25T APBD.', d_en: 'Balance cash & ecology. +3% Approval, +0.25T APBD.', fx: { sat: 3, apbd: 0.25, risk: -2 }, news: 'Desain kota spons memadukan investasi terbatas dan resapan air.' },
            { t: 'Setujui Menara Bisnis Penuh', t_en: 'Approve Full Commercial Tower', d: 'APBD tebal tapi banjir mengintai. -6% Kepuasan, +0.55T APBD, Risiko +6.', d_en: 'Rich coffers, flood risk rises. -6% Approval, +0.55T APBD, Risk +6.', fx: { sat: -6, apbd: 0.55, risk: 6 }, news: 'Aktivis kecewa: Arsitek kota akhirnya meloloskan menara beton penuh.' }
          ]
        }
      ]
    },
    dian: {
      id: 'dian',
      label: 'Jalur Neraca & Dapur Rakyat',
      labelEn: 'Balance Sheet & Household Route',
      rivalName: 'Asosiasi Tengkulak Kota',
      rivalRole: 'Kartel Distribusi Pangan',
      accent: '#fbbf24',
      episodes: [
        {
          id: 'route_dian_ep1',
          year: 1,
          cat: 'JALUR TAKDIR • BABAK 1/3',
          cat_en: 'IDENTITY ROUTE • ACT 1/3',
          icon: '🌾',
          actor: 'Warga',
          title: 'Lonjakan Harga Beras Hari Pertama',
          title_en: 'Day-One Rice Price Spike',
          text: 'Baru sehari dilantik, harga beras dan cabai melonjak 25%. Asosiasi Tengkulak Kota diduga menahan stok gudang sambil menguji keberanian ekonom baru di Balaikota.',
          text_en: 'One day in office, rice and chili jump 25%. Wholesale brokers are suspected of hoarding stock to test the new economist mayor.',
          choices: [
            { t: 'Sidak Gudang & Operasi Pasar Murah', t_en: 'Raid Warehouses & Subsidized Market', d: 'Harga turun cepat. +6% Kepuasan, -0.2T APBD, Risiko -3.', d_en: 'Prices drop fast. +6% Approval, -0.2T APBD, Risk -3.', fx: { sat: 6, apbd: -0.2, risk: -3 }, news: 'Bu Dian pimpin sidak gudang beras, harga di pasar mulai melandai!' },
            { t: 'Kontrak Pasokan Langsung ke Petani', t_en: 'Direct Farm-to-Market Contracts', d: 'Solusi struktural. +3% Kepuasan, -0.1T APBD.', d_en: 'Structural fix. +3% Approval, -0.1T APBD.', fx: { sat: 3, apbd: -0.1, risk: -2 }, news: 'Pemkot membuka rantai pasok langsung demi memutus monopoli tengkulak.' },
            { t: 'Biarkan Mekanisme Pasar Demi Jaga Kas', t_en: 'Let Market Clear to Protect APBD', d: 'Kas utuh tapi rakyat menjerit. -5% Kepuasan, Risiko +4.', d_en: 'Cash safe, households hurt. -5% Approval, Risk +4.', fx: { sat: -5, apbd: 0, risk: 4 }, news: 'Ibu rumah tangga memprotes sikap dingin Pemkot terhadap harga beras.' }
          ]
        },
        {
          id: 'route_dian_ep2',
          year: 2,
          cat: 'JALUR TAKDIR • BABAK 2/3',
          cat_en: 'IDENTITY ROUTE • ACT 2/3',
          icon: '📊',
          actor: 'Sekda',
          title: 'Subsidi Dapur vs Peringatan Defisit',
          title_en: 'Kitchen Subsidies vs Deficit Alert',
          text: 'Sekda memperingatkan ruang fiskal menipis, sementara pedagang kecil dan keluarga miskin memohon perpanjangan subsidi pangan & modal UMKM.',
          text_en: 'City Secretary warns fiscal buffers are shrinking while small traders beg to extend food and MSME relief.',
          choices: [
            { t: 'Pangkas Anggaran Seremoni, Jaga Subsidi', t_en: 'Cut Ceremony Spend, Save Relief', d: 'Seimbang & dipuji! +5% Kepuasan, +0.1T APBD, Risiko -4.', d_en: 'Balanced & praised! +5% Approval, +0.1T APBD, Risk -4.', fx: { sat: 5, apbd: 0.1, risk: -4 }, news: 'Bu Dian memangkas rapat mewah demi menjaga subsidi pangan warga.' },
            { t: 'Subsidi Terbatas Khusus Keluarga Rentan', t_en: 'Targeted Relief for Poor Families', d: 'Tepat sasaran. +2% Kepuasan, -0.15T APBD.', d_en: 'Targeted relief. +2% Approval, -0.15T APBD.', fx: { sat: 2, apbd: -0.15, risk: -1 }, news: 'Pemkot mulai menyalurkan kupon pangan berbasis data kemiskinan.' },
            { t: 'Hentikan Subsidi Total Sekarang', t_en: 'End All Subsidies Immediately', d: 'Neraca cantik, emosi meledak. -6% Kepuasan, +0.35T APBD, Risiko +5.', d_en: 'Strong sheet, public anger. -6% Approval, +0.35T APBD, Risk +5.', fx: { sat: -6, apbd: 0.35, risk: 5 }, news: 'Penghentian subsidi memicu kritik tajam terhadap kebijakan fiskal Bu Dian.' }
          ]
        },
        {
          id: 'route_dian_ep3',
          year: 3,
          cat: 'JALUR TAKDIR • BABAK 3/3',
          cat_en: 'IDENTITY ROUTE • ACT 3/3',
          icon: '⚖️',
          actor: 'Investor',
          title: 'Klimaks: Monopoli Pangan vs BUMD Rakyat',
          title_en: 'Climax: Food Monopoly vs People’s Firm',
          text: 'Asosiasi Tengkulak menawarkan kompromi damai jika Anda membatalkan rencana BUMD Pangan milik kota. Ini penentu arah ekonomi rakyat Nusapura.',
          text_en: 'The broker cartel offers peace if you scrap the city-owned food enterprise.',
          choices: [
            { t: 'Resmikan BUMD Pangan Transparan', t_en: 'Launch Transparent City Food Firm', d: 'Kartel terpukul! +7% Kepuasan, +0.2T APBD, Risiko -5.', d_en: 'Cartel broken! +7% Approval, +0.2T APBD, Risk -5.', fx: { sat: 7, apbd: 0.2, risk: -5 }, news: 'BUMD Pangan resmi berdiri — harga pokok stabil sepanjang tahun!' },
            { t: 'Paksa Kemitraan dengan Batas Harga', t_en: 'Enforce Price-Capped Partnership', d: 'Aman & terkendali. +3% Kepuasan, +0.15T APBD.', d_en: 'Stable & controlled. +3% Approval, +0.15T APBD.', fx: { sat: 3, apbd: 0.15, risk: -2 }, news: 'Kesepakatan batas harga pangan resmi berlaku di seluruh pasar.' },
            { t: 'Batalkan BUMD Demi Stabilitas Pengusaha', t_en: 'Scrap Firm for Broker Peace', d: 'Kartel menang. -6% Kepuasan, +0.35T APBD, Risiko +6.', d_en: 'Cartel wins. -6% Approval, +0.35T APBD, Risk +6.', fx: { sat: -6, apbd: 0.35, risk: 6 }, news: 'Aktivis menilai Pemkot melunak pada jaringan distribusi pangan lama.' }
          ]
        }
      ]
    },
    tari: {
      id: 'tari',
      label: 'Jalur Palu Hukum',
      labelEn: 'Rule of Law Route',
      rivalName: 'Sindikat Meja Belakang',
      rivalRole: 'Jaringan Mafia Izin',
      accent: '#f87171',
      episodes: [
        {
          id: 'route_tari_ep1',
          year: 1,
          cat: 'JALUR TAKDIR • BABAK 1/3',
          cat_en: 'IDENTITY ROUTE • ACT 1/3',
          icon: '💼',
          actor: 'Sekda',
          title: 'Amplop Cokelat di Laci Perizinan',
          title_en: 'Brown Envelope in the Permit Desk',
          text: 'Di minggu pertama, staf jujur menyerahkan bukti amplop pungli yang melibatkan Sindikat Meja Belakang. Semua mata menunggu seberapa tajam palu hukum Anda.',
          text_en: 'In week one, an honest clerk hands you proof of permit bribes tied to the Backroom Syndicate.',
          choices: [
            { t: 'Bongkar ke Penegak Hukum & Copot Pejabat', t_en: 'Refer to Prosecutors & Fire Officials', d: 'Wibawa hukum naik! +6% Kepuasan, Risiko -8.', d_en: 'Law prevails! +6% Approval, Risk -8.', fx: { sat: 6, apbd: -0.05, risk: -8 }, news: 'Bu Tari langsung menyerahkan berkas pungli perizinan ke penegak hukum!' },
            { t: 'Bekukan Izin & Audit Internal Ketat', t_en: 'Freeze Permits & Audit Internally', d: 'Aman secara sistem. +2% Kepuasan, Risiko -4.', d_en: 'Systemic fix. +2% Approval, Risk -4.', fx: { sat: 2, apbd: -0.05, risk: -4 }, news: 'Seluruh izin meja belakang dibekukan sementara untuk audit terbuka.' },
            { t: 'Simpan Berkas Agar Tidak Gaduh', t_en: 'Bury File to Keep Calm', d: 'Berisiko meledak! -4% Kepuasan, Risiko +7.', d_en: 'Explosive risk! -4% Approval, Risk +7.', fx: { sat: -4, apbd: 0.1, risk: 7 }, news: 'Beredar bisik-bisik kasus perizinan lama sengaja diredam.' }
          ]
        },
        {
          id: 'route_tari_ep2',
          year: 2,
          cat: 'JALUR TAKDIR • BABAK 2/3',
          cat_en: 'IDENTITY ROUTE • ACT 2/3',
          icon: '🛑',
          actor: 'DPRD',
          title: 'Boikot Senyap Birokrasi Lama',
          title_en: 'Quiet Slowdown by Old Guard',
          text: 'Merasa terancam aturan ketat Anda, jaringan lama memperlambat penandatanganan proyek warga sehingga pelayanan kota tersendat.',
          text_en: 'Feeling cornered by strict audits, old-guard officials slow-walk citizen project signatures.',
          choices: [
            { t: 'Terapkan Sistem Digital & Mutasi Cepat', t_en: 'Mandate Digital Flow & Rotate Staff', d: 'Birokrasi bergerak! +5% Kepuasan, -0.15T APBD, Risiko -5.', d_en: 'City moves again! +5% Approval, -0.15T APBD, Risk -5.', fx: { sat: 5, apbd: -0.15, risk: -5 }, news: 'Tanda tangan digital dan rotasi kilat memangkas hambatan layanan.' },
            { t: 'Dialog Terbuka: Beri Jaminan Perlindungan', t_en: 'Open Forum: Protect Honest Staff', d: 'Merangkul pegawai bersih. +3% Kepuasan, Risiko -3.', d_en: 'Wins honest staff. +3% Approval, Risk -3.', fx: { sat: 3, apbd: 0, risk: -3 }, news: 'Pegawai jujur bersatu mendukung reformasi hukum Walikota.' },
            { t: 'Ancam Sanksi Massal di Media', t_en: 'Threaten Mass Sanctions Publicly', d: 'Tegas tapi bikin tegang. -2% Kepuasan, Risiko +3.', d_en: 'Bold but tenses morale. -2% Approval, Risk +3.', fx: { sat: -2, apbd: 0, risk: 3 }, news: 'Ancaman sanksi massal memicu ketegangan di lingkungan Balai Kota.' }
          ]
        },
        {
          id: 'route_tari_ep3',
          year: 3,
          cat: 'JALUR TAKDIR • BABAK 3/3',
          cat_en: 'IDENTITY ROUTE • ACT 3/3',
          icon: '🏛️',
          actor: 'DPRD',
          title: 'Klimaks: Bersihkan Kota atau Kompromi?',
          title_en: 'Climax: Clean Sweep or Compromise?',
          text: 'Nama besar di belakang Sindikat Meja Belakang akhirnya terungkap. Memprosesnya bisa memicu badai politik, menutupnya menghancurkan idealisme Anda.',
          text_en: 'The syndicate’s top patron is exposed. Prosecuting sparks a storm; hiding it breaks your vow.',
          choices: [
            { t: 'Buka Semua ke Publik Tanpa Pandang Bulu', t_en: 'Expose Everything Without Fear', d: 'Ikon anti-korupsi! +8% Kepuasan, Risiko -10.', d_en: 'Anti-graft icon! +8% Approval, Risk -10.', fx: { sat: 8, apbd: -0.1, risk: -10 }, news: 'Nusapura gempar: Bu Tari membuka penuh skandal mafia izin tanpa kompromi!' },
            { t: 'Proses Hukum Tertib via Jalur Resmi', t_en: 'Quietly Follow Legal Process', d: 'Tetap bersih & stabil. +4% Kepuasan, Risiko -5.', d_en: 'Clean & steady. +4% Approval, Risk -5.', fx: { sat: 4, apbd: 0, risk: -5 }, news: 'Kasus perizinan resmi dilimpahkan secara tertib ke pengadilan.' },
            { t: 'Tutup Kasus Demi Stabilitas Koalisi', t_en: 'Drop Case for Coalition Peace', d: 'Nama baik runtuh. -8% Kepuasan, Risiko +8.', d_en: 'Reputation collapses. -8% Approval, Risk +8.', fx: { sat: -8, apbd: 0.25, risk: 8 }, news: 'Publik kecewa berat: reformasi hukum berhenti di tengah jalan.' }
          ]
        }
      ]
    },
    hendra: {
      id: 'hendra',
      label: 'Jalur Kota Cerdas',
      labelEn: 'Smart City Route',
      rivalName: 'Paguyuban Pedagang Lama',
      rivalRole: 'Koalisi Anti-Digital',
      accent: '#60a5fa',
      episodes: [
        {
          id: 'route_hendra_ep1',
          year: 1,
          cat: 'JALUR TAKDIR • BABAK 1/3',
          cat_en: 'IDENTITY ROUTE • ACT 1/3',
          icon: '📱',
          actor: 'Warga',
          title: 'Server Mati & Antrean Pasar Pagi',
          title_en: 'Server Crash & Morning Market Queue',
          text: 'Aplikasi perizinan & retribusi baru Anda tumbang di hari pertama. Paguyuban Pedagang Lama menertawakan gagasan "Smart City" yang dianggap menyusahkan orang kecil.',
          text_en: 'Your new city app crashes on launch day. Traditional traders mock Smart City ideas as out of touch.',
          choices: [
            { t: 'Turun Langsung & Buka Loket Manual Pendamping', t_en: 'Visit Site & Open Hybrid Desks', d: 'Rendah hati & solutif. +5% Kepuasan, -0.1T APBD.', d_en: 'Humble & practical. +5% Approval, -0.1T APBD.', fx: { sat: 5, apbd: -0.1, risk: -2 }, news: 'Hendra turun memperbaiki antrean dan tetap membuka loket manual bagi warga.' },
            { t: 'Latih Relawan Muda Bantu Pedagang Senior', t_en: 'Send Youth Tutors for Seniors', d: 'Inklusif! +4% Kepuasan, -0.15T APBD.', d_en: 'Inclusive! +4% Approval, -0.15T APBD.', fx: { sat: 4, apbd: -0.15, risk: -3 }, news: 'Relawan digital mendampingi pedagang senior menggunakan sistem baru.' },
            { t: 'Paksa 100% Daring Tanpa Pengecualian', t_en: 'Force 100% Online Only', d: 'Efisien tapi meminggirkan. -4% Kepuasan, +0.15T APBD.', d_en: 'Efficient but alienates. -4% Approval, +0.15T APBD.', fx: { sat: -4, apbd: 0.15, risk: 3 }, news: 'Warga lansia kesulitan mengakses layanan wajib daring.' }
          ]
        },
        {
          id: 'route_hendra_ep2',
          year: 2,
          cat: 'JALUR TAKDIR • BABAK 2/3',
          cat_en: 'IDENTITY ROUTE • ACT 2/3',
          icon: '🌐',
          actor: 'Investor',
          title: 'Teknologi untuk Siapa?',
          title_en: 'Who Is Technology Really For?',
          text: 'Investor teknologi menawarkan proyek kamera AI mewah, sementara warga pinggiran masih kekurangan jaringan internet dasar dan penerangan jalan.',
          text_en: 'Tech vendors pitch pricey AI cameras while outer wards still lack basic internet and streetlights.',
          choices: [
            { t: 'Prioritaskan Wi-Fi Gratis & Lampu Jalan', t_en: 'Prioritize Free Wi-Fi & Streetlights', d: 'Teknologi yang terasa! +6% Kepuasan, -0.25T APBD.', d_en: 'Human tech! +6% Approval, -0.25T APBD.', fx: { sat: 6, apbd: -0.25, risk: -3 }, news: 'Kampung pinggiran kini terang dan terhubung internet publik gratis!' },
            { t: 'Uji Coba AI Kecil + Dana Desa Digital', t_en: 'Small AI Pilot + Digital Village', d: 'Seimbang & inovatif. +3% Kepuasan, -0.1T APBD.', d_en: 'Balanced & smart. +3% Approval, -0.1T APBD.', fx: { sat: 3, apbd: -0.1, risk: -1 }, news: 'Program percontohan kota cerdas merata mulai digulirkan.' },
            { t: 'Beli Paket Kamera AI Mewah Penuh', t_en: 'Buy Full Luxury AI Suite', d: 'Gengsi tinggi, rakyat bingung. -4% Kepuasan, -0.45T APBD, Risiko +4.', d_en: 'Flashy but costly. -4% Approval, -0.45T APBD, Risk +4.', fx: { sat: -4, apbd: -0.45, risk: 4 }, news: 'Belanja kamera mahal dikritik tak menyentuh kebutuhan dasar warga.' }
          ]
        },
        {
          id: 'route_hendra_ep3',
          year: 3,
          cat: 'JALUR TAKDIR • BABAK 3/3',
          cat_en: 'IDENTITY ROUTE • ACT 3/3',
          icon: '🚀',
          actor: 'Sekda',
          title: 'Klimaks: Aplikasi atau Manusia?',
          title_en: 'Climax: Apps or People?',
          text: 'Portal Transparansi Kota buatan Anda siap dibuka penuh — termasuk menampilkan proyek yang lambat dan keluhan warga secara real-time.',
          text_en: 'Your open city portal is ready to launch — exposing slow projects and live citizen complaints alike.',
          choices: [
            { t: 'Buka Penuh Tanpa Sensor Data!', t_en: 'Open Full Live Data Uncensored!', d: 'Terobosan bersejarah! +8% Kepuasan, Risiko -8.', d_en: 'Historic breakthrough! +8% Approval, Risk -8.', fx: { sat: 8, apbd: 0.1, risk: -8 }, news: 'Nusapura jadi kota percontohan transparansi digital terbaik!' },
            { t: 'Rilis Bertahap dengan Verifikasi Dinas', t_en: 'Roll Out Slowly with Verification', d: 'Aman & rapi. +4% Kepuasan, Risiko -3.', d_en: 'Safe & neat. +4% Approval, Risk -3.', fx: { sat: 4, apbd: 0.05, risk: -3 }, news: 'Portal data terbuka resmi beroperasi secara bertahap.' },
            { t: 'Sembunyikan Data Proyek yang Bermasalah', t_en: 'Hide Troubled Project Metrics', d: 'Kepercayaan digital runtuh. -6% Kepuasan, Risiko +6.', d_en: 'Digital trust breaks. -6% Approval, Risk +6.', fx: { sat: -6, apbd: 0, risk: 6 }, news: 'Aktivis menemukan data penting sengaja ditutupi di portal Smart City.' }
          ]
        }
      ]
    },
    farhan: {
      id: 'farhan',
      label: 'Jalur Empati & Nurani',
      labelEn: 'Empathy & Care Route',
      rivalName: 'Komite Utang Daerah',
      rivalRole: 'Penagih Defisit RSUD',
      accent: '#4ade80',
      episodes: [
        {
          id: 'route_farhan_ep1',
          year: 1,
          cat: 'JALUR TAKDIR • BABAK 1/3',
          cat_en: 'IDENTITY ROUTE • ACT 1/3',
          icon: '🏥',
          actor: 'Warga',
          title: 'Antrean IGD Malam Pelantikan',
          title_en: 'ER Queue on Inauguration Night',
          text: 'Malam pertama sebagai Walikota, RSUD melaporkan kekurangan obat esensial dan tempat tidur penuh. Komite Utang Daerah mengingatkan kas kesehatan sudah tipis.',
          text_en: 'First night as Mayor, the public hospital runs low on essential medicine while debt monitors warn of tight funds.',
          choices: [
            { t: 'Buka Dana Darurat & Borong Obat Esensial', t_en: 'Release Emergency Drug Funds', d: 'Nyawa nomor satu! +7% Kepuasan, -0.3T APBD.', d_en: 'Lives first! +7% Approval, -0.3T APBD.', fx: { sat: 7, apbd: -0.3, risk: -2 }, news: 'dr. Farhan membuka dana darurat agar tak satu pun pasien ditolak RSUD!' },
            { t: 'Kerja Sama Apotek & Relawan Medis', t_en: 'Partner Pharmacies & Volunteers', d: 'Hemat & efektif. +4% Kepuasan, -0.12T APBD.', d_en: 'Smart & caring. +4% Approval, -0.12T APBD.', fx: { sat: 4, apbd: -0.12, risk: -1 }, news: 'Jaringan relawan medis meringankan antrean IGD malam ini.' },
            { t: 'Tunda Belanja Obat Sampai Kas Masuk', t_en: 'Delay Supplies for Budget', d: 'Kas aman, empati terluka. -6% Kepuasan, Risiko +4.', d_en: 'Cash safe, trust hurt. -6% Approval, Risk +4.', fx: { sat: -6, apbd: 0, risk: 4 }, news: 'Warga kecewa melihat antrean obat RSUD tak kunjung teratasi.' }
          ]
        },
        {
          id: 'route_farhan_ep2',
          year: 2,
          cat: 'JALUR TAKDIR • BABAK 2/3',
          cat_en: 'IDENTITY ROUTE • ACT 2/3',
          icon: '💊',
          actor: 'Sekda',
          title: 'Tagihan RSUD & Godaan Belanja Sosial',
          title_en: 'Hospital Bills vs Budget Limits',
          text: 'Kebaikan hati Anda membuat banyak pasien luar kota ikut berobat gratis. Kini Komite Utang Daerah mengancam membekukan plafon obat bila tidak ada aturan baru.',
          text_en: 'Generous free care drew patients from nearby towns. Now debt monitors threaten to freeze drug credit.',
          choices: [
            { t: 'Rapikan Sistem Rujukan & Kartu Warga', t_en: 'Tighten Referral & Resident Card', d: 'Adil & sehat fiskal! +4% Kepuasan, +0.2T APBD, Risiko -4.', d_en: 'Fair & sustainable! +4% Approval, +0.2T APBD, Risk -4.', fx: { sat: 4, apbd: 0.2, risk: -4 }, news: 'Sistem rujukan rapi menyelamatkan layanan kesehatan gratis bagi warga kota.' },
            { t: 'Galang Dana Gotong Royong & CSR RS', t_en: 'Launch Civic Care & CSR Fund', d: 'Beban terbagi. +5% Kepuasan, +0.1T APBD.', d_en: 'Shared care. +5% Approval, +0.1T APBD.', fx: { sat: 5, apbd: 0.1, risk: -2 }, news: 'Mitra usaha ikut menopang kas layanan kesehatan warga kurang mampu.' },
            { t: 'Bayar Semua Tanpa Seleksi (Defisit!)', t_en: 'Pay Everything Unchecked (Deficit!)', d: 'Sangat populer, kas bocor. +6% Kepuasan, -0.55T APBD, Risiko +5.', d_en: 'Loved, coffers drain. +6% Approval, -0.55T APBD, Risk +5.', fx: { sat: 6, apbd: -0.55, risk: 5 }, news: 'Pengamat memperingatkan kas kesehatan kota berada di ambang defisit.' }
          ]
        },
        {
          id: 'route_farhan_ep3',
          year: 3,
          cat: 'JALUR TAKDIR • BABAK 3/3',
          cat_en: 'IDENTITY ROUTE • ACT 3/3',
          icon: '🩺',
          actor: 'DPRD',
          title: 'Klimaks: RS Rakyat Modern atau Kas Aman?',
          title_en: 'Climax: People’s Hospital or Safe Coffers?',
          text: 'Keputusan terbesar masa jabatan Anda: membangun sayap baru layanan anak & ibu gratis sekaligus merapikan tata kelola agar kota tetap kuat.',
          text_en: 'Your defining choice: build a free maternal-child wing while keeping the city fiscally sound.',
          choices: [
            { t: 'Bangun Bertahap + Transparansi Biaya', t_en: 'Build in Phases + Open Ledger', d: 'Warisan sempurna! +7% Kepuasan, -0.2T APBD, Risiko -6.', d_en: 'Perfect legacy! +7% Approval, -0.2T APBD, Risk -6.', fx: { sat: 7, apbd: -0.2, risk: -6 }, news: 'Sayap Ibu & Anak RSUD resmi dibangun tanpa membahayakan kas kota!' },
            { t: 'Perkuat Puskesmas Keliling Dulu', t_en: 'Expand Mobile Clinics First', d: 'Hemat & dekat warga. +4% Kepuasan, -0.1T APBD.', d_en: 'Smart & close to homes. +4% Approval, -0.1T APBD.', fx: { sat: 4, apbd: -0.1, risk: -2 }, news: 'Armada klinik keliling menjangkau seluruh pelosok Nusapura.' },
            { t: 'Hapus Program Sosial Demi Surplus', t_en: 'Cut Social Programs for Surplus', d: 'Nurani terkhianati. -7% Kepuasan, +0.4T APBD, Risiko +5.', d_en: 'Betrays your oath. -7% Approval, +0.4T APBD, Risk +5.', fx: { sat: -7, apbd: 0.4, risk: 5 }, news: 'Warga kaget dokter rakyat akhirnya memangkas program kesehatan gratis.' }
          ]
        }
      ]
    }
  };

  function getGameState() {
    return (typeof state !== 'undefined' && state) ? state : null;
  }

  function getActiveRoute() {
    const s = getGameState();
    const id = (s && (s.selectedMayor || (s.mayorCandidate && s.mayorCandidate.id))) || 'ardhan';
    return ROUTES[id] || ROUTES.ardhan;
  }

  // Returns a guaranteed Identity Route episode (Yr 1 beat 1 after tutorial, Yr 2 beat 0, Yr 3 beat 0)
  function getGuaranteedEpisode(year, eventIdx, usedIds) {
    const targetIdx = (year === 1) ? 1 : 0;
    if (eventIdx !== targetIdx) return null;
    const route = getActiveRoute();
    const ep = route.episodes.find(e => e.year === year);
    if (!ep) return null;
    if (Array.isArray(usedIds) && usedIds.includes(ep.id)) return null;
    return ep;
  }

  function buildVerdictHtml(isEn) {
    const s = getGameState();
    const route = getActiveRoute();
    const used = (s && Array.isArray(s.usedEventIds)) ? s.usedEventIds : [];
    const done = route.episodes.filter(e => used.includes(e.id)).length;
    const sat = s && s.sat != null ? Math.round(s.sat) : 60;
    const apbd = s && s.apbd != null ? Number(s.apbd) : 2;
    const status = (sat >= 65 && apbd >= 1.5)
      ? (isEn ? 'Mastered personal flaw!' : 'Kelemahan mulai tertaklukkan!')
      : (isEn ? 'Still tested by rival.' : 'Masih diuji rival utama.');
    return `
      <div style="margin-top:8px;padding:7px 10px;border-radius:8px;background:rgba(15,23,42,0.08);border-left:3px solid ${route.accent};font-size:11px;color:#1c1917;line-height:1.35;">
        <b>🎭 ${isEn ? route.labelEn : route.label}</b> (${done}/3 ${isEn ? 'Acts' : 'Babak'})<br/>
        <span style="color:#57534e;">${isEn ? 'Rival:' : 'Rival Utama:'} <b>${route.rivalName}</b> — ${status}</span>
      </div>
    `;
  }

  return {
    ROUTES,
    getActiveRoute,
    getGuaranteedEpisode,
    buildVerdictHtml
  };
})();

window.MayorRoutes = MayorRoutes;

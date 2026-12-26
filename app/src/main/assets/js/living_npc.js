/**
 * Living NPC & Soul Engine for Walikota Simulator (Nusapura) v2
 * Modules:
 * 1. Consistent Illustrated Portraits (6 NPC + 5 Mayoral Candidates + 4 Vice-Mayoral Running Mates)
 * 2. Candidate Human Weaknesses & Dynamic Difficulty Escalation Profile
 * 3. Drama Segitiga, Incoming Reactive Memos & 12-Citizen "Jejak Manusia" 2-Stage Memory Echoes
 * 4. 10 Rotating 2-Round NPC Confrontation Scenarios (dprd, investor, aktivis, sekda, wakil)
 * 5. Personalized Campaign Rival Attacks + Interactive Mini Debate
 * 6. Ambient Reactive City Mood, Live 5-District Mini-Ticker & Auto Year-End Warta Nusapura with Next-Year Focus Choice
 */

const LivingNPC = (function () {
  const VER = '20261226';

  const PORTRAITS = {
    walikota: `images/portraits/walikota.jpg?v=${VER}`,
    wakil:    `images/portraits/wakil.jpg?v=${VER}`,
    dprd:     `images/portraits/dprd.jpg?v=${VER}`,
    sekda:    `images/portraits/sekda.jpg?v=${VER}`,
    investor: `images/portraits/investor.jpg?v=${VER}`,
    aktivis:  `images/portraits/aktivis.jpg?v=${VER}`
  };

  const CAND_PORTRAITS = {
    ardhan: `images/portraits/cand_ardhan.jpg?v=${VER}`,
    dian:   `images/portraits/cand_dian.jpg?v=${VER}`,
    tari:   `images/portraits/cand_tari.jpg?v=${VER}`,
    hendra: `images/portraits/cand_hendra.jpg?v=${VER}`,
    farhan: `images/portraits/cand_farhan.jpg?v=${VER}`
  };

  const VICE_PORTRAITS = {
    syarifuddin:   `images/portraits/vice_bambang.jpg?v=${VER}`,
    dr_anindya:    `images/portraits/vice_laksmi.jpg?v=${VER}`,
    hendra_wijaya: `images/portraits/vice_dr_sutrisno.jpg?v=${VER}`,
    kh_mansyur:    `images/portraits/vice_agus_mulyana.jpg?v=${VER}`
  };

  const CAND_WEAKNESSES = {
    ardhan: {
      id: 'Perfeksionis tata kota — kerap lambat berkompromi dengan fraksi politik.',
      en: 'Urban perfectionist — slow to compromise with council factions.',
      attackId: 'Rencana tata kota Ardhan cantik di kertas, tapi banjir masih masuk ke rumah warga tiap hujan deras!',
      attackEn: 'Ardhan’s masterplans look great on paper, yet floods still hit homes every heavy rain!'
    },
    dian: {
      id: 'Terlalu disiplin fiskal — rawan dianggap kurang peka saat warga butuh subsidi cepat.',
      en: 'Strict fiscal hawk — risks appearing cold when families need quick relief.',
      attackId: 'Bu Dian sibuk menyeimbangkan tabel APBD, sementara harga beras dan cabai di pasar terus mencekik ibu-ibu!',
      attackEn: 'Dian obsesses over balance sheets while rice and chili prices squeeze households!'
    },
    tari: {
      id: 'Keras pada aturan hukum — birokrasi dan investor kadang merasa terintimidasi.',
      en: 'Unbending legalist — bureaucrats and investors sometimes feel intimidated.',
      attackId: 'Terlalu banyak meja diancam pasal hukum oleh Bu Tari sampai proyek dan izin usaha jalan di tempat!',
      attackEn: 'Too many legal threats under Tari have slowed permits and local projects to a crawl!'
    },
    hendra: {
      id: 'Terlalu fokus solusi digital — warga lansia dan pasar tradisional kerap tertinggal.',
      en: 'Digital-first mindset — seniors and traditional markets risk being left behind.',
      attackId: 'Kota tidak cukup dibangun dengan aplikasi keren ala Hendra. Warga butuh jalan mulus dan lapangan kerja nyata!',
      attackEn: 'A city cannot run on flashy apps alone. Citizens need smooth roads and real jobs!'
    },
    farhan: {
      id: 'Berhati lembut pada isu sosial — sering tergoda belanja berlebih demi menolong warga.',
      en: 'Deeply empathetic — tempted to overspend to help vulnerable citizens.',
      attackId: 'Niat baik dr. Farhan patut diapresiasi, tapi kalau APBD terus terkuras, siapa yang bayar utang kota tahun depan?',
      attackEn: 'Dr. Farhan’s empathy is admirable, but who pays the city’s deficit next year?'
    }
  };

  const DIFFICULTY_PROFILES = {
    easy:    { label: 'Ramah Cerita', dprdAggression: 0.7, memoFreq: 0.45, rivalAtkPenalty: -0.6, labelEn: 'Story Mode' },
    normal:  { label: 'Seimbang', dprdAggression: 1.0, memoFreq: 0.65, rivalAtkPenalty: -1.1, labelEn: 'Balanced' },
    hard:    { label: 'Ketat', dprdAggression: 1.35, memoFreq: 0.85, rivalAtkPenalty: -1.8, labelEn: 'Tough' },
    extreme: { label: 'Ganas', dprdAggression: 1.65, memoFreq: 1.0, rivalAtkPenalty: -2.4, labelEn: 'Brutal' }
  };

  const STORY_ARCS = [
    { act: 1, title: 'Babak I: Uji Stabilitas', titleEn: 'Act I: Trial of Trust', theme: 'Buktikan Anda bukan sekadar janji kampanye.', themeEn: 'Prove you are more than campaign slogans.', color: '#38bdf8' },
    { act: 2, title: 'Babak II: Pembangunan vs Warga', titleEn: 'Act II: Growth vs People', theme: 'Setiap proyek besar selalu meminta pengorbanan.', themeEn: 'Every major project carries a human cost.', color: '#fbbf24' },
    { act: 3, title: 'Babak III: Tekanan & Integritas', titleEn: 'Act III: Pressure & Integrity', theme: 'Parlemen, modal, dan suara jalanan menguji Anda.', themeEn: 'Council, capital, and the streets test your spine.', color: '#f87171' },
    { act: 4, title: 'Babak IV: Warisan & Pilkada', titleEn: 'Act IV: Legacy & Re-election', theme: 'Warga mengingat siapa Anda di saat tersulit.', themeEn: 'Citizens remember who you were when it mattered.', color: '#4ade80' }
  ];

  // 12 named Indonesian citizens with true 2-stage follow-up memory
  const CITIZEN_ECHOES = [
    { id: 'siti', name: 'Bu Siti', role: 'Pedagang Pasar Sentral', key: 'aktivis', good: 'Terima kasih Walikota, lapak kami sekarang lebih rapi dan ramai pembeli.', bad: 'Walikota, pembeli makin sepi sejak biaya pasar naik. Tolong ingat kami.', followPromised: 'Kami masih pegang janji Anda bulan lalu soal lapak pasar, Bu/Pak Wali.', followPatient: 'Kami masih bersabar menunggu kabar baik pasar Sentral, seperti pesan Anda kemarin.' },
    { id: 'joko', name: 'Pak Joko', role: 'Pengemudi Angkot', key: 'wakil', good: 'Jalanan mulai halus, tarikan hari ini lumayan buat bayar sekolah anak.', bad: 'Macet dan banjir makin parah di jalur timur. Kami butuh kepastian.', followPromised: 'Benar kata Anda — sekarang kami menagih perbaikan jalur timur itu dengan hati tenang.', followPatient: 'Sudah sebulan kami sabar di kemacetan, semoga anggaran jalan segera turun.' },
    { id: 'raka', name: 'Raka Pratama', role: 'Mahasiswa Beasiswa', key: 'sekda', good: 'Program bantuan pendidikan sangat membantu keluarga saya bertahan semester ini.', bad: 'Banyak teman saya cemas beasiswa dipangkas demi proyek besar kota.', followPromised: 'Janji Anda soal beasiswa jadi penyemangat satu angkatan kami di kampus.', followPatient: 'Kami tetap sabar menunggu kepastian daftar beasiswa semester depan.' },
    { id: 'dewi', name: 'Bu Dewi', role: 'Kader Posyandu', key: 'aktivis', good: 'Alat kesehatan puskesmas keliling sudah turun. Ibu-ibu di kampung senang sekali.', bad: 'Antrean layanan kesehatan makin panjang, kami butuh tambahan tenaga medis.', followPromised: 'Ibu-ibu Posyandu tersenyum dengar kabar Anda akan memperjuangkan tenaga medis.', followPatient: 'Kami catat pesan sabar Anda. Semoga bidan tambahan segera tiba.' },
    { id: 'slamet', name: 'Pak Slamet', role: 'Nelayan Bahari', key: 'aktivis', good: 'Harga es balok dan solar lebih terkendali. Hasil melaut minggu ini cukup!', bad: 'Tanggul pelabuhan bocor lagi saat pasang tinggi. Perahu kami rawan rusak.', followPromised: 'Nelayan Bahari siap gotong royong mengawal janji perbaikan tanggul Anda.', followPatient: 'Ombak musim ini tinggi, kami masih menanti giliran anggaran pesisir.' },
    { id: 'nadia', name: 'Nadia Kusuma', role: 'Pelaku UMKM Kuliner', key: 'investor', good: 'Izin usaha digital jauh lebih cepat, gerai kedua saya akhirnya resmi buka!', bad: 'Biaya sewa dan retribusi terasa berat bagi usaha kecil baru seperti kami.', followPromised: 'Terima kasih sempat menanggapi — teman-teman UMKM ikut menaruh harapan pada Anda.', followPatient: 'Kami tahan ekspansi dulu sambil menunggu sinyal keringanan pajak UMKM.' },
    { id: 'hendri', name: 'Hendra Gunawan', role: 'Ketua RT Bukit Asri', key: 'wakil', good: 'Pohon rindang baru sudah ditanam di bukit, udara pagi terasa jauh lebih segar.', bad: 'Longsor kecil mulai mengancam lereng belakang. Warga butuh talud cepat.', followPromised: 'Warga RT sudah berkumpul bahas tindak lanjut janji penguatan lereng Anda.', followPatient: 'Kami berjaga malam saat hujan sambil menunggu tim teknis kota turun.' },
    { id: 'ratna', name: 'Bu Ratna', role: 'Guru SD Negeri', key: 'sekda', good: 'Renovasi ruang kelas berjalan mulus, anak-anak belajar lebih fokus sekarang.', bad: 'Atap dua kelas masih bocor saat hujan deras. Mohon jangan dilupakan.', followPromised: 'Murid-murid bersorak saat saya sampaikan pesan dukungan dari Walikota.', followPatient: 'Kami pakai ember sementara di sudut kelas sambil menunggu jadwal renovasi.' },
    { id: 'budi', name: 'Budi Santoso', role: 'Buruh Pabrik Cakrawala', key: 'investor', good: 'Lembur dibayar tepat waktu dan angkutan pekerja jauh lebih aman.', bad: 'Rumor pemutusan kerja mulai beredar di kawasan industri timur.', followPromised: 'Pekerja menghargai sikap tegas Anda menjaga hak kami di depan pengusaha.', followPatient: 'Semoga perundingan upah minggu depan membawa kabar menenangkan.' },
    { id: 'wulan', name: 'Wulan Sari', role: 'Relawan Bank Sampah', key: 'aktivis', good: 'Program pilah sampah mulai jalan di tiga kelurahan. Kota terasa lebih bersih!', bad: 'Tumpukan sampah di sudut pasar belum terangkut dua hari ini.', followPromised: 'Komunitas hijau siap jadi mitra langsung program kebersihan yang Anda janjikan.', followPatient: 'Kami bantu pilah mandiri dulu sambil menunggu armada angkut tambahan.' },
    { id: 'arif', name: 'Arif Rahman', role: 'Wartawan Lokal', key: 'dprd', good: 'Keterbukaan data proyek tahun ini dipuji banyak redaksi independen.', bad: 'Warga bertanya-tanya soal keterlambatan laporan serapan anggaran kuartal ini.', followPromised: 'Redaksi mencatat komitmen transparansi Anda — siap kami kawal positif.', followPatient: 'Publik menunggu jadwal konferensi pers berikutnya agar rumor tidak liar.' },
    { id: 'lestari', name: 'Mbak Lestari', role: 'Perawat RSUD', key: 'sekda', good: 'Stok obat esensial lengkap bulan ini, pelayanan IGD jauh lebih lega.', bad: 'Beban kerja shift malam makin berat sejak lonjakan pasien musim hujan.', followPromised: 'Terima kasih sudah peduli pada tenaga kesehatan — semangat kami ikut naik.', followPatient: 'Kami tetap siaga di IGD sambil menanti tambahan perawat kontrak.' }
  ];

  const NPC_META = {
    wakil:    { name: 'Wakil Walikota', role: 'Rekan Koalisi & Lapangan', color: '#2dd4bf' },
    dprd:     { name: 'Ketua DPRD', role: 'Pimpinan Parlemen Kota', color: '#f87171' },
    sekda:    { name: 'Sekda Kota', role: 'Panglima Birokrasi & APBD', color: '#93c5fd' },
    investor: { name: 'Konsorsium Pengusaha', role: 'Investor & Pengembang', color: '#fbbf24' },
    aktivis:  { name: 'Koalisi Warga & Aktivis', role: 'Suara Jalanan & Lingkungan', color: '#4ade80' },
    walikota: { name: 'Walikota', role: 'Kepala Daerah Nusapura', color: '#fde047' }
  };

  const RIVAL_MAP = {
    investor: 'aktivis',
    aktivis:  'investor',
    dprd:     'wakil',
    sekda:    'dprd',
    wakil:    'dprd'
  };

  // 10 Rotating Confrontations (2 per core NPC)
  const CONFRONTATIONS = [
    {
      id: 'dprd_budget', key: 'dprd', title: 'Sidang Tertutup Ketua DPRD', titleEn: 'Closed-Door Council Hearing',
      rounds: [
        {
          line: 'Anggaran yang Anda ajukan belum terasa adil bagi semua fraksi. Apa alasan saya harus mengetuk palu hari ini?',
          lineEn: 'Your budget does not satisfy all factions. Why should I approve it today?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Ini kebutuhan darurat rakyat, fraksi tak boleh menyandera kota.', textEn: 'This is urgent for citizens; factions cannot stall the city.', meter: 12, reply: 'Berani juga Anda bicara langsung. Baik, lanjut ke poin berikut.', replyEn: 'Bold answer. Next point.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kita buka ruang revisi kecil agar program daerah pemilihan tetap masuk.', textEn: 'Let us open minor revisions for district priorities.', meter: 20, reply: 'Nah, ini bahasa politik yang dewasa. Saya dengarkan.', replyEn: 'Now that is mature politics.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Saya bawa data serapan APBD transparan agar semua fraksi aman di audit.', textEn: 'I brought clean APBD data so everyone stays audit-safe.', meter: 16, reply: 'Bagus, angka bersih mengurangi risiko politik kami.', replyEn: 'Clean numbers reduce risk.' }
          ]
        },
        {
          line: 'Kalau publik mengkritik keputusan ini minggu depan, siapa yang pasang badan?',
          lineEn: 'If the public pushes back next week, who takes the heat?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Saya berdiri di depan sebagai Walikota. Dewan cukup mengawal pengawasan.', textEn: 'I stand in front as Mayor. Council handles oversight.', meter: 22, reply: 'Komitmen seperti itu jarang saya dengar di ruangan ini.', replyEn: 'Rare to hear real ownership.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kita gelar konferensi pers bersama agar citra eksekutif dan dewan sama-sama kuat.', textEn: 'Hold a joint press briefing so both branches look united.', meter: 18, reply: 'Cerdas. Stabilitas koalisi terjaga.', replyEn: 'Smart move.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Kita buka kanal aduan publik agar kritik berubah jadi perbaikan.', textEn: 'Open a feedback channel to turn criticism into fixes.', meter: 14, reply: 'Cukup masuk akal. Mari kita lihat hasilnya.', replyEn: 'Reasonable enough.' }
          ]
        }
      ]
    },
    {
      id: 'dprd_perda', key: 'dprd', title: 'Lobi Fraksi Soal Raperda', titleEn: 'Faction Lobby on Ordinance',
      rounds: [
        {
          line: 'Beberapa anggota fraksi mengancam walk-out kalau pasal penertiban baru tidak diperlunak.',
          lineEn: 'Several members threaten a walk-out unless the new rule is softened.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Aturan ini melindungi keselamatan kota. Silakan catat nama yang menolak.', textEn: 'This protects city safety. Voters will remember who stalls.', meter: 10, reply: 'Tajam sekali. Tapi Anda tahu risikonya di paripurna.', replyEn: 'Sharp. You know the risks.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kita tambah masa transisi 6 bulan agar pelaku kecil sempat menyesuaikan.', textEn: 'Add a 6-month grace period for small businesses.', meter: 24, reply: 'Cukup adil! Saya yakin fraksi mau ikut meneken.', replyEn: 'Fair! Factions will sign.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Ajak ketua fraksi meninjau langsung lokasi terdampak besok pagi.', textEn: 'Bring faction leaders on a site visit tomorrow.', meter: 18, reply: 'Melihat langsung memang sering meluluhkan sikap keras.', replyEn: 'Seeing firsthand softens stances.' }
          ]
        },
        {
          line: 'Bagaimana soal pengawasan pelaksanaannya agar tak tebang pilih?',
          lineEn: 'How do we prevent selective enforcement?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Semua pelanggaran dipublikasikan di portal terbuka setiap bulan.', textEn: 'Publish all violations on an open monthly portal.', meter: 20, reply: 'Transparansi seperti itu sulit dibantah siapa pun.', replyEn: 'Hard to argue with transparency.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Bentuk tim gabungan eksekutif, dewan, dan tokoh masyarakat.', textEn: 'Form a joint oversight panel with community leaders.', meter: 18, reply: 'Solusi yang menyejukkan semua pihak.', replyEn: 'Calms all sides.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Mulai dari teguran tertulis bertahap sebelum sanksi denda penuh.', textEn: 'Phase in written warnings before full fines.', meter: 16, reply: 'Pendekatan humanis yang tepat.', replyEn: 'Balanced humane approach.' }
          ]
        }
      ]
    },
    {
      id: 'investor_permit', key: 'investor', title: 'Negosiasi Meja Konsorsium', titleEn: 'Investor Roundtable',
      rounds: [
        {
          line: 'Kami siap mengucurkan modal besar di Cakrawala, tapi perizinan lambat dan aturan lingkungan terlalu ketat.',
          lineEn: 'We want to invest heavily in Cakrawala, but permits feel slow.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Standar lingkungan tak bisa ditawar. Yang dipercepat hanya izin digital.', textEn: 'Green standards stay firm; only digital permits speed up.', meter: 15, reply: 'Keras tapi jelas. Modal menyukai kepastian.', replyEn: 'Clear rules beat uncertainty.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Insentif pajak 2 tahun dengan syarat 60% tenaga kerja warga lokal.', textEn: '2-year tax break if 60% of hires are local.', meter: 22, reply: 'Tawaran adil dan bagus bagi citra kami!', replyEn: 'Fair deal!' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Bentuk desk investasi khusus agar proyek jalan bertahap.', textEn: 'Create a joint investment desk for phased rollout.', meter: 18, reply: 'Langkah terukur. Rekan saya akan senang.', replyEn: 'Measured move.' }
          ]
        },
        {
          line: 'Bagaimana menjamin proyek tidak mandek karena protes warga?',
          lineEn: 'How do we prevent protests from stalling the build?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Selama izin sah dan CSR dipenuhi, pemkot menjamin kepastian hukum.', textEn: 'Honor permits and CSR, and City Hall protects certainty.', meter: 20, reply: 'Itu jaminan yang kami butuhkan. Sepakat!', replyEn: 'Deal!' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Sisihkan 5% dana untuk ruang terbuka & dialog rutin dengan RT setempat.', textEn: 'Set aside 5% for parks and neighborhood dialogues.', meter: 24, reply: 'Cerdas! Risiko sosial turun drastis.', replyEn: 'Smart!' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Publikasikan dampak lingkungan secara terbuka sejak awal.', textEn: 'Publish the impact study upfront.', meter: 14, reply: 'Cukup membantu meredam rumor.', replyEn: 'Helps calm rumors.' }
          ]
        }
      ]
    },
    {
      id: 'investor_wage', key: 'investor', title: 'Rapat Upah & Iklim Usaha', titleEn: 'Wage & Business Climate',
      rounds: [
        {
          line: 'Kenaikan upah tahun ini berpotensi memicu sebagian pabrik memindahkan operasional ke luar kota.',
          lineEn: 'Rising wages may push some factories to relocate.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Kesejahteraan buruh wajib dijaga. Produktivitas bisa kita dorong bareng.', textEn: 'Protect worker pay; raise productivity together.', meter: 12, reply: 'Sikap prinsipil, walau margin kami makin sempit.', replyEn: 'Principled stance.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kita imbangi kenaikan upah dengan diskon retribusi logistik pelabuhan.', textEn: 'Offset wages with port logistics fee rebates.', meter: 24, reply: 'Solusi win-win yang jarang kami temukan!', replyEn: 'True win-win!' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Buka pelatihan vokasi gratis agar kualitas tenaga kerja lokal naik.', textEn: 'Fund free vocational training to boost output.', meter: 18, reply: 'Investasi jangka panjang yang menarik.', replyEn: 'Solid long-term play.' }
          ]
        },
        {
          line: 'Maukah Anda menjamin tidak ada pungutan liar di lapangan?',
          lineEn: 'Can you guarantee zero informal levies?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Saya pasang kanal aduan langsung ke meja saya — pelaku langsung dicopot.', textEn: 'Direct hotline to my desk; offenders are removed.', meter: 22, reply: 'Itu yang membuat investor berani menetap!', replyEn: 'That earns trust.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Semua transaksi dipindah ke sistem nontunai tanpa tatap muka.', textEn: 'Move every fee to cashless online payment.', meter: 20, reply: 'Praktis dan langsung memangkas celah.', replyEn: 'Practical fix.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Lakukan evaluasi berkala bersama asosiasi usaha tiap kuartal.', textEn: 'Run quarterly reviews with trade groups.', meter: 15, reply: 'Bagus untuk komunikasi rutin.', replyEn: 'Good communication.' }
          ]
        }
      ]
    },
    {
      id: 'aktivis_banner', key: 'aktivis', title: 'Dialog Terbuka Bersama Warga', titleEn: 'Townhall with Activists',
      rounds: [
        {
          line: 'Spanduk kami di depan Balaikota bukan untuk rusuh — warga hanya lelah janji tanpa bukti.',
          lineEn: 'Our banners are not for chaos — citizens are tired of empty promises.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Sebutkan 3 masalah paling mendesak sekarang, saya catat tanpa perantara.', textEn: 'Give me the top 3 urgent issues right now.', meter: 22, reply: 'Akhirnya pemimpin yang mau mendengar langsung.', replyEn: 'Finally someone listens.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Bentuk tim warga-pemkot untuk memantau anggaran proyek minggu depan.', textEn: 'Form a joint citizen-city budget watch team.', meter: 24, reply: 'Itu langkah nyata yang kami tunggu!', replyEn: 'Real step!' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'APBD terbatas, tapi saya buka data prioritas agar kalian ikut mengawasi.', textEn: 'APBD is tight, so I will open priority data.', meter: 16, reply: 'Jujur lebih baik dari janji manis.', replyEn: 'Honesty beats slogans.' }
          ]
        },
        {
          line: 'Maukah Anda turun ke lapangan akhir pekan ini tanpa pengawalan berlebihan?',
          lineEn: 'Will you walk our neighborhood this weekend without heavy security?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Siap. Sabtu pagi saya datang langsung melihat kondisinya.', textEn: 'Yes. Saturday morning I will walk it myself.', meter: 24, reply: 'Warga akan menghargai kehadiran Anda.', replyEn: 'Citizens respect that.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Saya datang bersama Wakil dan dinas terkait agar perbaikan langsung jalan.', textEn: 'Bring my Deputy & agencies to start fixes.', meter: 20, reply: 'Biar tidak berhenti di foto saja!', replyEn: 'Action over photos.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Mulai dari forum RW terbuka supaya semua suara tertampung.', textEn: 'Start with an open neighborhood forum.', meter: 14, reply: 'Cukup adil sebagai langkah awal.', replyEn: 'Fair start.' }
          ]
        }
      ]
    },
    {
      id: 'aktivis_green', key: 'aktivis', title: 'Protes Ruang Terbuka Hijau', titleEn: 'Green Space Protest',
      rounds: [
        {
          line: 'Pohon-pohon tua di Bukit Asri terancam hilang demi pelebaran jalan. Di mana nurani tata kota?',
          lineEn: 'Old trees in Bukit Asri face removal for road widening.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Pekerjaan saya hentikan sementara sampai kajian lingkungan ulang selesai.', textEn: 'I pause the work until a fresh green audit finishes.', meter: 24, reply: 'Keberanian seperti itu mengembalikan harapan kami!', replyEn: 'Hope restored!' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Setiap 1 pohon ditebang diganti 5 pohon baru di taman sekitar.', textEn: 'Replant 5 new trees for every tree cleared.', meter: 18, reply: 'Lumayan, asal diawasi ketat sampai hidup.', replyEn: 'Acceptable if monitored.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Ubah desain jalur menjadi melingkar agar pohon utama tetap selamat.', textEn: 'Redesign the lane to spare the oldest trees.', meter: 22, reply: 'Solusi kreatif yang sangat kami dukung.', replyEn: 'Creative solution.' }
          ]
        },
        {
          line: 'Siapa yang menjamin aturan itu tetap dijalankan kontraktor di lapangan?',
          lineEn: 'Who ensures contractors obey it on-site?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Denda kontrak otomatis bila merusak satu pun zona lindung.', textEn: 'Automatic contract fines for protected-zone damage.', meter: 22, reply: 'Tegas dan adil. Terima kasih, Walikota.', replyEn: 'Firm and fair.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Relawan hijau kami beri kartu akses pengawasan langsung di lokasi.', textEn: 'Issue green volunteers direct site-watch passes.', meter: 20, reply: 'Kami siap turun membantu!', replyEn: 'Count us in.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Wajibkan laporan foto mingguan di laman resmi kota.', textEn: 'Require weekly public photo updates.', meter: 15, reply: 'Transparansi membantu menjaga kepercayaan.', replyEn: 'Helps build trust.' }
          ]
        }
      ]
    },
    {
      id: 'sekda_audit', key: 'sekda', title: 'Peringatan Dini Audit APBD', titleEn: 'Early APBD Audit Alert',
      rounds: [
        {
          line: 'Serapan anggaran kuartal ini meleset tipis. Jika dibiarkan, opini audit BPK kita bisa turun.',
          lineEn: 'Budget absorption slipped this quarter. Our audit rating is at risk.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Panggil kepala dinas paling lambat besok pagi. Target harus dikejar.', textEn: 'Summon lagging agency heads tomorrow morning.', meter: 20, reply: 'Siap, surat panggilan segera saya terbitkan hari ini.', replyEn: 'Summons going out today.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Realokasi dana macet ke program perbaikan jalan & kesehatan mendesak.', textEn: 'Reallocate stalled funds to urgent roads & clinics.', meter: 24, reply: 'Langkah brilian — serapan naik sekaligus rakyat terbantu.', replyEn: 'Smart reallocation.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Minta pendampingan teknis BPKP lebih awal agar bebas temuan.', textEn: 'Request early BPKP technical guidance.', meter: 18, reply: 'Sangat bijak, risiko temuan turun drastis.', replyEn: 'Reduces audit risk.' }
          ]
        },
        {
          line: 'Bagaimana bila ada kepala dinas senior yang masih enggan berubah?',
          lineEn: 'What if a senior agency head resists change?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Mutasi berbasis kinerja berlaku untuk semua, tanpa terkecuali.', textEn: 'Merit-based rotation applies to everyone.', meter: 22, reply: 'Birokrasi akan langsung menangkap pesan tegas Anda.', replyEn: 'Clear message received.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Beri masa evaluasi 60 hari dengan mentor muda dari Bappeda.', textEn: 'Give a 60-day review paired with a Bappeda mentor.', meter: 18, reply: 'Adil dan meminimalkan gejolak internal.', replyEn: 'Fair and stable.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Mulai dari penghargaan kinerja untuk dinas terbaik sebagai teladan.', textEn: 'Spotlight top agencies to inspire others.', meter: 15, reply: 'Pendekatan halus yang cukup efektif.', replyEn: 'Gentle nudge.' }
          ]
        }
      ]
    },
    {
      id: 'sekda_asn', key: 'sekda', title: 'Moral ASN & Beban Layanan', titleEn: 'Civil Servant Morale',
      rounds: [
        {
          line: 'Antrean layanan kependudukan melonjak, sementara pegawai loket mulai kelelahan.',
          lineEn: 'Service queues are surging and front-desk staff are burning out.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Terapkan antrean daring penuh mulai bulan depan tanpa alasan.', textEn: 'Roll out full online booking next month.', meter: 18, reply: 'Tantangannya besar di pelatihan, tapi sangat layak dikejar.', replyEn: 'Ambitious but worth it.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Tambah shift sore dengan insentif lembur layak bagi petugas loket.', textEn: 'Add evening shifts with fair overtime pay.', meter: 22, reply: 'Pegawai pasti lega dan antrean langsung terurai.', replyEn: 'Staff relieved.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Buka mobil layanan keliling di dua kecamatan tersibuk.', textEn: 'Deploy mobile service vans to busy districts.', meter: 20, reply: 'Warga pinggiran pasti sangat terbantu!', replyEn: 'Outer districts win.' }
          ]
        },
        {
          line: 'Apakah kita perkenalkan survei kepuasan warga di tiap loket?',
          lineEn: 'Should we add citizen satisfaction kiosks at each desk?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Wajib dipasang dan hasilnya terbuka tiap minggu.', textEn: 'Install them with weekly public scores.', meter: 20, reply: 'Disiplin pelayanan langsung meningkat tajam.', replyEn: 'Service sharpens fast.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Pasang sebagai alat evaluasi pembinaan, bukan langsung hukuman.', textEn: 'Use scores for coaching, not instant punishment.', meter: 22, reply: 'Pegawai jauh lebih mau menerimanya dengan lapang.', replyEn: 'Staff accept it.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Uji coba di satu kecamatan percontohan dulu.', textEn: 'Pilot in one model district first.', meter: 16, reply: 'Rapi dan terukur.', replyEn: 'Neat and measured.' }
          ]
        }
      ]
    },
    {
      id: 'wakil_turbulence', key: 'wakil', title: 'Beda Pendapat dengan Wakil', titleEn: 'Friction with Running Mate',
      rounds: [
        {
          line: 'Jujur, tim lapangan merasa keputusan besar kemarin diputuskan terlalu cepat tanpa mendengar masukan kami.',
          lineEn: 'Honestly, our field team felt left out of yesterday’s big decision.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Saat darurat saya harus cepat. Tapi lain kali saya kabari Anda duluan.', textEn: 'Emergencies demand speed, but I will loop you in first.', meter: 18, reply: 'Terima kasih sudah jujur. Itu saja sudah menenangkan tim.', replyEn: 'Thanks for the honesty.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Mari kita jadwalkan kopi pagi 15 menit tiap Senin khusus menyamakan langkah.', textEn: '15-minute Monday coffee to stay fully aligned.', meter: 24, reply: 'Ide sederhana tapi penting sekali untuk kekompakan kita!', replyEn: 'Simple and vital.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Saya beri Anda mandat memimpin langsung tindak lanjut di lapangan.', textEn: 'I grant you full mandate to lead field execution.', meter: 22, reply: 'Siap! Kepercayaan Anda tidak akan saya sia-siakan.', replyEn: 'I will not let you down.' }
          ]
        },
        {
          line: 'Soal rumor keretakan kita di media sosial, bagaimana kita meresponsnya?',
          lineEn: 'How should we respond to social rumors of a split?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Tak perlu baper — jawab saja dengan kerja nyata berdua di lapangan.', textEn: 'Ignore gossip — answer with joint fieldwork.', meter: 22, reply: 'Setuju! Bukti jauh lebih keras dari klarifikasi.', replyEn: 'Proof beats spin.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Buat satu siaran singkat santai agar publik lihat kita tetap solid.', textEn: 'Record one casual joint update showing unity.', meter: 20, reply: 'Rakyat senang lihat pemimpin yang akrab.', replyEn: 'Public loves unity.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Fokuskan juru bicara pada capaian layanan kota minggu ini.', textEn: 'Keep comms focused on weekly city wins.', meter: 16, reply: 'Rapi dan menjaga marwah kantor.', replyEn: 'Calm and dignified.' }
          ]
        }
      ]
    },
    {
      id: 'wakil_flood', key: 'wakil', title: 'Rapat Tengah Malam Darurat Banjir', titleEn: 'Midnight Flood Response',
      rounds: [
        {
          line: 'Air mulai naik di dua RW dekat sungai. Gudang logistik cukup, tapi relawan masih terpencar.',
          lineEn: 'River water is rising in two wards. Supplies are ready, volunteers scattered.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Aktifkan posko tunggal di Balaikota sekarang juga. Saya pimpin langsung.', textEn: 'Activate one command post at City Hall now.', meter: 24, reply: 'Komando jelas! Semua dinas langsung bergerak.', replyEn: 'Clear command!' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Bagi tugas: Anda kawal evakuasi warga, saya urus pompa & pasokan logistik.', textEn: 'Split tasks: you lead evacuation, I handle pumps & aid.', meter: 22, reply: 'Pembagian yang tajam — kerja kita jadi dua kali lebih cepat!', replyEn: 'Twice as fast!' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Kirim peringatan dini resmi via SMS/WA agar warga siap sebelum puncak air.', textEn: 'Broadcast early alerts before peak crest.', meter: 18, reply: 'Warga jadi lebih tenang dan tidak panik.', replyEn: 'Prevents panic.' }
          ]
        },
        {
          line: 'Besok pagi warga akan bertanya mengapa tanggul belum tuntas diperbaiki.',
          lineEn: 'Tomorrow morning residents will ask why the dike is unfinished.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Saya jelaskan apa adanya dan pasang tenggat penyelesaian terbuka.', textEn: 'Explain honestly and post a public deadline.', meter: 22, reply: 'Kejujuran memang berat di awal, tapi paling dipercaya.', replyEn: 'Honesty builds trust.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Prioritaskan bantuan cepat & dapur umum dulu sebelum bicara politik.', textEn: 'Prioritize warm meals and shelter before politics.', meter: 24, reply: 'Tepat sekali — empati nomor satu malam ini.', replyEn: 'Empathy first.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Ajak tokoh RW setempat ikut menyaksikan pembukaan jadwal perbaikan.', textEn: 'Invite ward leaders to review the fix schedule.', meter: 16, reply: 'Meredam emosi dengan sangat elegan.', replyEn: 'Calms tempers well.' }
          ]
        }
      ]
    }
  ];

  let memoTimer = null;
  let lastMemoTurn = -1;
  let lastConfId = null;
  let activeConfrontation = null;
  let lastPaperYear = null;
  let debateDoneCamp = false;

  function getGameState() {
    return (typeof state !== 'undefined' && state) ? state : null;
  }

  function isEnglish() {
    const s = getGameState();
    return !!(s && s.lang === 'en');
  }

  function getDifficultyProfile() {
    const s = getGameState();
    const k = (s && s.selectedDiff) ? s.selectedDiff : 'normal';
    return DIFFICULTY_PROFILES[k] || DIFFICULTY_PROFILES.normal;
  }

  function getCandidatePortrait(id) { return CAND_PORTRAITS[id] || PORTRAITS.walikota; }
  function getVicePortrait(id) { return VICE_PORTRAITS[id] || PORTRAITS.wakil; }
  function getCandidateWeakness(id) { return CAND_WEAKNESSES[id] || CAND_WEAKNESSES.ardhan; }

  function getStoryArc(year) {
    const y = Math.max(1, Math.min(4, Math.round(year || 1)));
    return STORY_ARCS[y - 1] || STORY_ARCS[0];
  }

  function resolveKey(actorKey, hintText) {
    const s = `${actorKey || ''} ${hintText || ''}`.toLowerCase();
    if (s.includes('dprd') || s.includes('dewan') || s.includes('fraksi') || s.includes('parlemen') || s.includes('ketua')) return 'dprd';
    if (s.includes('sekda') || s.includes('bpkad') || s.includes('inspektur') || s.includes('bappeda') || s.includes('asn') || s.includes('keuangan') || s.includes('pajak')) return 'sekda';
    if (s.includes('investor') || s.includes('pengusaha') || s.includes('kontraktor') || s.includes('taipan') || s.includes('swasta') || s.includes('bisnis') || s.includes('developer')) return 'investor';
    if (s.includes('aktivis') || s.includes('warga') || s.includes('buruh') || s.includes('lsm') || s.includes('mahasiswa') || s.includes('nelayan') || s.includes('lingkungan') || s.includes('demo')) return 'aktivis';
    if (s.includes('wakil') || s.includes('humas') || s.includes('camat') || s.includes('lurah') || s.includes('partner')) return 'wakil';
    return 'sekda';
  }

  function getPortraitSrc(actorKey, hintText) {
    const s = getGameState();
    if (actorKey === 'walikota') return getCandidatePortrait(s && s.selectedMayor ? s.selectedMayor : 'ardhan');
    const key = resolveKey(actorKey, hintText);
    if (key === 'wakil' && s && s.selectedViceMayor) return getVicePortrait(s.selectedViceMayor);
    return PORTRAITS[key] || PORTRAITS.sekda;
  }

  function getMoodClass(rel) {
    if (rel >= 68) return 'mood-ally';
    if (rel < 40) return 'mood-critical';
    return 'mood-neutral';
  }

  function nudgeActor(key, delta) {
    const s = getGameState();
    if (!s || !s.actors) return;
    const mapped = key === 'dprd' ? 'dprd' : (key === 'investor' ? 'business' : (key === 'aktivis' ? 'public' : key));
    const target = s.actors[key] || s.actors[mapped];
    if (target && typeof target.relation === 'number') {
      target.relation = Math.max(0, Math.min(100, target.relation + delta));
    }
  }

  function getActorRel(key) {
    const s = getGameState();
    if (!s || !s.actors) return 55;
    const mapped = key === 'dprd' ? 'dprd' : (key === 'investor' ? 'business' : (key === 'aktivis' ? 'public' : key));
    const target = s.actors[key] || s.actors[mapped];
    return target && typeof target.relation === 'number' ? Math.round(target.relation) : 55;
  }

  // Dynamic ambient backdrop reacting to the city's mood
  function syncCityAmbientMood() {
    const s = getGameState();
    if (!s || !document.body) return;
    document.body.classList.remove('cityMood-bright', 'cityMood-tense', 'cityMood-campaign', 'cityMood-calm');
    if (s.inCampaign) document.body.classList.add('cityMood-campaign');
    else if ((s.risk || 0) >= 55 || (s.sat || 60) < 42) document.body.classList.add('cityMood-tense');
    else if ((s.sat || 60) >= 72) document.body.classList.add('cityMood-bright');
    else document.body.classList.add('cityMood-calm');
  }

  // Crisp 1-line clickable live 5-district mini-ticker
  function buildDistrictTickerHtml() {
    const s = getGameState();
    const en = isEnglish();
    const sat = s && s.sat != null ? Math.round(s.sat) : 65;
    const risk = s && s.risk != null ? Math.round(s.risk) : 20;
    const items = [
      { n: 'Sentral', dot: risk >= 55 ? '#f87171' : '#fbbf24', msg: risk >= 55 ? (en ? 'tense' : 'ramai') : (en ? 'active' : 'stabil') },
      { n: 'Nusajaya', dot: sat >= 68 ? '#4ade80' : '#38bdf8', msg: sat >= 68 ? (en ? 'upbeat' : 'puas') : (en ? 'steady' : 'aman') },
      { n: 'Cakrawala', dot: '#fbbf24', msg: (s && s.apbd >= 3.5) ? (en ? 'growing' : 'tumbuh') : (en ? 'tight' : 'ketat') },
      { n: 'Bahari', dot: '#a78bfa', msg: sat >= 60 ? (en ? 'calm' : 'tenang') : (en ? 'restless' : 'gelisah') },
      { n: 'Bukit Asri', dot: '#4ade80', msg: (en ? 'green' : 'asri') }
    ];
    return `
      <button type="button" class="livingDistrictTicker" onclick="if(typeof openCityMapModal==='function')openCityMapModal();">
        <span class="tickerLead">🗺️</span>
        <span class="tickerText">${items.map(i => `<span style="color:${i.dot};">●</span> ${i.n}: ${i.msg}`).join(' &nbsp;·&nbsp; ')}</span>
      </button>
    `;
  }

  // Incoming memos + 2-stage citizen echoes
  function showIncomingMemo(cfg) {
    const existing = document.getElementById('livingMemoToast');
    if (existing) existing.remove();
    if (memoTimer) { clearTimeout(memoTimer); memoTimer = null; }

    const key = resolveKey(cfg.senderKey, cfg.senderName);
    const meta = NPC_META[key] || NPC_META.wakil;
    const portrait = cfg.portrait || getPortraitSrc(key, cfg.senderName);
    const en = isEnglish();

    const wrap = document.createElement('div');
    wrap.id = 'livingMemoToast';
    wrap.className = 'livingMemoToast';
    wrap.style.borderLeftColor = cfg.accent || meta.color;

    const replies = cfg.replies || [
      { label: en ? 'Noted' : 'Saya catat', delta: 1, tag: 'promised', replyToast: en ? 'Message acknowledged.' : 'Pesan dicatat dengan baik.' },
      { label: en ? 'Stay firm' : 'Tetap tegas', delta: -1, tag: 'patient', replyToast: en ? 'Firm stance sent.' : 'Sikap tegas dikirim.' }
    ];

    wrap.innerHTML = `
      <div class="livingMemoHeader">
        <img src="${portrait}" alt="${cfg.senderName || meta.name}" class="livingMemoAvatar" />
        <div class="livingMemoMeta">
          <div class="livingMemoSender">${cfg.senderName || meta.name}</div>
          <div class="livingMemoTime">${cfg.tag || (en ? 'Incoming Memo • just now' : 'Pesan Masuk • baru saja')}</div>
        </div>
        <button class="livingMemoClose" aria-label="Tutup" type="button">✕</button>
      </div>
      <div class="livingMemoBody">"${cfg.text}"</div>
      <div class="livingMemoActions">
        ${replies.map((r, i) => `<button type="button" class="livingMemoReplyBtn" data-idx="${i}">${r.label}</button>`).join('')}
      </div>
    `;

    document.body.appendChild(wrap);
    const dismiss = () => {
      wrap.classList.add('closing');
      setTimeout(() => wrap.remove(), 260);
    };
    wrap.querySelector('.livingMemoClose').onclick = dismiss;
    wrap.querySelectorAll('.livingMemoReplyBtn').forEach((btn) => {
      btn.onclick = () => {
        const idx = parseInt(btn.getAttribute('data-idx'), 10);
        const r = replies[idx];
        if (r) {
          if (r.delta) nudgeActor(key, r.delta);
          if (cfg.echoId && getGameState()) {
            const st = getGameState();
            st.__echoMem = st.__echoMem || {};
            st.__echoMem[cfg.echoId] = r.tag || 'patient';
          }
          if (typeof AudioManager !== 'undefined' && AudioManager.playSfx) AudioManager.playSfx('sfx_kas');
          const body = wrap.querySelector('.livingMemoBody');
          if (body) body.textContent = r.replyToast || (en ? 'Reply sent.' : 'Balasan terkirim.');
          const actions = wrap.querySelector('.livingMemoActions');
          if (actions) actions.innerHTML = `<span style="font-size:11px;color:#4ade80;font-weight:700;">✓ ${en ? 'Sent' : 'Terkirim'}${r.delta ? ` (${r.delta > 0 ? '+' : ''}${r.delta})` : ''}</span>`;
          setTimeout(dismiss, 1100);
        }
      };
    });

    if (typeof AudioManager !== 'undefined' && AudioManager.playSfx) AudioManager.playSfx('default');
    memoTimer = setTimeout(dismiss, 11500);
  }

  function onDecision(choice, ev) {
    const s = getGameState();
    if (!s || !choice) return;
    syncCityAmbientMood();

    // Auto-open Warta Nusapura whenever Year advances!
    const yr = s.year || 1;
    if (lastPaperYear !== null && yr > lastPaperYear) {
      setTimeout(() => showMiniNewspaper(true, true), 520);
    } else if (lastPaperYear === null) {
      lastPaperYear = yr;
    }

    const turn = s.turn || 0;
    if (turn === lastMemoTurn) return;

    const diff = getDifficultyProfile();
    const fx = choice.fx || {};
    const en = isEnglish();

    if (fx.risk && fx.risk >= 5 && diff.dprdAggression > 1.1) {
      nudgeActor('dprd', -Math.round(diff.dprdAggression));
    }

    const severe = (fx.risk && fx.risk >= 5) || (fx.sat && fx.sat <= -4) || (fx.apbd && Math.abs(fx.apbd) >= 0.4);
    if (!severe && Math.random() > diff.memoFreq) return;

    lastMemoTurn = turn;

    // 2-Stage Citizen Echo ("Jejak Manusia")
    if (turn > 0 && turn % 3 === 0) {
      const echo = CITIZEN_ECHOES[(turn + (s.year || 1)) % CITIZEN_ECHOES.length];
      const happy = (s.sat || 60) >= 62;
      const mem = s.__echoMem && s.__echoMem[echo.id];
      const msg = mem === 'promised' ? echo.followPromised : (mem === 'patient' ? echo.followPatient : (happy ? echo.good : echo.bad));
      const tag = mem ? (en ? 'Follow-up • Citizen remembers' : 'Balasan Warga • Mengingat Janji') : (en ? 'Citizen Voice • Jejak Manusia' : 'Suara Warga • Jejak Manusia');
      setTimeout(() => {
        showIncomingMemo({
          echoId: echo.id,
          senderKey: echo.key,
          senderName: `${echo.name} (${echo.role})`,
          tag,
          accent: happy ? '#4ade80' : '#f87171',
          text: msg,
          replies: [
            { label: en ? 'Promise Care' : 'Saya Perjuangkan', delta: 2, tag: 'promised', replyToast: en ? 'Thank you for remembering us.' : 'Terima kasih masih mengingat kami.' },
            { label: en ? 'Ask Patience' : 'Mohon Bersabar', delta: 0, tag: 'patient', replyToast: en ? 'We will keep hoping.' : 'Baik, kami tetap berharap.' }
          ]
        });
      }, 650);
      return;
    }

    const actorHint = (ev && (ev.actor || ev.category || ev.title)) || '';
    const primaryKey = resolveKey(ev && ev.actor, actorHint);
    const rivalKey = RIVAL_MAP[primaryKey] || 'dprd';
    const evTitle = (ev && ev.title ? String(ev.title).slice(0, 42) : (en ? 'your last policy' : 'keputusan tadi'));

    const templates = {
      dprd: [
        en ? `Council factions reacted sharply to "${evTitle}".` : `Fraksi mulai memanas soal "${evTitle}". Siapkan jawaban sebelum rapat banggar.`,
        en ? `Parliament expects transparency on "${evTitle}".` : `Ruang fraksi ramai membahas "${evTitle}". Pastikan angka APBD tetap rapi.`
      ],
      aktivis: [
        en ? `Citizens are watching "${evTitle}" closely.` : `Warga mulai bergerak merespons "${evTitle}". Kami menunggu bukti nyata.`,
        en ? `Do not sacrifice ordinary people over "${evTitle}".` : `Kabar soal "${evTitle}" sudah sampai ke lapangan. Jangan korbankan warga kecil.`
      ],
      investor: [
        en ? `Investors noted "${evTitle}". Keep rules predictable.` : `Pasar membaca sinyal "${evTitle}". Kepastian aturan penting agar modal tak kabur.`,
        en ? `My partners are awaiting your next move after "${evTitle}".` : `Mitra usaha sedang menanti arah kebijakan Anda setelah "${evTitle}".`
      ],
      wakil: [
        en ? `I just calmed residents after "${evTitle}".` : `Siap lapor, saya baru saja meredam warga usai keputusan "${evTitle}".`,
        en ? `Solid call on "${evTitle}". I will back you up tomorrow.` : `Langkah soal "${evTitle}" cukup berani. Besok saya bantu kawal di lapangan.`
      ],
      sekda: [
        en ? `"${evTitle}" shifted our fiscal buffer.` : `Catatan cepat: "${evTitle}" ikut menggeser ruang fiskal kuartal ini.`,
        en ? `Audit trail for "${evTitle}" is logged cleanly.` : `Berkas administrasi "${evTitle}" sudah dicatat BPKAD.`
      ]
    };

    const list = templates[rivalKey] || templates.wakil;
    setTimeout(() => {
      showIncomingMemo({
        senderKey: rivalKey,
        senderName: NPC_META[rivalKey].name,
        tag: en ? `Reactive Memo • ${diff.labelEn}` : `Reaksi Cepat • Mode ${diff.label}`,
        accent: NPC_META[rivalKey].color,
        text: list[turn % list.length],
        replies: [
          { label: en ? 'Open Dialogue' : 'Ajak Bicara', delta: 2, replyToast: en ? 'Appreciated — let us meet.' : 'Terima kasih, nanti kita bahas langsung.' },
          { label: en ? 'Stand Firm' : 'Jalan Terus', delta: -1, replyToast: en ? 'Understood. We will watch.' : 'Baik, kami akan tetap memantau.' }
        ]
      });
    }, 650);
  }

  // Personalized Campaign Attack & Mini Debate
  function buildCampaignAttackHtml(oppName) {
    const s = getGameState();
    const en = isEnglish();
    const candId = (s && s.selectedMayor) ? s.selectedMayor : 'ardhan';
    const w = getCandidateWeakness(candId);
    const diff = getDifficultyProfile();
    const atk = en ? w.attackEn : w.attackId;
    return `
      <div class="livingCampAttackBox">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
          <span style="font-size:10.5px;font-weight:900;color:#fca5a5;">🎯 ${en ? `PERSONAL ATTACK • ${oppName}` : `SERANGAN PERSONAL • ${oppName}`}</span>
          <span style="font-size:10px;padding:2px 7px;border-radius:999px;background:rgba(239,68,68,0.2);color:#fecaca;font-weight:800;">${en ? diff.labelEn : diff.label}</span>
        </div>
        <div style="font-size:12px;color:#fee2e2;font-style:italic;line-height:1.4;">"${atk}"</div>
        <button type="button" class="livingDebateTriggerBtn" ${debateDoneCamp ? 'disabled' : ''} onclick="LivingNPC.openMiniDebate()">
          ${debateDoneCamp ? (en ? '✓ Live Debate Finished' : '✓ Debat Mini Selesai') : (en ? '🎙️ Answer in Live Debate →' : '🎙️ Balas di Debat Mini Pilkada →')}
        </button>
      </div>
    `;
  }

  function openMiniDebate() {
    const s = getGameState();
    const en = isEnglish();
    const candId = (s && s.selectedMayor) ? s.selectedMayor : 'ardhan';
    const w = getCandidateWeakness(candId);
    const mayorPort = getCandidatePortrait(candId);
    const diff = getDifficultyProfile();

    let modal = document.getElementById('livingDebateModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'livingDebateModal';
      modal.className = 'modalOverlay';
      modal.style.zIndex = '3920';
      document.body.appendChild(modal);
    }

    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modalBox livingConfBox" role="dialog" aria-modal="true">
        <div class="livingConfTop">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="${mayorPort}" alt="Candidate" class="livingConfPortrait" style="border-color:#38bdf8;" />
            <div>
              <div style="font-size:10px;font-weight:900;letter-spacing:1px;color:#38bdf8;">${en ? 'LIVE PILKADA DEBATE' : 'DEBAT TERBUKA PILKADA'}</div>
              <h2 style="margin:2px 0;font-size:17px;color:#f8fafc;">${en ? 'Respond to Rival Attack!' : 'Jawab Serangan Rival!'}</h2>
              <div style="font-size:11.5px;color:#94a3b8;">${en ? 'Mode:' : 'Tekanan:'} <b>${en ? diff.labelEn : diff.label}</b></div>
            </div>
          </div>
          <button class="closeX" type="button" onclick="document.getElementById('livingDebateModal').style.display='none'" style="position:static;transform:none;">✕</button>
        </div>
        <div class="livingConfQuote" style="border-left-color:#ef4444;">"${en ? w.attackEn : w.attackId}"</div>
        <div class="livingConfChoices">
          <button type="button" class="livingConfOptBtn" onclick="LivingNPC.resolveMiniDebate(3.8)">
            <span class="livingConfTone">📊 ${en ? 'Data & Track Record (+3.8%)' : 'Patahkan dengan Data (+3.8%)'}</span>
            <span class="livingConfText">${en ? 'Acknowledge the concern, present concrete budget timeline & target.' : 'Akui masalahnya secara jujur, lalu paparkan target waktu & angka konkret.'}</span>
          </button>
          <button type="button" class="livingConfOptBtn" onclick="LivingNPC.resolveMiniDebate(2.4)">
            <span class="livingConfTone">❤️ ${en ? 'Human Empathy (+2.4%)' : 'Sentuh Hati Warga (+2.4%)'}</span>
            <span class="livingConfText">${en ? 'Promise to walk directly into neighborhoods and listen.' : 'Tegaskan Anda hadir mendengar langsung keluhan warga kecil.'}</span>
          </button>
          <button type="button" class="livingConfOptBtn" onclick="LivingNPC.resolveMiniDebate(${diff.rivalAtkPenalty})">
            <span class="livingConfTone">⚡ ${en ? 'Sharp Counter-Attack (High Risk)' : 'Serang Balik Emosional (Berisiko)'}</span>
            <span class="livingConfText">${en ? 'Attack the rival personally — can backfire!' : 'Balik menyerang lawan secara pribadi — berisiko bikin pemilih ilfil!'}</span>
          </button>
        </div>
      </div>
    `;
  }

  function resolveMiniDebate(delta) {
    const s = getGameState();
    const modal = document.getElementById('livingDebateModal');
    if (modal) modal.style.display = 'none';
    debateDoneCamp = true;
    if (s && s.camp) s.camp.elek = Math.max(5, Math.min(95, (s.camp.elek || 50) + delta));
    if (typeof AudioManager !== 'undefined' && AudioManager.playSfx) AudioManager.playSfx(delta > 0 ? 'sfx_tepuk_tangan' : 'sfx_protes');
    if (delta > 0 && typeof spawnSparkleBurst === 'function') spawnSparkleBurst(window.innerWidth * 0.5, window.innerHeight * 0.38);
    else if (delta < 0 && typeof triggerCrisisShake === 'function') triggerCrisisShake();
    if (typeof showToast === 'function') showToast(delta > 0 ? `🎙️ Jawaban debat memukau! Elektabilitas +${delta.toFixed(1)}%` : `⚠️ Serangan balik jadi bumerang! Elektabilitas ${delta.toFixed(1)}%`);
    if (typeof renderCampaignScreen === 'function') renderCampaignScreen();
  }

  // 10 Rotating Confrontations
  function openConfrontation(actorKey) {
    let pool = actorKey ? CONFRONTATIONS.filter(c => c.key === actorKey) : CONFRONTATIONS;
    if (!pool.length) pool = CONFRONTATIONS;
    const filtered = pool.length > 1 ? pool.filter(c => c.id !== lastConfId) : pool;
    const picked = filtered[Math.floor(Math.random() * filtered.length)] || pool[0];
    lastConfId = picked.id;
    activeConfrontation = { key: picked.key, data: picked, round: 0, meter: 42, lastReply: '' };
    renderConfrontationModal();
  }

  function renderConfrontationModal() {
    if (!activeConfrontation) return;
    let modal = document.getElementById('livingConfrontationModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'livingConfrontationModal';
      modal.className = 'modalOverlay';
      modal.style.zIndex = '3900';
      document.body.appendChild(modal);
    }
    const { key, data, round, meter, lastReply } = activeConfrontation;
    const en = isEnglish();
    const meta = NPC_META[key] || NPC_META.dprd;
    const portrait = getPortraitSrc(key, meta.name);
    const done = round >= data.rounds.length;
    const r = !done ? data.rounds[round] : null;
    const moodLabel = meter >= 75 ? (en ? 'Convinced' : 'Luluh') : (meter >= 55 ? (en ? 'Open' : 'Terbuka') : (meter >= 38 ? (en ? 'Guarded' : 'Waspada') : (en ? 'Hostile' : 'Tegang')));
    const moodColor = meter >= 70 ? '#4ade80' : (meter >= 48 ? '#fbbf24' : '#f87171');

    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modalBox livingConfBox" role="dialog" aria-modal="true">
        <div class="livingConfTop">
          <div style="display:flex;align-items:center;gap:12px;">
            <img src="${portrait}" alt="${meta.name}" class="livingConfPortrait" style="border-color:${moodColor};box-shadow:0 0 18px ${moodColor}55;" />
            <div>
              <div style="font-size:10px;font-weight:900;letter-spacing:1px;color:${moodColor};text-transform:uppercase;">${en ? 'LIVE CONFRONTATION' : 'KONFRONTASI LANGSUNG'} • ${done ? (en ? 'DONE' : 'SELESAI') : `${round + 1}/${data.rounds.length}`}</div>
              <h2 style="margin:2px 0;font-size:17px;color:#f8fafc;">${en ? data.titleEn : data.title}</h2>
              <div style="font-size:12px;color:#cbd5e1;">${meta.name} — <b style="color:${moodColor};">${moodLabel} (${Math.round(meter)}%)</b></div>
            </div>
          </div>
          <button class="closeX" type="button" onclick="LivingNPC.closeConfrontation()" style="position:static;transform:none;">✕</button>
        </div>
        <div class="livingConfMeterWrap"><div class="livingConfMeterBar" style="width:${Math.max(4, Math.min(100, meter))}%;background:${moodColor};"></div></div>
        ${done ? `
          <div class="livingConfQuote" style="border-left-color:${moodColor};">
            ${lastReply ? `<b>"${lastReply}"</b><br/><br/>` : ''}
            ${meter >= 70
              ? (en ? '🎉 <b>Strategic Breakthrough!</b> (+3% Approval, +0.15T APBD, +8 Relation).' : '🎉 <b>Kesepakatan Strategis!</b> (+3% Kepuasan, +0.15T APBD, +8 Relasi).')
              : (en ? '🤝 <b>Cold Compromise.</b> (+1% Approval, +4 Relation).' : '🤝 <b>Kompromi Dingin.</b> (+1% Kepuasan, +4 Relasi).')}
          </div>
          <button type="button" class="primaryBtn" style="width:100%;margin-top:12px;" onclick="LivingNPC.finishConfrontation()">${en ? 'Seal Agreement & Return →' : 'Tutup Sesi & Lanjut Memimpin →'}</button>
        ` : `
          ${lastReply ? `<div style="font-size:12px;color:#fde68a;margin-bottom:8px;padding:7px 10px;border-radius:10px;background:rgba(251,191,36,0.12);border:1px solid rgba(251,191,36,0.28);">💬 "${lastReply}"</div>` : ''}
          <div class="livingConfQuote">"${en ? r.lineEn : r.line}"</div>
          <div class="livingConfChoices">
            ${r.opts.map((opt, idx) => `
              <button type="button" class="livingConfOptBtn" onclick="LivingNPC.pickConfrontationOption(${idx})">
                <span class="livingConfTone">${en ? opt.toneEn : opt.tone}</span>
                <span class="livingConfText">${en ? opt.textEn : opt.text}</span>
              </button>
            `).join('')}
          </div>
        `}
      </div>
    `;
  }

  function pickConfrontationOption(idx) {
    if (!activeConfrontation) return;
    const r = activeConfrontation.data.rounds[activeConfrontation.round];
    if (!r || !r.opts[idx]) return;
    activeConfrontation.meter = Math.max(0, Math.min(100, activeConfrontation.meter + r.opts[idx].meter));
    activeConfrontation.lastReply = isEnglish() ? r.opts[idx].replyEn : r.opts[idx].reply;
    activeConfrontation.round++;
    if (typeof AudioManager !== 'undefined' && AudioManager.playSfx) AudioManager.playSfx('sfx_stempel');
    renderConfrontationModal();
  }

  function finishConfrontation() {
    if (!activeConfrontation) return;
    const { key, meter } = activeConfrontation;
    const s = getGameState();
    if (s) {
      if (meter >= 70) {
        if (typeof s.sat === 'number') s.sat = Math.min(100, s.sat + 3);
        if (typeof s.apbd === 'number') s.apbd = +(s.apbd + 0.15).toFixed(2);
        nudgeActor(key, 8);
        if (typeof spawnSparkleBurst === 'function') spawnSparkleBurst(window.innerWidth * 0.5, window.innerHeight * 0.35);
      } else {
        if (typeof s.sat === 'number') s.sat = Math.min(100, s.sat + 1);
        nudgeActor(key, 4);
      }
      if (typeof updateHUD === 'function') updateHUD();
    }
    if (typeof AudioManager !== 'undefined' && AudioManager.playSfx) AudioManager.playSfx('sfx_palu');
    closeConfrontation();
  }

  function closeConfrontation() {
    const modal = document.getElementById('livingConfrontationModal');
    if (modal) modal.style.display = 'none';
    activeConfrontation = null;
  }

  // Mini-Newspaper + Next-Year Strategic Focus Choice
  function showMiniNewspaper(force, askFocus) {
    const s = getGameState();
    const yr = (s && s.year) ? s.year : 1;
    if (!force && lastPaperYear === yr) return;
    lastPaperYear = yr;

    const en = isEnglish();
    const arc = getStoryArc(yr);
    const sat = s && s.sat != null ? Math.round(s.sat) : 60;
    const apbd = s && s.apbd != null ? Number(s.apbd).toFixed(2) : '2.00';
    const risk = s && s.risk != null ? Math.round(s.risk) : 20;

    const pool = ['wakil', 'dprd', 'sekda', 'investor', 'aktivis'].map(k => ({ key: k, rel: getActorRel(k) }));
    pool.sort((a, b) => b.rel - a.rel);
    const best = pool[0];
    const worst = pool[pool.length - 1];

    const headline = sat >= 72
      ? (en ? 'Mayor Wins Broad Public Backing Across Nusapura!' : 'Warga Nusapura Puas, Dukungan untuk Walikota Menguat!')
      : (risk >= 60
        ? (en ? 'Rising Tension at City Hall as Oversight Tightens' : 'Situasi Memanas: Pengawasan & Risiko Kota Meningkat')
        : (en ? 'Steady Course: Nusapura Balances Growth and Budget' : 'Langkah Terukur: Nusapura Jaga Keseimbangan Kota & APBD'));

    let modal = document.getElementById('livingPaperModal');
    if (!modal) {
      modal = document.createElement('div');
      modal.id = 'livingPaperModal';
      modal.className = 'modalOverlay';
      modal.style.zIndex = '3850';
      document.body.appendChild(modal);
    }

    const focusHtml = askFocus ? `
      <div style="margin-top:12px;padding-top:10px;border-top:1px dashed #a8a29e;">
        <div style="font-size:10.5px;font-weight:900;color:#78350f;letter-spacing:0.6px;margin-bottom:6px;">🎯 ${en ? `CHOOSE FOCUS FOR YEAR ${yr}:` : `PILIH FOKUS TAHUN KE-${yr}:`}</div>
        <div class="livingFocusGrid">
          <button type="button" class="livingFocusBtn" onclick="LivingNPC.applyYearFocus('ekonomi')">💼 <b>Ekonomi</b><br/><span>+0.25T APBD</span></button>
          <button type="button" class="livingFocusBtn" onclick="LivingNPC.applyYearFocus('rakyat')">❤️ <b>Rakyat</b><br/><span>+4% Kepuasan</span></button>
          <button type="button" class="livingFocusBtn" onclick="LivingNPC.applyYearFocus('reformasi')">🛡️ <b>Reformasi</b><br/><span>-6% Risiko</span></button>
        </div>
      </div>
    ` : `<button type="button" class="primaryBtn" style="width:100%;margin-top:14px;" onclick="document.getElementById('livingPaperModal').style.display='none';">${en ? 'Continue Governing →' : 'Lanjut Memimpin →'}</button>`;

    modal.style.display = 'flex';
    modal.innerHTML = `
      <div class="modalBox livingPaperBox" role="dialog" aria-modal="true">
        <div class="livingPaperMasthead">
          <div style="font-size:10px;letter-spacing:1.6px;font-weight:900;color:#78350f;">${en ? arc.titleEn : arc.title}</div>
          <div style="font-family:Georgia,serif;font-size:24px;font-weight:900;color:#1c1917;line-height:1.1;margin-top:2px;">WARTA NUSAPURA</div>
        </div>
        <h3 style="font-family:Georgia,serif;font-size:18px;color:#0f172a;margin:12px 0 4px;line-height:1.25;">${headline}</h3>
        <div style="font-size:11.5px;color:#57534e;font-style:italic;margin-bottom:8px;">${en ? arc.themeEn : arc.theme}</div>
        <div class="livingPaperStats">
          <div><b>Rp ${apbd}T</b><span>APBD</span></div>
          <div><b>${sat}%</b><span>${en ? 'Approval' : 'Kepuasan'}</span></div>
          <div><b>${risk}%</b><span>${en ? 'Risk' : 'Risiko'}</span></div>
        </div>
        <div class="livingPaperFaces">
          <div class="livingPaperFace good">
            <img src="${getPortraitSrc(best.key, NPC_META[best.key].name)}" alt="${NPC_META[best.key].name}" />
            <div>
              <div style="font-size:10px;font-weight:900;color:#166534;">${en ? 'STRONGEST ALLY' : 'PALING MENDUKUNG'}</div>
              <div style="font-size:13px;font-weight:800;color:#0f172a;">${NPC_META[best.key].name}</div>
              <div style="font-size:11px;color:#334155;">${en ? 'Relation' : 'Relasi'}: <b>${best.rel}</b></div>
            </div>
          </div>
          <div class="livingPaperFace bad">
            <img src="${getPortraitSrc(worst.key, NPC_META[worst.key].name)}" alt="${NPC_META[worst.key].name}" />
            <div>
              <div style="font-size:10px;font-weight:900;color:#991b1b;">${en ? 'MOST CRITICAL' : 'PALING KRITIS'}</div>
              <div style="font-size:13px;font-weight:800;color:#0f172a;">${NPC_META[worst.key].name}</div>
              <div style="font-size:11px;color:#334155;">${en ? 'Relation' : 'Relasi'}: <b>${worst.rel}</b></div>
            </div>
          </div>
        </div>
        ${typeof MayorRoutes !== 'undefined' && MayorRoutes.buildVerdictHtml ? MayorRoutes.buildVerdictHtml(en) : ''}
        ${focusHtml}
      </div>
    `;
  }

  function applyYearFocus(kind) {
    const s = getGameState();
    const modal = document.getElementById('livingPaperModal');
    if (modal) modal.style.display = 'none';
    if (s) {
      s.yearFocus = kind;
      if (kind === 'ekonomi') s.apbd = +(Number(s.apbd || 0) + 0.25).toFixed(2);
      else if (kind === 'rakyat') s.sat = Math.min(100, (s.sat || 60) + 4);
      else if (kind === 'reformasi') s.risk = Math.max(0, (s.risk || 0) - 6);
      if (typeof updateHUD === 'function') updateHUD();
      syncCityAmbientMood();
    }
    if (typeof spawnSparkleBurst === 'function') spawnSparkleBurst(window.innerWidth * 0.5, window.innerHeight * 0.35);
    if (typeof showToast === 'function') {
      const lbl = kind === 'ekonomi' ? '💼 Fokus Ekonomi aktif (+0.25T APBD)' : (kind === 'rakyat' ? '❤️ Fokus Rakyat aktif (+4% Kepuasan)' : '🛡️ Fokus Reformasi aktif (-6% Risiko)');
      showToast(lbl);
    }
  }

  function buildToolbarHtml() {
    const s = getGameState();
    const en = isEnglish();
    const arc = getStoryArc(s && s.year ? s.year : 1);
    const mayorPort = getCandidatePortrait(s && s.selectedMayor ? s.selectedMayor : 'ardhan');
    const route = (typeof MayorRoutes !== 'undefined' && MayorRoutes.getActiveRoute) ? MayorRoutes.getActiveRoute() : null;
    const badgeLabel = route ? `${en ? route.labelEn : route.label} • ${en ? arc.titleEn : arc.title}` : (en ? arc.titleEn : arc.title);
    syncCityAmbientMood();
    return `
      <div class="livingQuickStrip">
        <div class="livingArcBadge" style="border-color:${(route ? route.accent : arc.color)}66;color:${route ? route.accent : arc.color};">
          <img src="${mayorPort}" alt="Mayor" style="width:20px;height:20px;border-radius:999px;object-fit:cover;object-position:center 18%;" />
          <span>${badgeLabel}</span>
        </div>
        <button type="button" class="livingQuickBtn" onclick="LivingNPC.openConfrontation()">🎙️ ${en ? 'Face NPC' : 'Hadapi NPC'}</button>
        <button type="button" class="livingQuickBtn" onclick="LivingNPC.showMiniNewspaper(true, false)">🗞️ ${en ? 'Press' : 'Koran'}</button>
      </div>
    `;
  }

  return {
    getCandidatePortrait,
    getVicePortrait,
    getCandidateWeakness,
    getDifficultyProfile,
    getStoryArc,
    resolveKey,
    getPortraitSrc,
    getMoodClass,
    syncCityAmbientMood,
    buildDistrictTickerHtml,
    onDecision,
    showIncomingMemo,
    buildCampaignAttackHtml,
    openMiniDebate,
    resolveMiniDebate,
    openConfrontation,
    pickConfrontationOption,
    finishConfrontation,
    closeConfrontation,
    showMiniNewspaper,
    applyYearFocus,
    buildToolbarHtml
  };
})();

window.LivingNPC = LivingNPC;

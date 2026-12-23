/**
 * Living NPC & Soul Engine for Walikota Simulator (Nusapura)
 * Modules:
 * 1. Consistent Illustrated Portraits (6 NPC + 5 Mayoral Candidates + 4 Vice-Mayoral Running Mates)
 * 2. Candidate Human Weaknesses & Dynamic Difficulty Escalation Profile
 * 3. Drama Segitiga, Incoming Reactive Memos & "Jejak Manusia" Citizen Echoes
 * 4. 2-Round NPC Confrontation Modal with live patience meter
 * 5. Personalized Campaign Rival Attacks + Interactive Mini Debate
 * 6. 4-Act Story Arc Banner & Mini-Newspaper ("WARTA NUSAPURA")
 */

const LivingNPC = (function () {
  const VER = '20261223c';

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
    { act: 1, title: 'Babak I: Uji Stabilitas & Kepercayaan', titleEn: 'Act I: Trial of Trust', theme: 'Buktikan Anda bukan sekadar janji kampanye.', themeEn: 'Prove you are more than campaign slogans.', color: '#38bdf8' },
    { act: 2, title: 'Babak II: Dilema Pembangunan vs Warga', titleEn: 'Act II: Growth vs People', theme: 'Setiap proyek besar selalu meminta pengorbanan.', themeEn: 'Every major project carries a human cost.', color: '#fbbf24' },
    { act: 3, title: 'Babak III: Tekanan Politik & Integritas', titleEn: 'Act III: Pressure & Integrity', theme: 'Parlemen, modal, dan suara jalanan mulai menguji Anda.', themeEn: 'Council, capital, and the streets test your spine.', color: '#f87171' },
    { act: 4, title: 'Babak IV: Warisan & Pertarungan Pilkada', titleEn: 'Act IV: Legacy & Re-election', theme: 'Warga mengingat siapa Anda di saat paling sulit.', themeEn: 'Citizens remember who you were when it mattered.', color: '#4ade80' }
  ];

  const CITIZEN_ECHOES = [
    { name: 'Bu Siti', role: 'Pedagang Pasar Sentral', key: 'aktivis', good: 'Terima kasih Walikota, lapak kami sekarang lebih rapi dan ramai pembeli.', bad: 'Pak/Bu Wali, pembeli makin sepi sejak biaya pasar naik. Tolong ingat kami.' },
    { name: 'Pak Joko', role: 'Pengemudi Angkot', key: 'wakil', good: 'Jalanan mulai halus, tarikan hari ini lumayan buat bayar sekolah anak.', bad: 'Macet dan banjir makin parah di jalur timur. Kami cuma butuh kepastian.' },
    { name: 'Raka Pratama', role: 'Mahasiswa Beasiswa', key: 'sekda', good: 'Program bantuan pendidikan sangat membantu keluarga saya bertahan semester ini.', bad: 'Banyak teman saya cemas beasiswa dipangkas demi proyek besar kota.' },
    { name: 'Bu Dewi', role: 'Kader Posyandu', key: 'aktivis', good: 'Alat kesehatan puskesmas keliling sudah turun. Ibu-ibu di kampung senang sekali.', bad: 'Antrean layanan kesehatan makin panjang, kami butuh tambahan tenaga medis.' }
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

  let memoTimer = null;
  let lastMemoTurn = -1;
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

  function getCandidatePortrait(id) {
    return CAND_PORTRAITS[id] || PORTRAITS.walikota;
  }

  function getVicePortrait(id) {
    return VICE_PORTRAITS[id] || PORTRAITS.wakil;
  }

  function getCandidateWeakness(id) {
    return CAND_WEAKNESSES[id] || CAND_WEAKNESSES.ardhan;
  }

  function getStoryArc(year) {
    const y = Math.max(1, Math.min(4, Math.round(year || 1)));
    return STORY_ARCS[y - 1] || STORY_ARCS[0];
  }

  function resolveKey(actorKey, hintText) {
    const k = String(actorKey || '').toLowerCase();
    const h = String(hintText || '').toLowerCase();
    const s = `${k} ${h}`;
    if (s.includes('dprd') || s.includes('dewan') || s.includes('fraksi') || s.includes('parlemen') || s.includes('ketua')) return 'dprd';
    if (s.includes('sekda') || s.includes('bpkad') || s.includes('inspektur') || s.includes('bappeda') || s.includes('asn') || s.includes('keuangan') || s.includes('pajak')) return 'sekda';
    if (s.includes('investor') || s.includes('pengusaha') || s.includes('kontraktor') || s.includes('taipan') || s.includes('swasta') || s.includes('bisnis') || s.includes('kamar dagang') || s.includes('developer')) return 'investor';
    if (s.includes('aktivis') || s.includes('warga') || s.includes('buruh') || s.includes('lsm') || s.includes('mahasiswa') || s.includes('nelayan') || s.includes('lingkungan') || s.includes('komunitas') || s.includes('demo')) return 'aktivis';
    if (s.includes('wakil') || s.includes('humas') || s.includes('camat') || s.includes('lurah') || s.includes('partner')) return 'wakil';
    return 'sekda';
  }

  function getPortraitSrc(actorKey, hintText) {
    const s = getGameState();
    if (actorKey === 'walikota') {
      return getCandidatePortrait(s && s.selectedMayor ? s.selectedMayor : 'ardhan');
    }
    const key = resolveKey(actorKey, hintText);
    if (key === 'wakil' && s && s.selectedViceMayor) {
      return getVicePortrait(s.selectedViceMayor);
    }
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

  // =========================================================
  // INCOMING MEMO / CITIZEN ECHOES
  // =========================================================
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
      { label: en ? 'Noted' : 'Saya catat', delta: 1, replyToast: en ? 'Message acknowledged.' : 'Pesan dicatat dengan baik.' },
      { label: en ? 'Stay firm' : 'Tetap tegas', delta: -1, replyToast: en ? 'Firm stance sent.' : 'Sikap tegas dikirim.' }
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
    const turn = s.turn || 0;
    if (turn === lastMemoTurn) return;

    const diff = getDifficultyProfile();
    const fx = choice.fx || {};
    const en = isEnglish();

    // Difficulty escalation: harder modes create extra political friction on risky choices
    if (fx.risk && fx.risk >= 5 && diff.dprdAggression > 1.1) {
      nudgeActor('dprd', -Math.round(diff.dprdAggression));
    }

    const severe = (fx.risk && fx.risk >= 5) || (fx.sat && fx.sat <= -4) || (fx.apbd && Math.abs(fx.apbd) >= 0.4);
    if (!severe && Math.random() > diff.memoFreq) return;

    lastMemoTurn = turn;

    // Every 3rd memo becomes a heartfelt "Jejak Manusia" Citizen Echo!
    if (turn > 0 && turn % 3 === 0) {
      const echo = CITIZEN_ECHOES[turn % CITIZEN_ECHOES.length];
      const happy = (s.sat || 60) >= 62;
      setTimeout(() => {
        showIncomingMemo({
          senderKey: echo.key,
          senderName: `${echo.name} (${echo.role})`,
          tag: en ? 'Citizen Voice • Jejak Manusia' : 'Suara Warga • Jejak Manusia',
          accent: happy ? '#4ade80' : '#f87171',
          text: happy ? echo.good : echo.bad,
          replies: [
            { label: en ? 'Promise Care' : 'Saya Perjuangkan', delta: 2, replyToast: en ? 'Thank you for remembering us.' : 'Terima kasih masih mengingat kami.' },
            { label: en ? 'Ask Patience' : 'Mohon Bersabar', delta: 0, replyToast: en ? 'We will keep hoping.' : 'Baik, kami tetap berharap.' }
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

  // =========================================================
  // CAMPAIGN PERSONALIZATION & MINI DEBATE
  // =========================================================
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
            <span class="livingConfText">${en ? 'Acknowledge the concern, present concrete budget timeline & measurable target.' : 'Akui masalahnya secara jujur, lalu paparkan target waktu & angka konkret di depan pemirsa.'}</span>
          </button>
          <button type="button" class="livingConfOptBtn" onclick="LivingNPC.resolveMiniDebate(2.4)">
            <span class="livingConfTone">❤️ ${en ? 'Human Empathy (+2.4%)' : 'Sentuh Hati Warga (+2.4%)'}</span>
            <span class="livingConfText">${en ? 'Promise to walk directly into neighborhoods and listen without barriers.' : 'Tegaskan Anda hadir bukan untuk pencitraan, melainkan mendengar langsung keluhan warga kecil.'}</span>
          </button>
          <button type="button" class="livingConfOptBtn" onclick="LivingNPC.resolveMiniDebate(${diff.rivalAtkPenalty})">
            <span class="livingConfTone">⚡ ${en ? 'Sharp Counter-Attack (High Risk)' : 'Serang Balik Emosional (Berisiko)'}</span>
            <span class="livingConfText">${en ? 'Attack the rival personally — can backfire under scrutiny!' : 'Balik menyerang lawan secara pribadi — berisiko bikin pemilih mengambang ilfil!'}</span>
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
    if (s && s.camp) {
      s.camp.elek = Math.max(5, Math.min(95, (s.camp.elek || 50) + delta));
    }
    if (typeof AudioManager !== 'undefined' && AudioManager.playSfx) {
      AudioManager.playSfx(delta > 0 ? 'sfx_tepuk_tangan' : 'sfx_protes');
    }
    if (delta > 0 && typeof spawnSparkleBurst === 'function') {
      spawnSparkleBurst(window.innerWidth * 0.5, window.innerHeight * 0.38);
    } else if (delta < 0 && typeof triggerCrisisShake === 'function') {
      triggerCrisisShake();
    }
    if (typeof showToast === 'function') {
      showToast(delta > 0
        ? `🎙️ Jawaban debat memukau! Elektabilitas ${delta > 0 ? '+' : ''}${delta.toFixed(1)}%`
        : `⚠️ Serangan balik jadi bumerang! Elektabilitas ${delta.toFixed(1)}%`);
    }
    if (typeof renderCampaignScreen === 'function') renderCampaignScreen();
  }

  // =========================================================
  // 2-ROUND CONFRONTATION MODAL
  // =========================================================
  const CONFRONTATIONS = {
    dprd: {
      title: 'Sidang Tertutup Ketua DPRD',
      titleEn: 'Closed-Door Council Hearing',
      rounds: [
        {
          line: 'Anggaran yang Anda ajukan belum terasa adil bagi semua fraksi. Apa alasan saya harus mengetuk palu hari ini?',
          lineEn: 'Your proposed budget does not satisfy the factions. Why should I approve it today?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Ini kebutuhan darurat rakyat, fraksi tak boleh menyandera kota.', textEn: 'This is urgent for citizens; factions cannot stall the city.', meter: 12, reply: 'Berani juga Anda bicara langsung. Baik, lanjut ke poin berikut.', replyEn: 'Bold answer. Very well, next point.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kita buka ruang revisi kecil agar program daerah pemilihan tetap masuk.', textEn: 'Let us open minor revisions so district priorities stay included.', meter: 20, reply: 'Nah, ini baru bahasa politik yang dewasa. Saya dengarkan.', replyEn: 'Now that is mature politics. I am listening.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Saya bawa data serapan APBD transparan agar semua fraksi aman di audit.', textEn: 'I brought transparent APBD data so every faction stays audit-safe.', meter: 16, reply: 'Bagus, angka yang bersih mengurangi risiko politik kami.', replyEn: 'Good, clean numbers reduce our political risk.' }
          ]
        },
        {
          line: 'Terakhir — kalau publik mengkritik keputusan ini minggu depan, siapa yang pasang badan?',
          lineEn: 'One last thing — if the public pushes back next week, who takes responsibility?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Saya berdiri di depan sebagai Walikota. Dewan cukup mengawal fungsi pengawasan.', textEn: 'I stand in front as Mayor. Council simply handles oversight.', meter: 22, reply: 'Menarik. Komitmen seperti itu jarang saya dengar di ruangan ini.', replyEn: 'Impressive. Rare to hear real ownership in this room.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kita gelar konferensi pers bersama agar citra eksekutif dan dewan sama-sama kuat.', textEn: 'We hold a joint press briefing so both branches look united.', meter: 18, reply: 'Cerdas. Stabilitas koalisi terjaga.', replyEn: 'Smart. Coalition stability preserved.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Kita siapkan kanal aduan terbuka sehingga kritik berubah jadi perbaikan.', textEn: 'We open a public feedback channel to turn criticism into fixes.', meter: 14, reply: 'Cukup masuk akal. Mari kita lihat hasilnya.', replyEn: 'Reasonable enough. Let us see the results.' }
          ]
        }
      ]
    },
    investor: {
      title: 'Negosiasi Meja Konsorsium',
      titleEn: 'Investor Roundtable Negotiation',
      rounds: [
        {
          line: 'Kami siap mengucurkan modal besar di Cakrawala, tapi perizinan masih lambat dan aturan lingkungan terlalu ketat.',
          lineEn: 'We are ready to invest heavily in Cakrawala, but permits are slow and green rules feel strict.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Standar lingkungan tidak bisa ditawar. Yang bisa saya percepat hanya izin digital.', textEn: 'Green standards are non-negotiable. I will only speed up digital permits.', meter: 15, reply: 'Keras, tapi jelas. Investor lebih suka aturan pasti.', replyEn: 'Tough, but clear. Capital prefers certainty.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kami beri insentif pajak 2 tahun dengan syarat 60% tenaga kerja warga lokal.', textEn: 'We offer a 2-year tax break if 60% of jobs go to local residents.', meter: 22, reply: 'Tawaran yang adil! Itu cocok untuk citra perusahaan kami juga.', replyEn: 'Fair deal! That works for our brand too.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Mari kita bentuk desk investasi khusus agar proyek berjalan bertahap dan aman.', textEn: 'Let us form a joint investment desk to roll out safely in phases.', meter: 18, reply: 'Langkah terukur. Rekan saya akan senang mendengarnya.', replyEn: 'Measured move. My partners will like that.' }
          ]
        },
        {
          line: 'Bagaimana Anda menjamin proyek kami tidak berhenti di tengah jalan karena protes warga?',
          lineEn: 'How do you guarantee our project will not stall due to protests?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Selama izin sah dan kewajiban CSR dipenuhi, pemerintah kota menjamin kepastian.', textEn: 'As long as permits and CSR are honored, City Hall ensures certainty.', meter: 20, reply: 'Itu jaminan yang kami butuhkan. Sepakat!', replyEn: 'That is the assurance we needed. Deal!' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Sisihkan 5% dana untuk ruang terbuka dan dialog rutin dengan ketua RT setempat.', textEn: 'Allocate 5% to public parks and regular neighborhood dialogues.', meter: 24, reply: 'Sangat cerdas. Risikonya turun drastis.', replyEn: 'Very smart. Social risk drops sharply.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Kita publikasikan seluruh dampak proyek secara terbuka sebelum alat berat masuk.', textEn: 'Publish the full impact report before ground breaks.', meter: 14, reply: 'Transparansi cukup membantu meredam rumor.', replyEn: 'Transparency helps quiet rumors.' }
          ]
        }
      ]
    },
    aktivis: {
      title: 'Dialog Terbuka Bersama Warga',
      titleEn: 'Townhall Dialogue with Activists',
      rounds: [
        {
          line: 'Spanduk kami di depan Balaikota bukan untuk membuat rusuh — warga hanya lelah janji tanpa bukti.',
          lineEn: 'Our banners outside City Hall are not for chaos — citizens are tired of empty promises.',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Sampaikan daftar 3 masalah paling mendesak sekarang, saya catat tanpa perantara.', textEn: 'Give me the top 3 urgent issues right now — no middlemen.', meter: 22, reply: 'Akhirnya pemimpin yang mau duduk dan mendengar langsung.', replyEn: 'Finally a leader willing to sit and listen.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kita bentuk tim warga-pemkot untuk memantau anggaran proyek minggu depan.', textEn: 'Let us form a citizen-city team to monitor the budget next week.', meter: 24, reply: 'Itu langkah nyata yang kami tunggu selama ini.', replyEn: 'That is the real step we have waited for.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'APBD terbatas, tapi saya siap buka data prioritas agar kalian ikut mengawasi.', textEn: 'APBD is tight, so I will open priority data for joint oversight.', meter: 16, reply: 'Jujur lebih baik daripada janji manis.', replyEn: 'Honesty beats sweet promises.' }
          ]
        },
        {
          line: 'Maukah Anda turun langsung ke lapangan akhir pekan ini tanpa pengawalan berlebihan?',
          lineEn: 'Will you visit the neighborhood yourself this weekend without heavy security?',
          opts: [
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Siap. Sabtu pagi saya datang langsung melihat kondisinya.', textEn: 'Yes. Saturday morning I will walk the street myself.', meter: 24, reply: 'Warga akan menghargai kehadiran Anda. Terima kasih, Walikota.', replyEn: 'Residents will respect that. Thank you, Mayor.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Saya datang bersama Wakil dan dinas terkait agar solusi bisa langsung jalan.', textEn: 'I will bring my Deputy and agencies so fixes start immediately.', meter: 20, reply: 'Lebih baik lagi — biar tidak berhenti di foto saja.', replyEn: 'Even better — so it does not stop at photos.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Kita mulai dari forum RW terbuka di balai warga dulu agar semua suara terdengar.', textEn: 'Start with an open community hall forum so everyone speaks.', meter: 14, reply: 'Cukup adil sebagai langkah awal.', replyEn: 'Fair enough as a first step.' }
          ]
        }
      ]
    }
  };

  function openConfrontation(actorKey) {
    const key = CONFRONTATIONS[actorKey] ? actorKey : (['dprd', 'investor', 'aktivis'][Math.floor(Math.random() * 3)]);
    activeConfrontation = { key, data: CONFRONTATIONS[key], round: 0, meter: 42, lastReply: '' };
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
    const portrait = PORTRAITS[key];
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

  // =========================================================
  // MINI-NEWSPAPER ("WARTA NUSAPURA") WITH 4-ACT ARC
  // =========================================================
  function showMiniNewspaper(force) {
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
            <img src="${PORTRAITS[best.key]}" alt="${NPC_META[best.key].name}" />
            <div>
              <div style="font-size:10px;font-weight:900;color:#166534;">${en ? 'STRONGEST ALLY' : 'PALING MENDUKUNG'}</div>
              <div style="font-size:13px;font-weight:800;color:#0f172a;">${NPC_META[best.key].name}</div>
              <div style="font-size:11px;color:#334155;">${en ? 'Relation' : 'Relasi'}: <b>${best.rel}</b></div>
            </div>
          </div>
          <div class="livingPaperFace bad">
            <img src="${PORTRAITS[worst.key]}" alt="${NPC_META[worst.key].name}" />
            <div>
              <div style="font-size:10px;font-weight:900;color:#991b1b;">${en ? 'MOST CRITICAL' : 'PALING KRITIS'}</div>
              <div style="font-size:13px;font-weight:800;color:#0f172a;">${NPC_META[worst.key].name}</div>
              <div style="font-size:11px;color:#334155;">${en ? 'Relation' : 'Relasi'}: <b>${worst.rel}</b></div>
            </div>
          </div>
        </div>
        <button type="button" class="primaryBtn" style="width:100%;margin-top:14px;" onclick="document.getElementById('livingPaperModal').style.display='none';">
          ${en ? 'Continue Governing →' : 'Lanjut Memimpin →'}
        </button>
      </div>
    `;
  }

  function buildToolbarHtml() {
    const s = getGameState();
    const en = isEnglish();
    const arc = getStoryArc(s && s.year ? s.year : 1);
    const mayorPort = getCandidatePortrait(s && s.selectedMayor ? s.selectedMayor : 'ardhan');
    return `
      <div class="livingQuickStrip">
        <div class="livingArcBadge" style="border-color:${arc.color}66;color:${arc.color};">
          <img src="${mayorPort}" alt="Mayor" style="width:20px;height:20px;border-radius:999px;object-fit:cover;object-position:center 18%;" />
          <span>${en ? arc.titleEn : arc.title}</span>
        </div>
        <button type="button" class="livingQuickBtn" onclick="LivingNPC.openConfrontation()">🎙️ ${en ? 'Face NPC' : 'Hadapi NPC'}</button>
        <button type="button" class="livingQuickBtn" onclick="LivingNPC.showMiniNewspaper(true)">🗞️ ${en ? 'City Press' : 'Koran Kota'}</button>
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
    buildToolbarHtml
  };
})();

window.LivingNPC = LivingNPC;

/**
 * Living NPC Engine for Walikota Simulator (Nusapura)
 * Modules:
 * 1. Consistent Illustrated Portrait Resolver (6 editorial portraits, mood-graded)
 * 2. Drama Segitiga & Incoming Chat/Memo Notifications with quick replies
 * 3. 2-3 Round Confrontation / Negotiation Modal with live patience meter
 * 4. Mini-Newspaper Rhythm Recap ("Kilas Balik Kota") on period changes
 */

const LivingNPC = (function () {
  const VER = '20261223';

  const PORTRAITS = {
    walikota: `images/portraits/walikota.jpg?v=${VER}`,
    wakil:    `images/portraits/wakil.jpg?v=${VER}`,
    dprd:     `images/portraits/dprd.jpg?v=${VER}`,
    sekda:    `images/portraits/sekda.jpg?v=${VER}`,
    investor: `images/portraits/investor.jpg?v=${VER}`,
    aktivis:  `images/portraits/aktivis.jpg?v=${VER}`
  };

  const NPC_META = {
    wakil:    { name: 'Wakil Walikota', role: 'Rekan Koalisi & Lapangan', color: '#2dd4bf' },
    dprd:     { name: 'Ketua DPRD', role: 'Pimpinan Parlemen Kota', color: '#f87171' },
    sekda:    { name: 'Sekda Kota', role: 'Panglima Birokrasi & APBD', color: '#93c5fd' },
    investor: { name: 'Konsorsium Pengusaha', role: 'Investor & Pengembang', color: '#fbbf24' },
    aktivis:  { name: 'Koalisi Warga & Aktivis', role: 'Suara Jalanan & Lingkungan', color: '#4ade80' },
    walikota: { name: 'Walikota', role: 'Kepala Daerah Nusapura', color: '#fde047' }
  };

  // Triangle rivalry map: pleasing X provokes Y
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
    if (actorKey === 'walikota') return PORTRAITS.walikota;
    return PORTRAITS[resolveKey(actorKey, hintText)] || PORTRAITS.sekda;
  }

  function getMoodClass(rel) {
    if (rel >= 68) return 'mood-ally';
    if (rel < 40) return 'mood-critical';
    return 'mood-neutral';
  }

  function getGameState() {
    return (typeof state !== 'undefined' && state) ? state : null;
  }

  function isEnglish() {
    const s = getGameState();
    return !!(s && s.lang === 'en');
  }

  // Adjust actor relation safely if state.actors exists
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
  // STAGE 2: INCOMING CHAT / MEMO NOTIFICATIONS + QUICK REPLY
  // =========================================================
  function showIncomingMemo(cfg) {
    const existing = document.getElementById('livingMemoToast');
    if (existing) existing.remove();
    if (memoTimer) { clearTimeout(memoTimer); memoTimer = null; }

    const key = resolveKey(cfg.senderKey, cfg.senderName);
    const meta = NPC_META[key] || NPC_META.wakil;
    const portrait = PORTRAITS[key] || PORTRAITS.wakil;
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
        <img src="${portrait}" alt="${meta.name}" class="livingMemoAvatar" />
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
    memoTimer = setTimeout(dismiss, 11000);
  }

  function onDecision(choice, ev) {
    const s = getGameState();
    if (!s || !choice) return;
    const turn = s.turn || 0;
    if (turn === lastMemoTurn) return;

    const fx = choice.fx || {};
    const actorHint = (ev && (ev.actor || ev.category || ev.title)) || '';
    const primaryKey = resolveKey(ev && ev.actor, actorHint);
    const rivalKey = RIVAL_MAP[primaryKey] || 'dprd';
    const en = isEnglish();

    // Strong economic / risky decision triggers dramatic rival reaction
    const severe = (fx.risk && fx.risk >= 5) || (fx.sat && fx.sat <= -4) || (fx.apbd && Math.abs(fx.apbd) >= 0.4);
    const showChance = severe || (turn % 2 === 1);
    if (!showChance) return;

    lastMemoTurn = turn;
    const evTitle = (ev && ev.title ? String(ev.title).slice(0, 42) : (en ? 'your last policy' : 'keputusan tadi'));

    const templates = {
      dprd: [
        en ? `Council members are whispering about "${evTitle}". Do not bypass us next time.` : `Fraksi mulai ramai soal "${evTitle}". Jangan kaget kalau rapat banggar memanas.`,
        en ? `Your move on "${evTitle}" raised eyebrows in parliament.` : `Langkah soal "${evTitle}" bikin ruang fraksi ramai. Pastikan angkanya rapi.`
      ],
      aktivis: [
        en ? `The streets are reacting to "${evTitle}". Citizens expect transparency.` : `Warga mulai bergerak merespons "${evTitle}". Kami menunggu kejelasan Anda.`,
        en ? `We heard what happened with "${evTitle}". Don't sacrifice ordinary people.` : `Kabar soal "${evTitle}" sudah sampai ke lapangan. Jangan korbankan warga kecil.`
      ],
      investor: [
        en ? `Investors noted "${evTitle}". Predictability keeps capital in Nusapura.` : `Pasar membaca sinyal "${evTitle}". Kepastian aturan penting agar modal tak kabur.`,
        en ? `Regarding "${evTitle}" — my partners are waiting for your next signal.` : `Terkait "${evTitle}", para mitra usaha sedang menunggu arah kebijakan Anda berikutnya.`
      ],
      wakil: [
        en ? `Heads up, Mayor — I just calmed down residents after "${evTitle}".` : `Siap lapor, saya baru saja meredam warga usai keputusan "${evTitle}".`,
        en ? `Solid call on "${evTitle}". I'll back you up in tomorrow's field visit.` : `Langkah soal "${evTitle}" cukup berani. Besok saya bantu kawal di lapangan.`
      ],
      sekda: [
        en ? `Reminder: "${evTitle}" shifts our quarterly fiscal buffer. Keep an eye on APBD.` : `Catatan cepat: "${evTitle}" ikut menggeser ruang fiskal kuartal ini. Jaga APBD tetap aman.`,
        en ? `Audit trail for "${evTitle}" has been logged by BPKAD.` : `Berkas administrasi "${evTitle}" sudah dicatat BPKAD. Aman bila disiplin.`
      ]
    };

    const list = templates[rivalKey] || templates.wakil;
    const text = list[turn % list.length];

    setTimeout(() => {
      showIncomingMemo({
        senderKey: rivalKey,
        senderName: NPC_META[rivalKey].name,
        tag: en ? 'Reactive Memo • just now' : 'Reaksi Cepat • baru saja',
        accent: NPC_META[rivalKey].color,
        text,
        replies: [
          { label: en ? 'Open Dialogue' : 'Ajak Bicara', delta: 2, replyToast: en ? 'Appreciated — let us meet.' : 'Terima kasih, nanti kita bahas langsung.' },
          { label: en ? 'Stand Firm' : 'Jalan Terus', delta: -1, replyToast: en ? 'Understood. We will watch.' : 'Baik, kami akan tetap memantau.' }
        ]
      });
    }, 650);
  }

  // =========================================================
  // STAGE 3: 2-3 ROUND NEGOTIATION / CONFRONTATION MODAL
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
            { tone: '🔥 Tegas', toneEn: '🔥 Firm', text: 'Standar lingkungan tidak bisa ditawar. Yang bisa saya percepat hanya izin digital.', textEn: 'Green standards are non-negotiable. I will only speed up digital permits.', meter: 15, reply: 'Keras, tapi jelas. Investor lebih suka aturan pasti daripada janji abu-abu.', replyEn: 'Tough, but clear. Capital prefers certainty.' },
            { tone: '🤝 Kompromi', toneEn: '🤝 Compromise', text: 'Kami beri insentif pajak 2 tahun dengan syarat 60% tenaga kerja warga lokal.', textEn: 'We offer a 2-year tax break if 60% of jobs go to local residents.', meter: 22, reply: 'Tawaran yang adil! Itu cocok untuk citra perusahaan kami juga.', replyEn: 'Fair deal! That works for our brand too.' },
            { tone: '🧠 Diplomatis', toneEn: '🧠 Diplomatic', text: 'Mari kita bentuk desk investasi khusus agar proyek berjalan bertahap dan aman.', textEn: 'Let us form a joint investment desk to roll out safely in phases.', meter: 18, reply: 'Langkah terukur. Rekan saya di konsorsium akan senang mendengarnya.', replyEn: 'Measured move. My partners will like that.' }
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
    const data = CONFRONTATIONS[key];
    activeConfrontation = { key, data, round: 0, meter: 42, lastReply: '' };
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

        <div class="livingConfMeterWrap">
          <div class="livingConfMeterBar" style="width:${Math.max(4, Math.min(100, meter))}%;background:${moodColor};"></div>
        </div>

        ${done ? `
          <div class="livingConfQuote" style="border-left-color:${moodColor};">
            ${lastReply ? `<b>"${lastReply}"</b><br/><br/>` : ''}
            ${meter >= 70
              ? (en ? '🎉 <b>Strategic Breakthrough!</b> You won the room (+3% Approval, +0.15T APBD, +8 Relation).' : '🎉 <b>Kesepakatan Strategis!</b> Anda berhasil memenangkan ruangan (+3% Kepuasan, +0.15T APBD, +8 Relasi).')
              : (en ? '🤝 <b>Cold Compromise.</b> Tensions cooled slightly (+1% Approval, +4 Relation).' : '🤝 <b>Kompromi Dingin.</b> Ketegangan mereda sebagian (+1% Kepuasan, +4 Relasi).')}
          </div>
          <button type="button" class="primaryBtn" style="width:100%;margin-top:12px;" onclick="LivingNPC.finishConfrontation()">
            ${en ? 'Seal Agreement & Return →' : 'Tutup Sesi & Lanjut Memimpin →'}
          </button>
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
    const { data, round } = activeConfrontation;
    const r = data.rounds[round];
    if (!r || !r.opts[idx]) return;
    const opt = r.opts[idx];
    activeConfrontation.meter = Math.max(0, Math.min(100, activeConfrontation.meter + opt.meter));
    activeConfrontation.lastReply = isEnglish() ? opt.replyEn : opt.reply;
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
  // STAGE 4: MINI-NEWSPAPER RHYTHM RECAP ("KILAS NUSAPURA")
  // =========================================================
  function showMiniNewspaper(force) {
    const s = getGameState();
    const yr = (s && s.year) ? s.year : 1;
    if (!force && lastPaperYear === yr) return;
    lastPaperYear = yr;

    const en = isEnglish();
    const sat = s && s.sat != null ? Math.round(s.sat) : 60;
    const apbd = s && s.apbd != null ? Number(s.apbd).toFixed(2) : '2.00';
    const risk = s && s.risk != null ? Math.round(s.risk) : 20;

    // Pick happiest and angriest NPC from live relations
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
          <div style="font-size:10px;letter-spacing:2px;font-weight:900;color:#78350f;">${en ? 'SPECIAL EDITION • YEAR' : 'EDISI KILAS • TAHUN KE-'}${yr}</div>
          <div style="font-family:Georgia,serif;font-size:24px;font-weight:900;color:#1c1917;line-height:1.1;margin-top:2px;">WARTA NUSAPURA</div>
        </div>
        <h3 style="font-family:Georgia,serif;font-size:18px;color:#0f172a;margin:12px 0 8px;line-height:1.25;">${headline}</h3>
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
    const en = isEnglish();
    return `
      <div class="livingQuickStrip">
        <button type="button" class="livingQuickBtn" onclick="LivingNPC.openConfrontation()">🎙️ ${en ? 'Face NPC' : 'Hadapi NPC'}</button>
        <button type="button" class="livingQuickBtn" onclick="LivingNPC.showMiniNewspaper(true)">🗞️ ${en ? 'City Press' : 'Koran Kota'}</button>
      </div>
    `;
  }

  return {
    resolveKey,
    getPortraitSrc,
    getMoodClass,
    onDecision,
    showIncomingMemo,
    openConfrontation,
    pickConfrontationOption,
    finishConfrontation,
    closeConfrontation,
    showMiniNewspaper,
    buildToolbarHtml
  };
})();

window.LivingNPC = LivingNPC;

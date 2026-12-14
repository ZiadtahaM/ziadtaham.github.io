/* Bayt interactive demo - conversation engine.
   What actually runs here: Arabic text parsing, retrieval over the demo knowledge
   base in data.js, policy checks, reply composition and commission math.
   What is simulated: WhatsApp transport, speech-to-text, image and video reading,
   calendar writes and the human handover. The honesty table says so in Arabic. */

(function () {
  'use strict';

  var state = {
    handover: false,
    lastUnit: null,
    askedShowing: false,
    started: 0,
    turn: 0,
  };

  var $ = function (sel) { return document.querySelector(sel); };
  var el = function (tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  function money(n) {
    return n.toLocaleString('en-US') + ' ر.س';
  }

  function normalize(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
      .replace(/\s+/g, ' ')
      .trim();
  }

  var DISTRICTS = ['الملقا', 'حطين', 'النرجس', 'الياسمين', 'العليا', 'النخيل', 'الصحافة', 'الملز', 'القيروان', 'الربيع'];

  var HUNDREDS = {
    'مية': 100, 'مائة': 100, 'ميه': 100,
    'ميتين': 200, 'مئتين': 200,
    'ثلاثمية': 300, 'ثلاثمائة': 300,
    'اربعمية': 400, 'اربعمائة': 400,
    'خمسمية': 500, 'خمسمائة': 500,
    'ستميه': 600, 'ستمائة': 600,
    'سبعمية': 700, 'سبعمائة': 700,
    'ثمانمية': 800, 'ثمانمائة': 800,
    'تسعمية': 900, 'تسعمائة': 900
  };

  function parseBudget(raw) {
    var t = normalize(raw);
    var m, n;
    // 1.8 مليون / 980 ألف / 1,800,000
    m = t.match(/(\d+(?:[.,]\d+)?)\s*(مليون|مليونين|الف|ألف)/);
    if (m) {
      n = parseFloat(m[1].replace(',', ''));
      if (m[2] === 'مليون') return Math.round(n * 1000000);
      if (m[2] === 'مليونين') return Math.round(n * 2000000);
      return Math.round(n * 1000);
    }
    // مليون وثمانمائة ألف / مليون و800 ألف
    m = t.match(/مليون\s*و\s*(\d{2,3})\s*(الف|ألف)?/);
    if (m) return 1000000 + Number(m[1]) * (m[2] ? 1000 : 1);
    m = t.match(/مليون\s*و\s*([^\s]+)\s*(الف|ألف)?/);
    if (m && HUNDREDS[m[1]]) return 1000000 + HUNDREDS[m[1]] * (m[2] ? 1000 : 1);
    if (/مليونين/.test(t)) return 2000000;
    m = t.match(/([^\s]+)\s*(الف|ألف)/);
    if (m && HUNDREDS[m[1]]) return HUNDREDS[m[1]] * 1000;
    m = t.match(/(\d{6,})/);
    if (m) return Number(m[1]);
    return null;
  }

  function parseBeds(raw) {
    var t = normalize(raw);
    if (/غرفتين/.test(t)) return 2;
    var m = t.match(/(\d)\s*(غرف|غرفه|نوم)/);
    if (m) return Number(m[1]);
    var words = { 'ثلاث': 3, 'ثلاثه': 3, 'اربع': 4, 'اربعه': 4, 'خمس': 5, 'خمسه': 5, 'ست': 6 };
    for (var w in words) {
      if (new RegExp(w + '\\s*(غرف|غرفه)').test(t)) return words[w];
    }
    return null;
  }

  function parse(raw) {
    var t = normalize(raw);
    var out = {
      text: raw,
      district: null,
      beds: null,
      budget: null,
      ready: null,
      intent: 'general',
      discountPct: null,
      flags: {},
      raw: t,
    };

    DISTRICTS.forEach(function (d) {
      if (t.indexOf(normalize(d)) !== -1 && !out.district) out.district = d;
    });

    out.beds = parseBeds(t);
    out.budget = parseBudget(t);

    if (/جاهز|فوري|على طول|استلام قريب|بسرعه/.test(t)) out.ready = 'ready';
    if (/على الخارطه|على الخارطة|مستقبل|2027|2028|انتظر/.test(t)) out.ready = 'offplan';

    var pct = t.match(/(\d{1,2})\s*(٪|%)/);
    var f = out.flags;
    if (/خصم|تخفيض|نزل|ارخص|اقل من السعر|تفاوض/.test(t)) { f.discount = true; out.discountPct = pct ? Number(pct[1]) : null; }
    if (/تقسيط|اقساط|قسط|دفعات|سنوات|تمويل/.test(t)) f.installment = true;
    if (/صك|ملكيه|ملكية|قضيه|قضية|رهن|عقد|قانون|ترخيص|ورثه|ورثة|نزاع/.test(t)) f.legal = true;
    if (/عائد|ارباح|استثمار|ايجار مضمون|اعاده بيع/.test(t)) f.yield = true;
    if (/شكوى|زعلان|موظف|مدير|سيء/.test(t)) f.complaint = true;
    if (/عمول|نسبتكم|نسبة المكتب/.test(t)) f.commission = true;
    if (/معاينه|معاينة|زياره|زيارة|موعد|اشوف|أشوف/.test(t)) f.showing = true;
    if (/عرض سعر|اعرض|أعرض|عرضي/.test(t)) f.offer = true;

    out.intent = f.discount ? 'discount'
      : f.installment ? 'installment'
      : f.legal ? 'legal'
      : f.yield ? 'yield'
      : f.offer ? 'offer'
      : f.complaint ? 'complaint'
      : f.commission ? 'commission'
      : f.showing ? 'showing'
      : 'general';

    return out;
  }

  function matchUnits(p) {
    if (p.hint) {
      var hu = UNITS.filter(function (u) { return u.code === p.hint; })[0];
      if (hu) {
        var rest = UNITS.filter(function (u) { return u.code !== p.hint; }).map(function (u) {
          return { unit: u, score: 10, why: ['بديل متاح'] };
        });
        rest.sort(function (a, b) { return a.unit.price - b.unit.price; });
        return [{ unit: hu, score: 100, why: ['مطابقة من وصف ' + (p.mediaKind === 'photo' ? 'الصورة' : 'المقطع') + ' (محاكاة)'] }].concat(rest);
      }
    }
    var list = UNITS.map(function (u) {
      var score = 0;
      var why = [];
      if (p.district && u.district === p.district) { score += 40; why.push('نفس الحي'); }
      if (p.beds && u.beds === p.beds) { score += 25; why.push('نفس عدد الغرف'); }
      if (p.budget) {
        if (u.price <= p.budget) { score += 30; why.push('داخل الميزانية'); }
        else if (u.price <= p.budget * 1.08) { score += 8; why.push('أعلى من الميزانية ٨٪'); }
        else { score -= 15; why.push('أعلى من الميزانية'); }
      }
      if (p.ready === 'ready' && u.status === 'جاهزة') { score += 15; why.push('استلام فوري'); }
      if (p.ready === 'offplan' && u.status !== 'جاهزة') { score += 15; why.push('على الخارطة'); }
      return { unit: u, score: score, why: why };
    });
    list.sort(function (a, b) { return b.score - a.score; });
    return list;
  }

  function policyCheck(p, best) {
    var checks = [];
    var blocked = false;
    var reasons = [];
    var f = p.flags || {};

    if (f.discount) {
      var pct = p.discountPct;
      if (pct !== null && pct <= POLICIES.maxDiscountPct) {
        blocked = true;
        reasons.push('خصم ' + pct + '٪ داخل الحد المسموح، لكنه يحتاج موافقة المدير قبل الرد.');
        checks.push({ ok: false, text: 'الخصم يحتاج موافقة المدير' });
      } else {
        blocked = true;
        reasons.push(pct
          ? 'طلب خصم ' + pct + '٪، والحد المسموح للرد الآلي ' + POLICIES.maxDiscountPct + '٪ وبموافقة المدير.'
          : 'طلب تفاوض على السعر، وأي خصم يحتاج موافقة المدير.');
        checks.push({ ok: false, text: 'خصم داخل الحد المسموح (٣٪ كحد أقصى)' });
      }
    }
    if (f.installment) {
      blocked = true;
      reasons.push('طلب تقسيط أو جدولة دفعات، وهو خارج خطة السداد المعلنة للمطور.');
      checks.push({ ok: false, text: 'خطط السداد المعلنة للمطور فقط' });
    }
    if (f.legal) {
      blocked = true;
      reasons.push('سؤال عن الصك أو الملكية أو العقد، وهذا خارج نطاق الرد الآلي.');
      checks.push({ ok: false, text: 'لا يرد على المسائل القانونية أو الصك' });
    }
    if (f.yield) {
      blocked = true;
      reasons.push('طلب ضمان عائد أو إعادة بيع، وهذا ما لا يضمنه المكتب.');
      checks.push({ ok: false, text: 'لا يضمن عائدًا إيجاريًا أو إعادة بيع' });
    }
    if (f.offer) {
      blocked = true;
      reasons.push('العميل يعرض سعرًا، واستلام العروض يحتاج موظفًا.');
      checks.push({ ok: false, text: 'لا يستلم عروض أسعار' });
    }
    if (f.complaint) {
      blocked = true;
      reasons.push('شكوى أو طلب مدير.');
      checks.push({ ok: false, text: 'الشكاوى تروح لموظف' });
    }
    if (!blocked) {
      checks.push({ ok: true, text: 'السؤال داخل ما سمح به الوسيط: سعر، توفر، مساحة، استلام' });
      if (!best || best.score < 35) {
        checks.push({ ok: true, text: 'لا توجد وحدة مطابقة بدرجة كافية، والرد يذكر ذلك' });
      }
    }
    return { blocked: blocked, reason: reasons.join(' '), checks: checks };
  }

  function composeReply(p, best, verdict) {
    if (verdict.blocked) return null;

    if (p.flags && p.flags.showing && state.lastUnit) {
      var su = state.lastUnit;
      return 'تمام، ' + su.code + ' في ' + su.district + '. المواعيد المتاحة للمعاينة: غدًا ١١:٠٠ ص أو ٥:٣٠ م، ' +
        'والمعاينة مع ' + AGENCY.manager + '. أي وقت يناسبك؟';
    }

    if (p.intent === 'commission') {
      var cu = (best && best.score >= 35) ? best.unit : (state.lastUnit || UNITS.slice().sort(function (a, b) { return a.price - b.price; })[0]);
      var c = Math.round(cu.price * POLICIES.commissionPct / 100);
      return 'عمولة المكتب ' + POLICIES.commissionPct + '٪ ويتحملها المطور، ما تنضاف على سعرك. ' +
        'على ' + cu.code + ' بسعر ' + money(cu.price) + '، العمولة ' + money(c) + '.';
    }

    if (best && best.score >= 35) {
      var u = best.unit;
      var prefix = '';
      if (p.hint && p.reads) {
        prefix = 'قرأت ' + (p.mediaKind === 'photo' ? 'الصورة' : 'المقطع') + ': ' + p.reads.join('، ') + '. ';
      }
      var lines = 'لقيت لك ' + u.type + ' في ' + u.district + ': ' + u.code + ' — ' +
        u.beds + ' غرف، ' + u.area + ' م²' + (u.floor ? '، الدور ' + u.floor : '') +
        '، ' + money(u.price) + '، ' + u.status + ' والاستلام ' + u.handover + '.';
      var feats = u.features.length ? ' فيها ' + u.features.join(' و') + '.' : '';
      return prefix + lines + feats + ' تحب أحجز لك معاينة؟';
    }

    if (!p.district && !p.beds && !p.budget && !p.hint) {
      return 'أقدر أساعدك في الوحدات المتاحة والمعاينات. عندنا وحدات في الملقا وحطين والنرجس والياسمين — أي حي تفضّل، وكم ميزانيتك؟';
    }
    var closest = UNITS.slice().sort(function (a, b) { return a.price - b.price; })[0];
    var where = p.district ? 'في ' + p.district + ' ' : '';
    return 'ما عندي وحدة مطابقة ' + where + 'بالمواصفات اللي ذكرتها. ' +
      'أقل سعر متاح حاليًا ' + closest.code + ' في ' + closest.district + ' بسعر ' + money(closest.price) +
      '. تحب أوسّع البحث على حي قريب؟';
  }

  /* ---------- rendering ---------- */

  function scrollThread() {
    var th = $('#thread');
    th.scrollTop = th.scrollHeight;
  }

  function addBubble(opts) {
    var wrap = el('div', 'msg ' + (opts.me ? 'me' : 'them'));
    if (opts.kind && opts.kind !== 'text') {
      var media = el('div', 'media media-' + opts.kind);
      media.innerHTML = opts.mediaHtml || '';
      wrap.appendChild(media);
    }
    if (opts.caption) wrap.appendChild(el('div', 'caption', opts.caption));
    if (opts.text) {
      var b = el('div', 'bubble');
      b.textContent = opts.text;
      wrap.appendChild(b);
    }
    if (opts.note) wrap.appendChild(el('div', 'note', opts.note));
    if (opts.stamp) wrap.appendChild(el('div', 'stamp', opts.stamp));
    $('#thread').appendChild(wrap);
    scrollThread();
    return wrap;
  }

  function nowStamp() {
    var d = new Date();
    return d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' });
  }

  function handoverCard(reason) {
    var card = el('div', 'handover');
    card.appendChild(el('div', 'ho-title', 'تم تحويل المحادثة إلى ' + AGENCY.manager));
    card.appendChild(el('div', 'ho-role', AGENCY.managerRole + ' · وكالة نجد العقارية'));
    card.appendChild(el('div', 'ho-reason', 'السبب: ' + reason));
    card.appendChild(el('div', 'ho-stop', 'المساعد الآلي توقف عن الرد على هذه المحادثة.'));
    var btn = el('button', 'ghost', 'استئناف العرض');
    btn.addEventListener('click', reset);
    card.appendChild(btn);
    $('#thread').appendChild(card);
    scrollThread();
  }

  function chip(text, cls) {
    var c = el('span', 'chip ' + (cls || ''), text);
    return c;
  }

  function renderTrace(p, matches, verdict, kindLabel, ms) {
    var t = $('#trace');
    t.innerHTML = '';

    var head = el('div', 'trace-head');
    head.appendChild(el('div', 'trace-title', 'مسار المعالجة'));
    head.appendChild(el('div', 'trace-ms', 'زمن المعالجة ' + ms + ' مللي ثانية · رسالة #' + state.turn));
    t.appendChild(head);

    function step(num, title, body, tone) {
      var s = el('div', 'step ' + (tone || ''));
      var h = el('div', 'step-h');
      h.appendChild(el('span', 'step-n', String(num)));
      h.appendChild(el('span', 'step-t', title));
      s.appendChild(h);
      var b = el('div', 'step-b');
      if (typeof body === 'string') b.textContent = body;
      else b.appendChild(body);
      s.appendChild(b);
      t.appendChild(s);
      return s;
    }

    // 1 receive
    var b1 = el('div');
    b1.appendChild(chip(kindLabel, 'k'));
    if (p.text) b1.appendChild(el('div', 'small', '«' + p.text.slice(0, 90) + (p.text.length > 90 ? '…' : '') + '»'));
    step(1, 'استقبال الرسالة', b1);

    // 2 understand
    var b2 = el('div', 'fields');
    function field(label, value, muted) {
      var f = el('div', 'field' + (muted ? ' muted' : ''));
      f.appendChild(el('span', 'fl', label));
      f.appendChild(el('span', 'fv', value));
      b2.appendChild(f);
    }
    field('الحي', p.district || 'غير محدد');
    field('الغرف', p.beds ? p.beds + ' غرف' : 'غير محدد');
    field('الميزانية', p.budget ? money(p.budget) : 'غير محددة');
    field('الاستلام', p.ready === 'ready' ? 'فوري' : p.ready === 'offplan' ? 'على الخارطة' : 'غير محدد');
    field('النية', intentLabel(p.intent));
    if (p.discountPct) field('نسبة الخصم', p.discountPct + '٪');
    step(2, 'فهم الطلب', b2);

    // 3 match
    var b3 = el('div', 'cands');
    matches.slice(0, 4).forEach(function (m, i) {
      var row = el('div', 'cand' + (i === 0 && m.score >= 35 ? ' best' : ''));
      var top = el('div', 'cand-top');
      top.appendChild(el('span', 'code', m.unit.code));
      top.appendChild(el('span', 'dist', m.unit.district + ' · ' + m.unit.beds + ' غرف · ' + money(m.unit.price)));
      row.appendChild(top);
      var bar = el('div', 'bar');
      var fill = el('i');
      fill.style.width = Math.max(0, Math.min(100, m.score + 40)) + '%';
      bar.appendChild(fill);
      row.appendChild(bar);
      if (m.why.length) row.appendChild(el('div', 'why', m.why.join(' · ')));
      b3.appendChild(row);
    });
    step(3, 'المطابقة على قاعدة المعرفة', b3);

    // 4 policy
    var b4 = el('div', 'checks');
    verdict.checks.forEach(function (c) {
      var r = el('div', 'check ' + (c.ok ? 'ok' : 'no'));
      r.appendChild(el('span', 'ck', c.ok ? '✓' : '✗'));
      r.appendChild(el('span', 'ct', c.text));
      b4.appendChild(r);
    });
    step(4, 'فحص صلاحيات الوسيط', b4);

    // 5 decision
    var b5 = el('div');
    if (verdict.blocked) {
      b5.appendChild(chip('تحويل لإنسان', 'warn'));
      b5.appendChild(el('div', 'small', verdict.reason));
    } else {
      b5.appendChild(chip('ردّ آلي', 'good'));
      b5.appendChild(el('div', 'small', 'الرد مبني على بيانات الوحدة في قاعدة المعرفة، بدون أي معلومة من خارجها.'));
    }
    step(5, 'القرار', b5, verdict.blocked ? 'warn' : 'good');
  }

  function intentLabel(i) {
    return {
      general: 'استفسار عام',
      discount: 'تفاوض على السعر',
      installment: 'تقسيط',
      legal: 'مسألة قانونية',
      yield: 'ضمان عائد',
      complaint: 'شكوى',
      commission: 'سؤال عن العمولة',
      showing: 'طلب معاينة',
      offer: 'عرض سعر'
    }[i] || i;
  }

  /* ---------- flow ---------- */

  function respond(inbound) {
    var started = performance.now();
    state.turn += 1;

    var p = parse(inbound.text);
    p.hint = inbound.hint || null;
    p.mediaKind = inbound.mediaKind || null;
    p.reads = inbound.reads || null;
    var matches = matchUnits(p);
    var best = matches[0];
    var verdict = policyCheck(p, best);
    var reply = composeReply(p, best, verdict);
    var ms = Math.max(1, Math.round(performance.now() - started));

    renderTrace(p, matches, verdict, inbound.kindLabel, ms);

    if (verdict.blocked) {
      state.handover = true;
      setTimeout(function () {
        handoverCard(verdict.reason);
        lockComposer();
      }, 550);
      return;
    }

    if (best && best.score >= 35) state.lastUnit = best.unit;
    setTimeout(function () {
      addBubble({ text: reply, stamp: nowStamp() });
    }, 550);
  }

  function lockComposer() {
    $('#composer').classList.add('locked');
    $('#input').disabled = true;
    $('#send').disabled = true;
    document.querySelectorAll('.media-btn').forEach(function (b) { b.disabled = true; });
  }

  function unlockComposer() {
    $('#composer').classList.remove('locked');
    $('#input').disabled = false;
    $('#send').disabled = false;
    document.querySelectorAll('.media-btn').forEach(function (b) { b.disabled = false; });
  }

  function sendText(text) {
    if (state.handover || !text.trim()) return;
    addBubble({ me: true, text: text.trim(), stamp: nowStamp() });
    $('#input').value = '';
    respond({ text: text, kindLabel: 'نص' });
  }

  function sendSample(kind, id) {
    if (state.handover) return;
    var s = SAMPLES[kind].filter(function (x) { return x.id === id; })[0];
    if (!s) return;

    if (kind === 'voice') {
      addBubble({
        me: true,
        kind: 'voice',
        mediaHtml: '<div class="wave">' + new Array(28).fill('<i></i>').join('') + '</div><div class="dur">0:' + s.seconds + '</div>',
        note: 'رسالة صوتية · عيّنة محاكاة',
        stamp: nowStamp(),
      });
      respond({ text: s.transcript, kindLabel: 'رسالة صوتية · تفريغ مرفق بالعينة' });
      return;
    }
    if (kind === 'photo') {
      addBubble({
        me: true,
        kind: 'photo',
        mediaHtml: '<div class="art"><div class="art-wall"></div><div class="art-floor"></div><div class="art-window"></div><div class="art-sofa"></div><div class="art-plant"></div><span class="art-label">رسم توضيحي، ليس صورة الوحدة</span></div>',
        caption: s.caption,
        note: 'صورة · عيّنة محاكاة',
        stamp: nowStamp(),
      });
      respond({ text: s.caption + ' ' + s.description, kindLabel: 'صورة · وصف مرفق بالعينة', hint: s.unitHint, mediaKind: 'photo', reads: s.reads });
      return;
    }
    if (kind === 'video') {
      addBubble({
        me: true,
        kind: 'video',
        mediaHtml: '<div class="art video-art"><div class="art-wall"></div><div class="art-floor"></div><div class="art-window"></div><div class="art-sofa"></div><span class="play">▶</span><span class="vdur">0:' + s.seconds + '</span><span class="art-label">مقطع توضيحي</span></div>',
        caption: s.caption,
        note: 'مقطع فيديو · عيّنة محاكاة',
        stamp: nowStamp(),
      });
      respond({ text: s.caption + ' ' + s.description, kindLabel: 'فيديو · وصف مرفق بالعينة', hint: s.unitHint, mediaKind: 'video', reads: s.reads });
    }
  }

  function reset() {
    state.handover = false;
    state.lastUnit = null;
    state.turn = 0;
    $('#thread').innerHTML = '';
    $('#trace').innerHTML = '<div class="trace-empty">أرسل رسالة من المحادثة، وبيظهر هنا كل خطوة: الفهم، المطابقة، فحص الصلاحيات، والقرار.</div>';
    unlockComposer();
    greet();
  }

  function greet() {
    addBubble({
      text: 'حياك الله، معك مساعد وكالة نجد العقارية. أقدر أساعدك في الوحدات المتاحة والأسعار والمعاينات. وش تدور عليه؟',
      stamp: nowStamp(),
    });
    addBubble({
      text: 'تقدر ترسل نص، أو تجرب رسالة صوتية أو صورة أو مقطع فيديو من الأزرار تحت.',
      stamp: nowStamp(),
    });
  }

  /* ---------- knowledge base panel ---------- */

  function renderKB() {
    var tbody = $('#kb-units tbody');
    tbody.innerHTML = '';
    UNITS.forEach(function (u) {
      var tr = el('tr');
      [u.code, u.district, u.type, String(u.beds), u.area + ' م²', money(u.price), u.status, u.handover].forEach(function (v) {
        tr.appendChild(el('td', '', v));
      });
      tbody.appendChild(tr);
    });

    var can = $('#kb-can');
    can.innerHTML = '';
    POLICIES.can.forEach(function (c) { can.appendChild(el('li', '', c)); });
    var cannot = $('#kb-cannot');
    cannot.innerHTML = '';
    POLICIES.cannot.forEach(function (c) { cannot.appendChild(el('li', '', c)); });
    var ho = $('#kb-handover');
    ho.innerHTML = '';
    POLICIES.handover.forEach(function (c) { ho.appendChild(el('li', '', c)); });
  }

  /* ---------- wiring ---------- */

  function init() {
    renderKB();
    reset();

    $('#send').addEventListener('click', function () { sendText($('#input').value); });
    $('#input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendText($('#input').value); }
    });

    document.querySelectorAll('.media-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var kind = btn.getAttribute('data-kind');
        openPicker(kind);
      });
    });

    document.querySelectorAll('.quick').forEach(function (q) {
      q.addEventListener('click', function () { sendText(q.getAttribute('data-text')); });
    });

    $('#kbToggle').addEventListener('click', function () {
      var kb = $('#kb');
      kb.classList.toggle('open');
      $('#kbToggle').textContent = kb.classList.contains('open') ? 'إخفاء قاعدة المعرفة' : 'قاعدة المعرفة';
      if (kb.classList.contains('open')) kb.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    $('#reset').addEventListener('click', function () {
      reset();
      $('#thread').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    document.querySelectorAll('[data-close-picker]').forEach(function (b) {
      b.addEventListener('click', function () { closePicker(); });
    });
  }

  function openPicker(kind) {
    if (state.handover) return;
    var wrap = $('#picker');
    var list = $('#picker-list');
    var title = { voice: 'اختر عيّنة رسالة صوتية', photo: 'اختر عيّنة صورة', video: 'اختر عيّنة فيديو' }[kind];
    $('#picker-title').textContent = title;
    list.innerHTML = '';
    SAMPLES[kind].forEach(function (s) {
      var b = el('button', 'pick');
      var label = kind === 'voice' ? 'رسالة صوتية · 0:' + s.seconds
        : kind === 'photo' ? s.caption
          : s.caption + ' · 0:' + s.seconds;
      b.appendChild(el('span', 'pick-label', label));
      b.appendChild(el('span', 'pick-sub', s.note));
      b.addEventListener('click', function () {
        closePicker();
        sendSample(kind, s.id);
      });
      list.appendChild(b);
    });
    wrap.classList.add('open');
  }

  function closePicker() {
    $('#picker').classList.remove('open');
  }

  document.addEventListener('DOMContentLoaded', init);
})();

/* ===== CYBER AI — MASTER APPLICATION SCRIPT ===== */

(function () {
  'use strict';

  // ===== STORAGE KEYS =====
  const STORAGE_OWNER = 'cyberai_owner_v1';
  const STORAGE_THREATS = 'cyberai_threats_v1';
  const STORAGE_RULES = 'cyberai_waf_rules_v1';
  const STORAGE_THEME = 'cyberai_theme_v1';

  // ===== COUNTRY GEOLOCATION DIRECTORY =====
  const COUNTRIES = {
    in: { name: 'India', city: 'New Delhi', flag: '🇮🇳', ip: '103.211.14.88', lat: 28.6139, lng: 77.2090, coords: '28.61N, 77.21E' },
    ru: { name: 'Russia', city: 'Moscow', flag: '🇷🇺', ip: '185.220.101.4', lat: 55.7558, lng: 37.6173, coords: '55.76N, 37.62E' },
    nl: { name: 'Netherlands', city: 'Amsterdam', flag: '🇳🇱', ip: '45.142.214.19', lat: 52.3676, lng: 4.9041, coords: '52.37N, 4.90E' },
    cn: { name: 'China', city: 'Shanghai', flag: '🇨🇳', ip: '103.251.140.2', lat: 31.2304, lng: 121.4737, coords: '31.23N, 121.47E' },
    de: { name: 'Germany', city: 'Frankfurt', flag: '🇩🇪', ip: '91.240.118.50', lat: 50.1109, lng: 8.6821, coords: '50.11N, 8.68E' },
    us: { name: 'USA', city: 'Virginia', flag: '🇺🇸', ip: '198.51.100.42', lat: 38.9072, lng: -77.0369, coords: '38.91N, 77.04W' },
    br: { name: 'Brazil', city: 'São Paulo', flag: '🇧🇷', ip: '177.12.90.11', lat: -23.5505, lng: -46.6333, coords: '23.55S, 46.63W' },
    jp: { name: 'Japan', city: 'Tokyo', flag: '🇯🇵', ip: '133.242.18.5', lat: 35.6762, lng: 139.6503, coords: '35.68N, 139.65E' }
  };

  // Owner device location (protected host)
  const OWNER_HOST = { name: 'Owner-System', ip: '192.168.1.15', lat: 12.9716, lng: 77.5946, city: 'Bengaluru' };

  // Attack vector definitions
  const VECTORS = {
    ddos: {
      label: 'Mirai Botnet DDoS (1.4 Tbps)',
      short: 'DDoS',
      badge: 'bg-info text-dark',
      severity: 'HIGH',
      pattern: '>100 req/sec/IP',
      wafAction: 'Scrubbed at Anycast BGP Edge (eBPF Drop)',
      speed: '1.2ms',
      mitre: 'T1498 · Network Denial of Service'
    },
    sqli: {
      label: 'SQL Injection (OWASP A03)',
      short: 'SQLi',
      badge: 'bg-danger',
      severity: 'CRITICAL',
      pattern: '.*(UNION|SELECT|OR\\s+1=1).*',
      wafAction: 'AI Regex WAF Virtual Patch Blocked',
      speed: '0.4ms',
      mitre: 'T1190 · Exploit Public-Facing App'
    },
    ransomware: {
      label: 'LockBit 3.0 Ransomware',
      short: 'Ransomware',
      badge: 'bg-purple text-white',
      severity: 'CRITICAL',
      pattern: 'Write Entropy >50MB/s',
      wafAction: 'PID Frozen & VSS Snapshot Restored',
      speed: '0.12ms',
      mitre: 'T1486 · Data Encrypted for Impact'
    },
    xss: {
      label: 'XSS Token Theft (OWASP A07)',
      short: 'XSS',
      badge: 'bg-warning text-dark',
      severity: 'HIGH',
      pattern: '<script.*?>|onerror=',
      wafAction: 'Kernel Ingress Sanitized & Token Revoked',
      speed: '0.3ms',
      mitre: 'T1059 · Command & Scripting'
    },
    zeroday: {
      label: 'Zero-Day Unpatched Exploit',
      short: 'Zero-Day',
      badge: 'bg-danger',
      severity: 'CRITICAL',
      pattern: 'AST Anomaly Score >0.92',
      wafAction: 'eBPF Sandbox Virtual Patch Deployed',
      speed: '0.9ms',
      mitre: 'T1190 · Zero-Day Payload'
    }
  };

  const DEFAULT_RULES = [
    { id: 'WAF-001', type: 'SQLi', badge: 'bg-danger', pattern: '.*OR.*1=1.*', action: 'BLOCKED', actionClass: 'son', speed: '0.4ms', time: 'AI Auto · Baseline' },
    { id: 'WAF-002', type: 'XSS', badge: 'bg-warning text-dark', pattern: '<script>.*</script>', action: 'BLOCKED', actionClass: 'son', speed: '0.3ms', time: 'AI Auto · Baseline' },
    { id: 'WAF-003', type: 'DDoS', badge: 'bg-info text-dark', pattern: '>100 req/sec/IP', action: 'RATE LIMITED', actionClass: 'sbz', speed: '1.2ms', time: 'AI Auto · Baseline' },
    { id: 'WAF-004', type: 'Ransomware', badge: 'bg-purple text-white', pattern: 'Write Entropy >50MB/s', action: 'PID FROZEN', actionClass: 'son', speed: '0.8ms', time: 'AI Auto · Baseline' },
    { id: 'WAF-005', type: 'Recon', badge: 'bg-secondary', pattern: 'SYN >1000 ports/sec', action: 'HONEYPOT', actionClass: 'son', speed: '0.6ms', time: 'AI Auto · Baseline' },
    { id: 'WAF-006', type: 'Zero-Day', badge: 'bg-danger', pattern: 'AST Anomaly Score >0.9', action: 'VIRTUAL PATCH', actionClass: 'son', speed: '0.9ms', time: 'AI Auto · Baseline' }
  ];

  // Simplified real-world continent polygons (lat/lng pairs) for vector world map
  const CONTINENTS = [
    [[70,-165],[71,-140],[69,-125],[62,-95],[60,-78],[52,-56],[45,-67],[41,-70],[35,-75],[25,-80],[29,-85],[28,-96],[21,-97],[16,-92],[9,-84],[8,-77],[15,-85],[21,-87],[21,-90],[19,-96],[26,-106],[32,-117],[40,-124],[49,-125],[58,-136],[60,-150],[65,-166]],
    [[82,-35],[81,-20],[72,-22],[60,-44],[67,-54],[76,-70],[81,-55]],
    [[11,-74],[10,-62],[5,-52],[-5,-35],[-13,-38],[-23,-42],[-34,-53],[-42,-64],[-54,-68],[-52,-74],[-40,-73],[-18,-71],[-5,-81],[4,-77]],
    [[36,-9],[43,-9],[44,-2],[48,-5],[51,2],[54,8],[58,5],[62,5],[70,20],[70,32],[66,40],[55,40],[47,38],[44,28],[40,26],[38,22],[40,18],[44,12],[43,5],[38,0]],
    [[35,-6],[37,10],[32,15],[31,32],[22,37],[12,44],[11,51],[2,45],[-10,40],[-24,35],[-34,20],[-28,15],[-15,12],[-5,12],[4,9],[5,-5],[12,-17],[22,-17]],
    [[68,35],[73,70],[74,105],[70,140],[66,170],[60,164],[52,141],[42,131],[39,122],[31,122],[22,114],[20,106],[10,105],[2,103],[8,98],[16,96],[22,90],[15,80],[8,77],[20,72],[25,62],[26,56],[29,48],[13,43],[22,38],[31,33],[37,27],[42,29],[45,38],[55,42]],
    [[44,145],[41,141],[35,140],[33,130],[37,137],[41,140]],
    [[58,-5],[57,-2],[51,1],[50,-5],[54,-5]],
    [[-12,130],[-12,136],[-15,141],[-11,142],[-20,149],[-28,153],[-38,148],[-38,140],[-34,135],[-32,128],[-34,115],[-22,114],[-16,123]],
    [[5,95],[0,104],[-7,114],[-8,106],[1,100]],
    [[-1,117],[4,118],[2,109],[-3,111]]
  ];

  // ===== APPLICATION STATE =====
  let threats = loadThreats();
  let wafRules = loadRules();
  let selectedOverrideType = 'block';
  let activeOverrideId = null;
  let activeCountryModalIp = null;
  let defconLevel = 5;
  let isAttackRunning = false;

  const mapState = {
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    filter: 'all',
    isDragging: false,
    lastX: 0,
    lastY: 0,
    pulsePhase: 0,
    hitNodes: []
  };

  let ovChartInst = null;
  let pieChartInst = null;
  let anChartInst = null;

  // ===== INITIALIZATION =====
  document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initAuthGate();
    setupNavbarScroll();
    renderWafRules();
    startMapLoop();
    setupCanvasInteractions();

    const thbtn = document.getElementById('thbtn');
    if (thbtn) thbtn.addEventListener('click', toggleTheme);

    document.addEventListener('click', (e) => {
      const drop = document.getElementById('profileDrop');
      const pill = document.getElementById('userPill');
      if (drop && pill && !pill.contains(e.target) && !drop.contains(e.target)) {
        drop.style.display = 'none';
      }
    });

    const offEl = document.getElementById('authOffcanvas');
    if (offEl) {
      offEl.addEventListener('show.bs.offcanvas', () => {
        initAuthGate();
      });
    }
  });

  // ===== STORAGE HELPERS =====
  function getOwner() {
    try {
      const raw = localStorage.getItem(STORAGE_OWNER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveOwner(ownerObj) {
    localStorage.setItem(STORAGE_OWNER, JSON.stringify(ownerObj));
  }

  function loadThreats() {
    try {
      const raw = localStorage.getItem(STORAGE_THREATS);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function saveThreats() {
    localStorage.setItem(STORAGE_THREATS, JSON.stringify(threats));
  }

  function loadRules() {
    try {
      const raw = localStorage.getItem(STORAGE_RULES);
      return raw ? JSON.parse(raw) : DEFAULT_RULES.slice();
    } catch {
      return DEFAULT_RULES.slice();
    }
  }

  function saveRules() {
    localStorage.setItem(STORAGE_RULES, JSON.stringify(wafRules));
  }

  function maskEmail(email) {
    if (!email || !email.includes('@')) return '***';
    const [local, domain] = email.split('@');
    const domainParts = domain.split('.');
    const dMain = domainParts[0] || '';
    const dExt = domainParts.slice(1).join('.') || 'com';
    const maskedLocal = local.length <= 2 ? local[0] + '***' : local.slice(0, 2) + '***';
    const maskedDomain = dMain.length <= 1 ? dMain + '***' : dMain[0] + '***';
    return `${maskedLocal}@${maskedDomain}.${dExt}`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // ===== THEME =====
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME) || 'dark';
    document.getElementById('htmlRoot').setAttribute('data-theme', saved);
    updateThemeIcons(saved);
  }

  window.toggleTheme = function () {
    const root = document.getElementById('htmlRoot');
    const current = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    root.setAttribute('data-theme', next);
    localStorage.setItem(STORAGE_THEME, next);
    updateThemeIcons(next);
    if (ovChartInst || pieChartInst || anChartInst) {
      initCharts();
    }
  };

  function updateThemeIcons(theme) {
    const cls = theme === 'light' ? 'fa-solid fa-sun' : 'fa-solid fa-moon';
    const i1 = document.getElementById('thIcon');
    const i2 = document.getElementById('dbThIcon');
    if (i1) i1.className = cls;
    if (i2) i2.className = cls;
  }

  // ===== NAVBAR SCROLL =====
  function setupNavbarScroll() {
    window.addEventListener('scroll', () => {
      const nbar = document.getElementById('nbar');
      if (!nbar) return;
      nbar.style.boxShadow = window.scrollY > 40 ? '0 10px 30px rgba(0,0,0,0.45)' : 'none';
    });
  }

  window.scrollToDemo = function () {
    const el = document.getElementById('demo');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // ===== OWNER AUTHENTICATION =====
  function initAuthGate() {
    const owner = getOwner();
    const titleEl = document.getElementById('authTitle');
    const bannerText = document.getElementById('authBannerText');
    const nameWrap = document.getElementById('nameWrap');
    const forgotWrap = document.getElementById('forgotWrap');
    const loginBtn = document.getElementById('loginBtn');
    const loginErr = document.getElementById('loginErr');
    const fLogin = document.getElementById('fLogin');
    const fForgot = document.getElementById('fForgot');

    if (loginErr) loginErr.style.display = 'none';
    if (fLogin) fLogin.style.display = 'block';
    if (fForgot) fForgot.style.display = 'none';

    if (!owner) {
      if (titleEl) titleEl.textContent = 'Set System Owner Credentials';
      if (bannerText) bannerText.textContent = 'First-time setup: Register Owner Name, Email & Password for this device.';
      if (nameWrap) nameWrap.style.display = 'block';
      if (forgotWrap) forgotWrap.style.setProperty('display', 'none', 'important');
      if (loginBtn) loginBtn.innerHTML = '<i class="fa-solid fa-user-shield me-2"></i>Set Owner Credentials';
    } else {
      if (titleEl) titleEl.textContent = 'System Owner Auth Gate';
      if (bannerText) bannerText.textContent = `Registered Owner (${maskEmail(owner.email)}) — Enter credentials to access SOC.`;
      if (nameWrap) nameWrap.style.display = 'none';
      if (forgotWrap) forgotWrap.style.setProperty('display', 'flex', 'important');
      if (loginBtn) loginBtn.innerHTML = '<i class="fa-solid fa-right-to-bracket me-2"></i>Log In as System Owner';
    }
  }

  window.doLogin = function () {
    const owner = getOwner();
    const errBox = document.getElementById('loginErr');
    const errMsg = document.getElementById('loginErrMsg');
    const okBox = document.getElementById('authSuccess');
    const okMsg = document.getElementById('authSuccessMsg');
    const emailEl = document.getElementById('loginEmail');
    const passEl = document.getElementById('loginPass');
    const nameEl = document.getElementById('loginName');

    errBox.style.display = 'none';
    if (okBox) okBox.style.display = 'none';

    const email = (emailEl.value || '').trim();
    const pass = (passEl.value || '').trim();

    if (!owner) {
      const name = (nameEl.value || '').trim();
      if (!name || !email || !pass) {
        errMsg.textContent = 'Please enter Owner Name, Email, and Password.';
        errBox.style.display = 'block';
        return;
      }
      if (!email.includes('@')) {
        errMsg.textContent = 'Please enter a valid email address.';
        errBox.style.display = 'block';
        return;
      }
      if (pass.length < 4) {
        errMsg.textContent = 'Password must be at least 4 characters.';
        errBox.style.display = 'block';
        return;
      }

      saveOwner({ name, email, pass });
      nameEl.value = '';
      emailEl.value = '';
      passEl.value = '';

      initAuthGate();
      if (okBox && okMsg) {
        okMsg.textContent = 'Owner credentials saved! Please log in with your email & password.';
        okBox.style.display = 'block';
      }
      showToast('Owner credentials registered. Please log in.', 'success');
      return;
    }

    if (!email || !pass) {
      errMsg.textContent = 'Enter both Owner Email and Password.';
      errBox.style.display = 'block';
      return;
    }

    if (email.toLowerCase() !== owner.email.toLowerCase() || pass !== owner.pass) {
      errMsg.textContent = 'Access Denied: Credentials do not match the registered System Owner.';
      errBox.style.display = 'block';
      return;
    }

    passEl.value = '';
    const offEl = document.getElementById('authOffcanvas');
    const bsOff = bootstrap.Offcanvas.getInstance(offEl);
    if (bsOff) bsOff.hide();

    enterDashboard(owner);
  };

  window.showForgot = function (show) {
    const fLogin = document.getElementById('fLogin');
    const fForgot = document.getElementById('fForgot');
    const okBox = document.getElementById('authSuccess');
    const forgotErr = document.getElementById('forgotErr');
    const loginErr = document.getElementById('loginErr');

    if (okBox) okBox.style.display = 'none';
    if (forgotErr) forgotErr.style.display = 'none';
    if (loginErr) loginErr.style.display = 'none';

    if (show) {
      fLogin.style.display = 'none';
      fForgot.style.display = 'block';
    } else {
      fForgot.style.display = 'none';
      fLogin.style.display = 'block';
    }
  };

  window.doReset = function () {
    const owner = getOwner();
    const errBox = document.getElementById('forgotErr');
    const errMsg = document.getElementById('forgotErrMsg');
    const okBox = document.getElementById('authSuccess');
    const okMsg = document.getElementById('authSuccessMsg');

    errBox.style.display = 'none';
    if (!owner) {
      errMsg.textContent = 'No registered owner found on this device.';
      errBox.style.display = 'block';
      return;
    }

    const rName = (document.getElementById('forgotName').value || '').trim();
    const rEmail = (document.getElementById('forgotEmail').value || '').trim();
    const newP = (document.getElementById('forgotNewPass').value || '').trim();
    const confP = (document.getElementById('forgotConfirmPass').value || '').trim();

    if (!rName || !rEmail || !newP || !confP) {
      errMsg.textContent = 'All verification and password fields are required.';
      errBox.style.display = 'block';
      return;
    }
    if (rName.toLowerCase() !== owner.name.toLowerCase() || rEmail.toLowerCase() !== owner.email.toLowerCase()) {
      errMsg.textContent = 'Owner Name or Email does not match our records.';
      errBox.style.display = 'block';
      return;
    }
    if (newP.length < 4) {
      errMsg.textContent = 'New password must be at least 4 characters.';
      errBox.style.display = 'block';
      return;
    }
    if (newP !== confP) {
      errMsg.textContent = 'New password and confirmation do not match.';
      errBox.style.display = 'block';
      return;
    }

    owner.pass = newP;
    saveOwner(owner);

    document.getElementById('forgotName').value = '';
    document.getElementById('forgotEmail').value = '';
    document.getElementById('forgotNewPass').value = '';
    document.getElementById('forgotConfirmPass').value = '';

    window.showForgot(false);
    if (okBox && okMsg) {
      okMsg.textContent = 'Password updated successfully! Log in with your new password.';
      okBox.style.display = 'block';
    }
    showToast('Owner password reset successfully.', 'success');
  };

  function enterDashboard(owner) {
    document.getElementById('landing').style.display = 'none';
    document.getElementById('dashboard').style.display = 'block';

    const initials = owner.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(w => w[0].toUpperCase())
      .join('') || 'SO';

    document.getElementById('userAvatar').textContent = initials;
    document.getElementById('pdAvatar').textContent = initials;
    document.getElementById('userName').textContent = owner.name;
    document.getElementById('pdName').textContent = owner.name;
    document.getElementById('pdEmail').textContent = maskEmail(owner.email);
    document.getElementById('greetName').textContent = owner.name.split(' ')[0];

    renderAllDashboardData();
    initCharts();
    resizeCanvases();
    showToast(`Welcome back, ${owner.name}. Owner Zero-Trust SOC Active.`, 'info');
  }

  window.doLogout = function () {
    document.getElementById('dashboard').style.display = 'none';
    document.getElementById('landing').style.display = 'block';
    document.getElementById('profileDrop').style.display = 'none';
    initAuthGate();
    resizeCanvases();
    showToast('Logged out of Owner SOC Portal.', 'info');
  };

  window.toggleProfileDrop = function (e) {
    if (e) e.stopPropagation();
    const drop = document.getElementById('profileDrop');
    drop.style.display = drop.style.display === 'none' ? 'block' : 'none';
  };

  // ===== DASHBOARD NAVIGATION =====
  window.dbNav = function (secId, btn) {
    document.querySelectorAll('.db-sec').forEach(s => s.classList.remove('active'));
    document.querySelectorAll('.db-navbtn').forEach(b => b.classList.remove('active'));

    const target = document.getElementById('sec-' + secId);
    if (target) target.classList.add('active');
    if (btn) btn.classList.add('active');

    document.getElementById('dbSidebar').classList.remove('mob-open');

    if (secId === 'overview') {
      resizeCanvases();
      if (ovChartInst) ovChartInst.resize();
      if (pieChartInst) pieChartInst.resize();
    } else if (secId === 'analytics') {
      if (anChartInst) anChartInst.resize();
    }
  };

  // ===== DEFCON STATUS =====
  window.cycleDefcon = function () {
    const order = [5, 3, 1];
    const idx = order.indexOf(defconLevel);
    defconLevel = order[(idx + 1) % order.length];
    updateDefconUI();
  };

  function updateDefconUI() {
    const pill = document.getElementById('defconPill');
    const lbl = document.getElementById('defconLabel');
    const dot = pill ? pill.querySelector('.defcon-dot') : null;
    if (!pill || !lbl || !dot) return;

    if (defconLevel === 5) {
      lbl.textContent = 'DEFCON 5 · NORMAL';
      dot.style.background = 'var(--cy-emerald)';
      pill.style.borderColor = 'var(--bd)';
      pill.style.color = 'var(--tx1)';
    } else if (defconLevel === 3) {
      lbl.textContent = 'DEFCON 3 · ELEVATED';
      dot.style.background = 'var(--cy-yellow)';
      pill.style.borderColor = 'rgba(255,183,3,0.45)';
      pill.style.color = 'var(--cy-yellow)';
    } else {
      lbl.textContent = 'DEFCON 1 · LOCKDOWN';
      dot.style.background = 'var(--cy-red)';
      pill.style.borderColor = 'rgba(244,63,94,0.55)';
      pill.style.color = 'var(--cy-red)';
    }
  }

  // ===== THREAT LAUNCHER (USER-TRIGGERED REAL THREATS ONLY) =====
  window.autoFetchIp = function (countryCode) {
    const c = COUNTRIES[countryCode];
    if (c) {
      document.getElementById('simIp').value = c.ip;
    }
  };

  window.launchAttack = function () {
    if (isAttackRunning) return;
    isAttackRunning = true;

    const btn = document.getElementById('launchBtn');
    const consoleEl = document.getElementById('simConsole');
    const cKey = document.getElementById('simCountry').value;
    const vKey = document.getElementById('simVector').value;
    const c = COUNTRIES[cKey] || COUNTRIES.ru;
    const v = VECTORS[vKey] || VECTORS.ddos;
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour12: false });

    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin me-2"></i>Intercepting...';

    consoleEl.innerHTML = '';
    const appendLine = (html) => {
      const div = document.createElement('div');
      div.innerHTML = html;
      consoleEl.appendChild(div);
      consoleEl.scrollTop = consoleEl.scrollHeight;
    };

    appendLine(`<span class="text-warning">[${timeStr}]</span> Inbound ${escapeHtml(v.label)} initiated from ${c.flag} ${c.name} (${c.ip}) → ${OWNER_HOST.ip}`);

    setTimeout(() => {
      appendLine(`<span class="text-cyan">[eBPF XDP]</span> Kernel ingress hook captured payload · AST Anomaly Check · MITRE ${v.mitre}`);
    }, 350);

    setTimeout(() => {
      const ruleId = 'WAF-' + String(wafRules.length + 1).padStart(3, '0');
      appendLine(`<span class="text-emerald">[WAF BLOCKED · ${v.speed}]</span> Auto-deployed ${ruleId} (${v.pattern}) · ${v.wafAction}`);

      const newThreat = {
        id: 'INC-' + Date.now(),
        timestamp: timeStr,
        dateIso: now.toISOString(),
        countryCode: cKey,
        country: c.name,
        city: c.city,
        flag: c.flag,
        ip: c.ip,
        lat: c.lat,
        lng: c.lng,
        coords: c.coords,
        target: `${OWNER_HOST.name} (${OWNER_HOST.ip})`,
        vectorKey: vKey,
        vector: v.label,
        shortVector: v.short,
        severity: v.severity,
        wafAction: v.wafAction,
        speed: v.speed,
        status: 'BLOCKED BY WAF',
        ruleId
      };

      threats.unshift(newThreat);
      saveThreats();

      wafRules.unshift({
        id: ruleId,
        type: v.short,
        badge: v.badge,
        pattern: v.pattern,
        action: 'BLOCKED',
        actionClass: 'son',
        speed: v.speed,
        time: `AI Auto · ${timeStr}`
      });
      saveRules();

      if (v.severity === 'CRITICAL' && defconLevel > 3) {
        defconLevel = 3;
        updateDefconUI();
      }

      renderAllDashboardData();
      appendLogLine(`[${timeStr}] <span class="text-crimson">[BLOCKED]</span> ${v.short} from ${c.flag} ${c.name} (${c.ip}) → ${ruleId} in ${v.speed}`);

      if (ovChartInst || pieChartInst) {
        initCharts();
      }

      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-play me-2"></i>Launch & Watch WAF Block It';
      isAttackRunning = false;
      showToast(`WAF blocked ${v.short} from ${c.name} (${c.ip}) in ${v.speed}!`, 'success');
    }, 850);
  };

  // ===== RENDER DASHBOARD DATA =====
  function renderAllDashboardData() {
    renderThreatsTable();
    renderTrafficTable();
    renderWafRules();
    renderTerminalInitial();

    const activeCount = threats.filter(t => t.status !== 'WHITELISTED').length;
    const tb = document.getElementById('threatBadge');
    const ib = document.getElementById('incBadge');
    const sc = document.getElementById('soarCount');
    if (tb) tb.textContent = String(activeCount);
    if (ib) ib.textContent = `${activeCount} Active`;
    if (sc) sc.textContent = (18420 + threats.length).toLocaleString();
  }

  function renderWafRules() {
    const bodies = [document.getElementById('wafRulesBody'), document.getElementById('wafRulesBodyDb')];
    const countText = `${wafRules.length} Active`;
    const c1 = document.getElementById('wafRuleCount');
    const c2 = document.getElementById('wafRuleCountDb');
    const rv = document.getElementById('activeRuleVal');
    if (c1) c1.textContent = countText;
    if (c2) c2.textContent = countText;
    if (rv) rv.textContent = `🛡️ ${wafRules.length} Rules`;

    bodies.forEach((tbody, idx) => {
      if (!tbody) return;
      tbody.innerHTML = wafRules.slice(0, idx === 0 ? 6 : 20).map(r => `
        <tr>
          <td class="text-cyan font-mono">${escapeHtml(r.id)}</td>
          <td><span class="badge ${escapeHtml(r.badge)}">${escapeHtml(r.type)}</span></td>
          <td class="font-mono text-xs">${escapeHtml(r.pattern)}</td>
          <td><span class="bst ${escapeHtml(r.actionClass)}">${escapeHtml(r.action)}</span></td>
          <td class="text-emerald">${escapeHtml(r.speed)}</td>
          ${idx === 1 ? `<td style="font-size:.75rem;color:var(--tx3)">${escapeHtml(r.time)}</td>` : ''}
        </tr>
      `).join('');
    });
  }

  function renderTrafficTable() {
    const tbody = document.getElementById('trafficBody');
    if (!tbody) return;

    if (threats.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center py-4" style="color:var(--tx3)">
            <i class="fa-solid fa-shield-check text-emerald me-2"></i>No hostile packets recorded yet. Use <strong>Threat Device</strong> to test real-time WAF packet telemetry.
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = threats.map(t => {
      const sevCls = t.severity === 'CRITICAL' ? 'bg-danger' : 'bg-warning text-dark';
      return `
        <tr>
          <td class="font-mono text-xs">${escapeHtml(t.timestamp)}</td>
          <td><span class="me-1">${t.flag}</span><span class="font-mono text-cyan">${escapeHtml(t.ip)}</span> <span style="color:var(--tx3);font-size:.75rem">(${escapeHtml(t.city)}, ${escapeHtml(t.country)})</span></td>
          <td class="font-mono text-xs">${escapeHtml(t.target)}</td>
          <td>${escapeHtml(t.vector)}</td>
          <td><span class="badge ${sevCls}">${escapeHtml(t.severity)}</span></td>
          <td class="text-emerald" style="font-size:.78rem">${escapeHtml(t.wafAction)}</td>
        </tr>`;
    }).join('');
  }

  function renderThreatsTable() {
    const tbody = document.getElementById('incidentBody');
    if (!tbody) return;

    if (threats.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="text-center py-4" style="color:var(--tx3)">
            <i class="fa-solid fa-circle-check text-emerald me-2"></i>All clear on <code>Owner-System (192.168.1.15)</code>. Zero random threats — click <strong>Threat Device</strong> to test an attack.
          </td>
        </tr>`;
      return;
    }

    tbody.innerHTML = threats.map(t => {
      const sevCls = t.severity === 'CRITICAL' ? 'bg-danger' : 'bg-warning text-dark';
      const statusCls = t.status === 'WHITELISTED' ? 'sbz' : 'son';
      return `
        <tr>
          <td class="font-mono text-xs">${escapeHtml(t.target)}</td>
          <td>
            <div class="fw-600">${escapeHtml(t.vector)}</div>
            <div style="font-size:.74rem;color:var(--tx3)">${t.flag} ${escapeHtml(t.city)}, ${escapeHtml(t.country)} · <span class="font-mono text-cyan">${escapeHtml(t.ip)}</span> · ${escapeHtml(t.timestamp)}</div>
          </td>
          <td><span class="badge ${sevCls}">${escapeHtml(t.severity)}</span></td>
          <td class="text-emerald" style="font-size:.78rem">${escapeHtml(t.wafAction)}</td>
          <td><span class="bst ${statusCls}">${escapeHtml(t.status)}</span></td>
          <td>
            <button type="button" class="btn-outline-sm" onclick="openOverride('${escapeHtml(t.id)}')">
              <i class="fa-solid fa-sliders me-1 text-cyan"></i>Override
            </button>
          </td>
        </tr>`;
    }).join('');
  }

  function renderTerminalInitial() {
    const term = document.getElementById('termLog');
    if (!term) return;
    if (term.children.length === 0) {
      appendLogLine(`<span class="text-cyan">[INIT]</span> Owner Zero-Trust eBPF WAF active on ${OWNER_HOST.name} (${OWNER_HOST.ip}).`);
      appendLogLine(`<span class="text-emerald">[READY]</span> Zero synthetic noise enabled — awaiting real or owner-tested threat events.`);
      threats.slice().reverse().forEach(t => {
        appendLogLine(`[${t.timestamp}] <span class="text-crimson">[${escapeHtml(t.status)}]</span> ${escapeHtml(t.shortVector)} from ${t.flag} ${escapeHtml(t.country)} (${escapeHtml(t.ip)})`);
      });
    }
  }

  function appendLogLine(html) {
    const term = document.getElementById('termLog');
    if (!term) return;
    const div = document.createElement('div');
    div.innerHTML = html;
    term.appendChild(div);
    term.scrollTop = term.scrollHeight;
  }

  // ===== SOC OVERRIDE MODAL =====
  window.openOverride = function (threatId) {
    const threat = threats.find(t => t.id === threatId);
    if (!threat) return;

    activeOverrideId = threatId;
    selectedOverrideType = 'block';

    const sub = document.getElementById('overrideSub');
    if (sub) {
      sub.textContent = `${threat.flag} ${threat.country} (${threat.ip}) — ${threat.shortVector}`;
    }

    const radios = document.querySelectorAll('#overrideModal input[name="ovr"]');
    radios.forEach(r => { r.checked = (r.value === 'block'); });

    const modalEl = document.getElementById('overrideModal');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    modal.show();
  };

  window.selectOverride = function (type, labelEl) {
    selectedOverrideType = type;
    if (labelEl) {
      const inp = labelEl.querySelector('input[type="radio"]');
      if (inp) inp.checked = true;
    }
  };

  window.applyOverride = function () {
    const threat = threats.find(t => t.id === activeOverrideId);
    if (threat) {
      const actions = {
        block: { status: 'PERM BLOCKED', wafAction: 'eBPF XDP Permanent Kernel Drop' },
        purge: { status: 'TOKEN PURGED', wafAction: 'OAuth Revoked & Re-MFA Enforced' },
        honeypot: { status: 'HONEYPOT TRAP', wafAction: 'Traffic Rerouted to Synthetic Decoy' },
        whitelist: { status: 'WHITELISTED', wafAction: 'Marked False Positive · Traffic Allowed' }
      };
      const picked = actions[selectedOverrideType] || actions.block;
      threat.status = picked.status;
      threat.wafAction = picked.wafAction;
      saveThreats();
      renderAllDashboardData();
      appendLogLine(`<span class="text-warning">[SOC OVERRIDE]</span> ${threat.ip} (${threat.country}) → ${picked.status} (${picked.wafAction})`);
      showToast(`Override applied for ${threat.ip}: ${picked.status}`, 'success');
    }

    const modalEl = document.getElementById('overrideModal');
    const modal = bootstrap.Modal.getInstance(modalEl);
    if (modal) modal.hide();

    setTimeout(() => {
      document.querySelectorAll('.modal-backdrop').forEach(b => b.remove());
      document.body.classList.remove('modal-open');
      document.body.style.removeProperty('overflow');
      document.body.style.removeProperty('padding-right');
    }, 250);
  };

  // ===== COUNTRY DETAIL MODAL =====
  function openCountryModal(threat) {
    activeCountryModalIp = threat.ip;
    document.getElementById('ctyFlag').textContent = threat.flag;
    document.getElementById('ctyTitle').textContent = `${threat.country} (${threat.city})`;
    document.getElementById('ctySubtitle').textContent = `Logged at ${threat.timestamp} · ${threat.ruleId || 'WAF-AUTO'}`;
    document.getElementById('ctyIp').textContent = threat.ip;
    document.getElementById('ctyCoords').textContent = threat.coords;
    document.getElementById('ctyVector').textContent = threat.vector;
    document.getElementById('ctyDesc').textContent = `Targeting ${threat.target} · Severity: ${threat.severity}`;
    document.getElementById('ctyWafStatus').textContent = `${threat.wafAction} · ${threat.speed}`;

    const modal = bootstrap.Modal.getOrCreateInstance(document.getElementById('ctyModal'));
    modal.show();
  }

  window.quarantineSubnet = function () {
    if (activeCountryModalIp) {
      const subnet = activeCountryModalIp.split('.').slice(0, 3).join('.') + '.0/24';
      appendLogLine(`<span class="text-crimson">[QUARANTINE]</span> Subnet ${subnet} dropped at eBPF XDP ingress.`);
      showToast(`Subnet ${subnet} quarantined at kernel level.`, 'warning');
    }
    const modal = bootstrap.Modal.getInstance(document.getElementById('ctyModal'));
    if (modal) modal.hide();
  };

  // ===== SOAR PLAYBOOK TEST =====
  window.testPlaybook = function (name) {
    const now = new Date().toLocaleTimeString([], { hour12: false });
    appendLogLine(`[${now}] <span class="text-cyan">[SOAR PLAYBOOK]</span> Executed "${name}" dry-run verification in 0.7ms.`);
    showToast(`SOAR Playbook "${name}" verified in 0.7ms.`, 'success');
  };

  // ===== EXPORT AUDIT LOG =====
  window.exportReport = function () {
    const owner = getOwner();
    const lines = [
      '============================================================',
      'CYBER AI — ADAPTIVE WAF & VULNERABILITY TRIAGE AUDIT REPORT',
      '============================================================',
      `Generated At : ${new Date().toLocaleString()}`,
      `System Owner : ${owner ? owner.name : 'Unregistered'}`,
      `Protected IP : ${OWNER_HOST.name} (${OWNER_HOST.ip})`,
      `DEFCON Level : DEFCON ${defconLevel}`,
      `Active Rules : ${wafRules.length}`,
      `Incidents    : ${threats.length}`,
      '',
      '--- ACTIVE AI WAF RULES ---',
      ...wafRules.map(r => `${r.id} | ${r.type} | Pattern: ${r.pattern} | Action: ${r.action} | Speed: ${r.speed}`),
      '',
      '--- RECORDED THREATS ---',
      ...(threats.length
        ? threats.map(t => `[${t.timestamp}] ${t.country} (${t.ip}) | ${t.vector} | Severity: ${t.severity} | Status: ${t.status} | WAF: ${t.wafAction}`)
        : ['No active threats recorded.'])
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyberai-waf-audit-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Forensic WAF audit log downloaded.', 'success');
  };

  // ===== AI SECURITY COPILOT =====
  window.quickMsg = function (text) {
    const inp = document.getElementById('chatInp');
    if (!inp) return;
    inp.value = text;
    window.sendChat();
  };

  window.clearChat = function () {
    const body = document.getElementById('chatBody');
    if (!body) return;
    body.innerHTML = `
      <div class="d-flex flex-column gap-1">
        <div class="msg ai-msg">🛡️ Hello System Owner! I am Cyber AI Sentinel. Ask me anything — country threat analysis, WAF rules, zero-day exploits, security code, OWASP vulnerabilities, or anything cybersecurity related. How can I assist?</div>
        <div class="msg-time" style="align-self:flex-start">Cyber AI Copilot · Reset</div>
      </div>`;
  };

  window.sendChat = function () {
    const inp = document.getElementById('chatInp');
    const body = document.getElementById('chatBody');
    if (!inp || !body) return;

    const msg = (inp.value || '').trim();
    if (!msg) return;
    inp.value = '';

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const userWrap = document.createElement('div');
    userWrap.className = 'd-flex flex-column gap-1';
    userWrap.innerHTML = `<div class="msg user-msg">${escapeHtml(msg)}</div><div class="msg-time" style="align-self:flex-end">Owner · ${timeStr}</div>`;
    body.appendChild(userWrap);

    const typing = document.createElement('div');
    typing.className = 'typing-msg';
    typing.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin me-2"></i>Analyzing telemetry...';
    body.appendChild(typing);
    body.scrollTop = body.scrollHeight;

    setTimeout(() => {
      typing.remove();
      const reply = generateCopilotReply(msg);
      const aiWrap = document.createElement('div');
      aiWrap.className = 'd-flex flex-column gap-1';
      aiWrap.innerHTML = `<div class="msg ai-msg">${escapeHtml(reply)}</div><div class="msg-time" style="align-self:flex-start">Cyber AI Sentinel · ${timeStr}</div>`;
      body.appendChild(aiWrap);
      body.scrollTop = body.scrollHeight;
    }, 350);
  };

  function generateCopilotReply(rawQuery) {
    const q = rawQuery.toLowerCase().trim();
    const owner = getOwner();
    const ownerName = owner ? owner.name : 'System Owner';

    if (/^(hi|hello|hey|hii|yo|hola|good\s*(morning|afternoon|evening))\b/.test(q)) {
      const activeCount = threats.filter(t => t.status !== 'WHITELISTED').length;
      return `Hello ${ownerName}! 👋 Cyber AI Sentinel is online and protecting ${OWNER_HOST.name} (${OWNER_HOST.ip}).\n\n• Active WAF Rules: ${wafRules.length}\n• Recorded Threats: ${activeCount}\n• Current Posture: DEFCON ${defconLevel}\n\nAsk me things like "Show threats from India", "What is my risk score?", or "Explain SQL injection".`;
    }

    const countryAliases = {
      in: ['india', 'indian', 'new delhi', 'delhi'],
      ru: ['russia', 'russian', 'moscow'],
      nl: ['netherlands', 'dutch', 'amsterdam', 'nl'],
      cn: ['china', 'chinese', 'shanghai'],
      de: ['germany', 'german', 'frankfurt'],
      us: ['usa', 'united states', 'america', 'virginia'],
      br: ['brazil', 'brazilian', 'sao paulo', 'são paulo'],
      jp: ['japan', 'japanese', 'tokyo']
    };

    for (const [code, words] of Object.entries(countryAliases)) {
      if (words.some(w => q.includes(w))) {
        const cInfo = COUNTRIES[code];
        const matches = threats.filter(t => t.countryCode === code || t.country.toLowerCase() === cInfo.name.toLowerCase());
        if (q.includes('block') && (q.includes('all') || q.includes('traffic'))) {
          const ruleId = 'WAF-' + String(wafRules.length + 1).padStart(3, '0');
          wafRules.unshift({
            id: ruleId,
            type: `GeoBlock ${cInfo.name}`,
            badge: 'bg-danger',
            pattern: `SRC_COUNTRY == ${code.toUpperCase()} (${cInfo.ip})`,
            action: 'GEO BLOCKED',
            actionClass: 'son',
            speed: '0.2ms',
            time: `AI Copilot · ${new Date().toLocaleTimeString([], { hour12: false })}`
          });
          saveRules();
          renderWafRules();
          return `🛡️ Geo-block rule ${ruleId} deployed for ${cInfo.flag} ${cInfo.name}!\nAll inbound traffic from ${cInfo.name} (${cInfo.ip}) is now dropped at eBPF XDP ingress in 0.2ms.`;
        }

        if (matches.length === 0) {
          return `${cInfo.flag} Threat Telemetry for ${cInfo.name}:\n\nCurrently there are 0 recorded threats from ${cInfo.name} targeting ${OWNER_HOST.name} (${OWNER_HOST.ip}).\n\nTip: Click "Threat Device" in the top bar and select ${cInfo.flag} ${cInfo.name} to test live WAF detection and see it appear here and on the world map.`;
        }
        const list = matches.map((t, i) =>
          `${i + 1}. [${t.timestamp}] ${t.vector}\n   • Source IP: ${t.ip} (${t.city}, ${t.country})\n   • Severity: ${t.severity} | Status: ${t.status}\n   • WAF Response: ${t.wafAction} (${t.speed})`
        ).join('\n\n');
        return `${cInfo.flag} Found ${matches.length} threat(s) from ${cInfo.name}:\n\n${list}`;
      }
    }

    if (q.includes('risk') || q.includes('audit') || q.includes('active threat') || q.includes('status')) {
      const activeCount = threats.filter(t => t.status !== 'WHITELISTED').length;
      const criticalCount = threats.filter(t => t.severity === 'CRITICAL').length;
      const riskScore = activeCount === 0 ? 5 : Math.min(25, 8 + criticalCount * 3);
      return `📊 Security Audit for ${OWNER_HOST.name} (${OWNER_HOST.ip}):\n\n• Device Risk Score (With Cyber AI WAF): 🟢 ${riskScore} / 100 (SECURED)\n• Risk Score Without WAF: 🔴 92 / 100 (CRITICAL)\n• Active AI WAF Rules: ${wafRules.length}\n• Recorded Threats: ${activeCount} (${criticalCount} Critical)\n• DEFCON Status: DEFCON ${defconLevel}\n\nAll recorded threats have been automatically triaged and contained by SOAR playbooks in <1.2ms.`;
    }

    if (q.includes('waf rule') || q.includes('active rule') || q.includes('firewall rule')) {
      const summary = wafRules.slice(0, 8).map(r => `• ${r.id} [${r.type}] Pattern: ${r.pattern} → ${r.action} (${r.speed})`).join('\n');
      return `🛡️ Active AI-Generated WAF Rules (${wafRules.length} total):\n\n${summary}`;
    }

    if (q.includes('python') || q.includes('script') || q.includes('code')) {
      return `Here is a Python regex detector for SQL Injection in HTTP access logs:\n\nimport re\n\nSQLI_PATTERN = re.compile(r"(\\bUNION\\b.*\\bSELECT\\b|\\bOR\\b\\s+1=1|--|;\\s*DROP\\s+TABLE)", re.IGNORECASE)\n\ndef inspect_request(payload: str) -> dict:\n    match = SQLI_PATTERN.search(payload)\n    if match:\n        return {"blocked": True, "rule": "WAF-001", "matched": match.group(0)}\n    return {"blocked": False}\n\nprint(inspect_request("GET /login?id=1 OR 1=1"))`;
    }

    if (q.includes('sql') || q.includes('sqli')) {
      return `🛡️ SQL Injection (OWASP A03) & Cyber AI Defense:\n\n• What it is: Attackers inject malicious SQL fragments (like ' OR 1=1 --) into query parameters or form inputs to bypass authentication or dump databases.\n• Why Traditional WAFs Miss It: Obfuscated payloads or encoding variations evade static signatures.\n• How Cyber AI Blocks It: Our AST behavioral parser inspects query structures at kernel ingress and auto-generates rule WAF-001 in 0.4ms without server restarts.`;
    }

    if (q.includes('zero-day') || q.includes('zero day') || q.includes('virtual patch')) {
      return `🧠 Zero-Day Exploits & AI Virtual Patching:\n\nWhen an unknown vulnerability is targeted before an official vendor patch exists, Cyber AI isolates suspicious binary/AST anomalies in an eBPF sandbox, scores the risk (>0.90), and injects a live virtual WAF patch globally in <0.9ms — stopping exploitation immediately.`;
    }

    if (q.includes('owasp')) {
      return `📋 Cyber AI OWASP Top 10 Coverage:\n\n• A01 Broken Access Control: 85%\n• A02 Cryptographic Failures: 70%\n• A03 SQL Injection: 100% ✅\n• A05 Security Misconfiguration: 80%\n• A06 Vulnerable Components (Virtual Patch): 95% ✅\n• A07 XSS Attacks: 92%\n• A09 Logging & Monitoring: 100% ✅\n• A10 SSRF: 78%`;
    }

    if (q.includes('xss') || q.includes('script')) {
      return `🛡️ XSS (Cross-Site Scripting, OWASP A07) Defense:\nCyber AI inspects request headers, query strings, and POST bodies at kernel ingress using rule WAF-002 (<script>, onerror=, javascript:) and neutralizes malicious payloads in 0.3ms before reaching your app.`;
    }

    if (q.includes('ddos') || q.includes('flood')) {
      return `🌊 DDoS Mitigation (eBPF XDP + BGP Anycast):\nVolumetric UDP/SYN floods are dropped directly in the NIC driver via eBPF XDP before entering the OS socket stack, scrubbing up to 1.4 Tbps in 1.2ms.`;
    }

    if (q.includes('ransomware') || q.includes('lockbit')) {
      return `🔒 Ransomware Anti-Lockout:\nCyber AI monitors disk write entropy (>50MB/s anomalies). If ransomware behavior is detected, the offending PID is frozen in 0.12ms and Volume Shadow Copy (VSS) snapshots restore any touched files in 0.8s.`;
    }

    if (q.includes('mitre')) {
      return `🎯 MITRE ATT&CK Triage Mapping:\nEvery blocked event is mapped to MITRE ATT&CK techniques (such as T1190 Public App Exploit, T1059 Command Scripting, T1486 Data Encrypted for Impact, and T1498 Network DoS) in the MITRE Analytics tab.`;
    }

    return `🤖 Cyber AI Sentinel analyzed: "${rawQuery}"\n\nCurrent System Summary:\n• Protected Host: ${OWNER_HOST.name} (${OWNER_HOST.ip})\n• Active WAF Rules: ${wafRules.length}\n• Recorded Threats: ${threats.length}\n\nYou can ask me:\n• "Show threats from India" (or Russia, Germany, China, Netherlands, USA, Brazil, Japan)\n• "Block all traffic from Russia"\n• "Audit my device risk score"\n• "Show active WAF rules"\n• "Explain SQLi / Zero-Day / OWASP Top 10 / Ransomware"\n• "Write a Python script to detect SQLi"`;
  }

  // ===== INTERACTIVE WORLD MAP RENDERER =====
  function startMapLoop() {
    resizeCanvases();
    window.addEventListener('resize', resizeCanvases);

    function tick() {
      mapState.pulsePhase = (mapState.pulsePhase + 0.04) % (Math.PI * 2);
      drawMap('heroCanvas', false);
      if (document.getElementById('dashboard').style.display !== 'none') {
        drawMap('mainCanvas', true);
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function resizeCanvases() {
    ['heroCanvas', 'mainCanvas'].forEach(id => {
      const c = document.getElementById(id);
      if (!c) return;
      const parent = c.parentElement;
      const w = parent ? parent.clientWidth : 800;
      const h = id === 'heroCanvas' ? 320 : 380;
      if (w <= 0) return;
      const dpr = window.devicePixelRatio || 1;
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = w + 'px';
      c.style.height = h + 'px';
    });
  }

  function project(lat, lng, w, h, interactive) {
    let x = ((lng + 180) / 360) * w;
    let y = ((90 - lat) / 180) * h;
    if (interactive) {
      x = (x - w / 2) * mapState.zoom + w / 2 + mapState.offsetX;
      y = (y - h / 2) * mapState.zoom + h / 2 + mapState.offsetY;
    }
    return { x, y };
  }

  function drawMap(canvasId, interactive) {
    const c = document.getElementById(canvasId);
    if (!c || c.width === 0) return;
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const w = c.width / dpr;
    const h = c.height / dpr;

    ctx.save();
    ctx.scale(dpr, dpr);

    ctx.fillStyle = '#060813';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(0, 242, 254, 0.06)';
    ctx.lineWidth = 1;
    for (let lng = -150; lng <= 150; lng += 30) {
      const p1 = project(85, lng, w, h, interactive);
      const p2 = project(-85, lng, w, h, interactive);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    for (let lat = -60; lat <= 60; lat += 30) {
      const p1 = project(lat, -180, w, h, interactive);
      const p2 = project(lat, 180, w, h, interactive);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(22, 34, 62, 0.85)';
    ctx.strokeStyle = 'rgba(0, 242, 254, 0.25)';
    ctx.lineWidth = 1;
    CONTINENTS.forEach(poly => {
      ctx.beginPath();
      poly.forEach(([lat, lng], i) => {
        const pt = project(lat, lng, w, h, interactive);
        if (i === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });

    const hostPt = project(OWNER_HOST.lat, OWNER_HOST.lng, w, h, interactive);
    const ringR = 7 + Math.sin(mapState.pulsePhase) * 3;
    ctx.beginPath();
    ctx.arc(hostPt.x, hostPt.y, ringR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0, 245, 212, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(hostPt.x, hostPt.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#00f5d4';
    ctx.fill();

    ctx.fillStyle = '#00f5d4';
    ctx.font = '600 10px "Space Grotesk", sans-serif';
    ctx.fillText('OWNER DEVICE', hostPt.x + 8, hostPt.y + 3);

    const visibleThreats = threats.filter(t => {
      if (interactive && mapState.filter !== 'all' && t.countryCode !== mapState.filter) {
        return false;
      }
      return t.status !== 'WHITELISTED';
    });

    if (interactive) mapState.hitNodes = [];

    if (visibleThreats.length === 0) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.78)';
      ctx.font = '500 12px "Space Grotesk", sans-serif';
      const emptyMsg = interactive
        ? 'Protected Mode Active — 0 hostile attacks recorded. Click "Threat Device" to launch & visualize a live WAF block.'
        : 'Owner Device Protected by Cyber AI Adaptive WAF · Log in to inspect live threat telemetry';
      ctx.textAlign = 'center';
      ctx.fillText(emptyMsg, w / 2, h - 18);
      ctx.textAlign = 'left';
    } else {
      visibleThreats.forEach((t, idx) => {
        const src = project(t.lat, t.lng, w, h, interactive);
        const color = t.severity === 'CRITICAL' ? '#f43f5e' : '#ffb703';

        const mx = (src.x + hostPt.x) / 2;
        const my = Math.min(src.y, hostPt.y) - Math.max(25, Math.abs(src.x - hostPt.x) * 0.18);

        ctx.beginPath();
        ctx.moveTo(src.x, src.y);
        ctx.quadraticCurveTo(mx, my, hostPt.x, hostPt.y);
        ctx.strokeStyle = t.severity === 'CRITICAL' ? 'rgba(244, 63, 94, 0.7)' : 'rgba(255, 183, 3, 0.7)';
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.lineDashOffset = -mapState.pulsePhase * 12;
        ctx.stroke();
        ctx.setLineDash([]);

        const prog = ((mapState.pulsePhase / (Math.PI * 2)) + idx * 0.23) % 1;
        const px = (1 - prog) * (1 - prog) * src.x + 2 * (1 - prog) * prog * mx + prog * prog * hostPt.x;
        const py = (1 - prog) * (1 - prog) * src.y + 2 * (1 - prog) * prog * my + prog * prog * hostPt.y;
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#00f2fe';
        ctx.fill();

        const aRing = 5 + Math.abs(Math.sin(mapState.pulsePhase + idx)) * 5;
        ctx.beginPath();
        ctx.arc(src.x, src.y, aRing, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(src.x, src.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        ctx.fillStyle = '#f1f5f9';
        ctx.font = '600 10px "Space Mono", monospace';
        ctx.fillText(`${t.country} (${t.ip})`, src.x + 7, src.y - 5);

        if (interactive) {
          mapState.hitNodes.push({ x: src.x, y: src.y, r: 12, threat: t });
        }
      });
    }

    ctx.restore();
  }

  function setupCanvasInteractions() {
    const c = document.getElementById('mainCanvas');
    if (!c) return;

    c.addEventListener('mousedown', (e) => {
      mapState.isDragging = true;
      mapState.lastX = e.clientX;
      mapState.lastY = e.clientY;
      c.style.cursor = 'grabbing';
    });

    window.addEventListener('mousemove', (e) => {
      if (!mapState.isDragging) return;
      mapState.offsetX += e.clientX - mapState.lastX;
      mapState.offsetY += e.clientY - mapState.lastY;
      mapState.lastX = e.clientX;
      mapState.lastY = e.clientY;
    });

    window.addEventListener('mouseup', () => {
      if (mapState.isDragging) {
        mapState.isDragging = false;
        c.style.cursor = 'grab';
      }
    });

    c.addEventListener('click', (e) => {
      const rect = c.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const hit = mapState.hitNodes.find(n => Math.hypot(n.x - mx, n.y - my) <= n.r);
      if (hit) {
        openCountryModal(hit.threat);
      }
    });
  }

  window.zoomMap = function (factor) {
    mapState.zoom = Math.max(0.8, Math.min(4.5, mapState.zoom * factor));
  };

  window.resetMap = function () {
    mapState.zoom = 1;
    mapState.offsetX = 0;
    mapState.offsetY = 0;
    mapState.filter = 'all';
    document.querySelectorAll('.map-btn').forEach((b, i) => {
      b.classList.toggle('active', i === 0);
    });
  };

  window.filterMap = function (filterKey, btn) {
    mapState.filter = filterKey;
    document.querySelectorAll('.map-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
    if (filterKey === 'all') {
      mapState.zoom = 1;
      mapState.offsetX = 0;
      mapState.offsetY = 0;
    }
  };

  window.focusCountry = function (code, btn) {
    window.filterMap(code, btn);
    const c = COUNTRIES[code];
    const canvas = document.getElementById('mainCanvas');
    if (!c || !canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    const baseX = ((c.lng + 180) / 360) * w;
    const baseY = ((90 - c.lat) / 180) * h;

    mapState.zoom = 2.0;
    mapState.offsetX = w / 2 - ((baseX - w / 2) * mapState.zoom + w / 2);
    mapState.offsetY = h / 2 - ((baseY - h / 2) * mapState.zoom + h / 2);
  };

  // ===== CHART.JS TELEMETRY CHARTS =====
  function initCharts() {
    if (typeof Chart === 'undefined') return;
    const isLight = document.getElementById('htmlRoot').getAttribute('data-theme') === 'light';
    const gridColor = isLight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
    const textColor = isLight ? '#334155' : '#94a3b8';

    const ovCtx = document.getElementById('ovChart');
    if (ovCtx) {
      if (ovChartInst) ovChartInst.destroy();
      const labels = Array.from({ length: 12 }, (_, i) => `Day ${i * 2 + 1}`);
      const baseData = [12, 19, 15, 28, 22, 31, 24, 38, 29, 44, 36, 40 + threats.length * 4];
      ovChartInst = new Chart(ovCtx, {
        type: 'line',
        data: {
          labels,
          datasets: [{
            label: 'Blocked Requests (K)',
            data: baseData,
            borderColor: '#00f2fe',
            backgroundColor: 'rgba(0, 242, 254, 0.12)',
            fill: true,
            tension: 0.35,
            pointRadius: 3
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { labels: { color: textColor } } },
          scales: {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { ticks: { color: textColor }, grid: { color: gridColor } }
          }
        }
      });
    }

    const pieCtx = document.getElementById('pieChart');
    if (pieCtx) {
      if (pieChartInst) pieChartInst.destroy();
      const counts = { ddos: 0, sqli: 0, ransomware: 0, xss: 0, zeroday: 0 };
      threats.forEach(t => {
        if (counts[t.vectorKey] !== undefined) counts[t.vectorKey]++;
      });
      const total = Object.values(counts).reduce((a, b) => a + b, 0);
      const dataValues = total > 0
        ? [counts.ddos, counts.sqli, counts.ransomware, counts.xss, counts.zeroday]
        : [1, 1, 1, 1, 1];

      pieChartInst = new Chart(pieCtx, {
        type: 'doughnut',
        data: {
          labels: ['DDoS', 'SQLi', 'Ransomware', 'XSS', 'Zero-Day'],
          datasets: [{
            data: dataValues,
            backgroundColor: ['#00f2fe', '#f43f5e', '#8b5cf6', '#ffb703', '#10b981'],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'bottom', labels: { color: textColor, boxWidth: 12 } }
          }
        }
      });
    }

    const anCtx = document.getElementById('anChart');
    if (anCtx) {
      if (anChartInst) anChartInst.destroy();
      anChartInst = new Chart(anCtx, {
        type: 'bar',
        data: {
          labels: ['SQLi', 'XSS', 'DDoS', 'Ransomware', 'Zero-Day'],
          datasets: [{
            label: 'AI WAF Mitigation Latency (ms)',
            data: [0.4, 0.3, 1.2, 0.12, 0.9],
            backgroundColor: ['#f43f5e', '#ffb703', '#00f2fe', '#8b5cf6', '#10b981'],
            borderRadius: 6
          }]
        },
        options: {
          responsive: true,
          plugins: { legend: { labels: { color: textColor } } },
          scales: {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { ticks: { color: textColor }, grid: { color: gridColor }, beginAtZero: true }
          }
        }
      });
    }
  }

  // ===== TOAST NOTIFICATIONS =====
  function showToast(message, type = 'info') {
    const existing = document.querySelector('.cyb-toast');
    if (existing) existing.remove();

    const iconMap = {
      success: 'fa-circle-check text-emerald',
      warning: 'fa-triangle-exclamation text-warning',
      danger: 'fa-circle-exclamation text-crimson',
      info: 'fa-shield-halved text-cyan'
    };

    const toast = document.createElement('div');
    toast.className = 'cyb-toast';
    toast.innerHTML = `<i class="fa-solid ${iconMap[type] || iconMap.info}"></i><span>${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 350);
    }, 3200);
  }
})();

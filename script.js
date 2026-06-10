/* ═══════════════════════════════════════════════════════
   VALOVITA v5 — script.js
   3-Kademeli Akış · Geri Butonları · Sipariş Özeti
   Form endpoint: submit-preorder.php
═══════════════════════════════════════════════════════ */

const PRODUCTS = [
  { filename: 'kandela.png',       name: 'Kandela',       description: 'Zarif formu ile mekânınıza bütünlük katar.' },
  { filename: 'kristal nikel.png', name: 'Kristal Nikel', description: 'Nikel aksam, kristal cam. Endüstriyel şıklık.' },
  { filename: 'kristal pirinç.png',name: 'Kristal Pirinç',description: 'Pirinç zemin üzerinde parlayan kristal ışık.' },
  { filename: 'solaris.png',       name: 'Solaris',       description: 'Taşınabilir, kablosuz. Her mekâna uyumlu.' }
];

const IMG_BASE      = 'assets/valovita web görseller/';
const FORM_ENDPOINT = 'submit-preorder.php';

let activeIndex      = 0;
let selectedProducts = [];   // seçili ürün indexleri
let currentStep      = 1;

function imgSrc(f) { return encodeURI(IMG_BASE + f); }
function pad(n)    { return String(n).padStart(2, '0'); }

/* ─────────────────────────── Adım geçişi ─── */
function gotoStep(step, message) {
  /* Adıma girmeden önce içerik hazırlığı */
  if (step === 2) {
    buildMiniCards();
    updateSelectionUI();
    const msg = document.getElementById('step2Msg');
    if (msg) {
      if (message) {
        msg.textContent = message;
        msg.classList.add('visible');
      } else {
        msg.textContent = '';
        msg.classList.remove('visible');
      }
    }
  }
  if (step === 3) {
    buildSummary();
  }

  currentStep = step;
  const map = { 1: 'step1', 2: 'step2', 3: 'step3', success: 'stepSuccess' };
  document.querySelectorAll('.step').forEach(el => el.classList.remove('active'));
  const target = document.getElementById(map[step]);
  if (target) {
    target.classList.add('active');
    syncMobileHeight(target);
  }
}

/* Mobilde step-container yüksekliği içeriğe göre */
function syncMobileHeight(el) {
  if (window.innerWidth > 768) return;
  const container = document.getElementById('stepContainer');
  if (!container) return;
  container.style.height = '';
  requestAnimationFrame(() => {
    container.style.height = (el.scrollHeight + 4) + 'px';
  });
}

window.addEventListener('resize', () => {
  const active = document.querySelector('.step.active');
  if (active) syncMobileHeight(active);
});

/* ─────────────────────────── Ürün toggle ─── */
function toggleProduct(index) {
  const pos = selectedProducts.indexOf(index);
  if (pos === -1) selectedProducts.push(index);
  else             selectedProducts.splice(pos, 1);
  updateSelectionUI();
}

/* ─────────────────────────── UI güncelle ─── */
function updateSelectionUI() {
  /* Galeri + butonları */
  document.querySelectorAll('.product-panel').forEach((el, i) => {
    const btn = el.querySelector('.panel-plus');
    if (!btn) return;
    const sel = selectedProducts.includes(i);
    btn.classList.toggle('is-selected', sel);
    btn.textContent = sel ? '✓' : '+';
    btn.setAttribute('aria-label', PRODUCTS[i].name + (sel ? ' kaldır' : ' seç'));
  });

  /* Mini kart butonları */
  document.querySelectorAll('.mini-card').forEach(el => {
    const i   = parseInt(el.dataset.index, 10);
    const sel = selectedProducts.includes(i);
    el.classList.toggle('selected', sel);
    const btn = el.querySelector('.mini-card-btn');
    if (btn) btn.textContent = sel ? '✓' : '+';
  });

  /* Seçilenler etiketleri */
  const tagsEl = document.getElementById('selectedTags');
  if (tagsEl) {
    if (selectedProducts.length === 0) {
      tagsEl.innerHTML = '<span class="no-sel-hint">Henüz ürün seçilmedi</span>';
    } else {
      tagsEl.innerHTML = '';
      selectedProducts.forEach(i => {
        const tag = document.createElement('span');
        tag.className   = 'selected-tag';
        tag.textContent = PRODUCTS[i].name;
        tagsEl.appendChild(tag);
      });
    }
  }

  /* Devam Et butonu */
  const continueBtn = document.getElementById('continueBtn');
  if (continueBtn) continueBtn.disabled = selectedProducts.length === 0;
}

/* ─────────────────────────── Galeri strip ─── */
function buildStrip() {
  const strip = document.getElementById('strip');
  strip.innerHTML = '';

  PRODUCTS.forEach((p, i) => {
    const panel = document.createElement('div');
    panel.className = 'product-panel' + (i === 0 ? ' active' : '');
    panel.setAttribute('role', 'button');
    panel.setAttribute('tabindex', '0');
    panel.setAttribute('aria-label', p.name);
    panel.dataset.index = i;

    panel.innerHTML = `
      <img src="${imgSrc(p.filename)}" alt="${p.name}" class="panel-img" draggable="false">
      <div class="panel-overlay">
        <span class="panel-name">${p.name}</span>
        <p class="panel-desc">${p.description}</p>
        <button class="panel-plus" aria-label="${p.name} seç">+</button>
      </div>
    `;

    /* Panel tıklama → aktif yap */
    panel.addEventListener('click', e => {
      if (!e.target.closest('.panel-plus')) selectProduct(i);
    });
    panel.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); selectProduct(i); }
    });

    /* + butonu → seç / kaldır */
    panel.querySelector('.panel-plus').addEventListener('click', e => {
      e.stopPropagation();
      toggleProduct(i);
    });

    strip.appendChild(panel);
  });
}

/* ─────────────────────────── Aktif galeri ürünü ─── */
function selectProduct(index) {
  activeIndex = index;

  const panels = document.querySelectorAll('.product-panel');
  panels.forEach((el, i) => el.classList.toggle('active', i === index));

  document.getElementById('counter').textContent =
    `${pad(index + 1)} / ${pad(PRODUCTS.length)}`;

  /* Mobilde scroll */
  if (window.innerWidth <= 768) {
    const panel = panels[index];
    if (panel) setTimeout(() => {
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' });
    }, 40);
  }
}

/* ─────────────────────────── Mini kartlar (Step 2) ─── */
function buildMiniCards() {
  const container = document.getElementById('miniCards');
  if (!container) return;
  container.innerHTML = '';

  PRODUCTS.forEach((p, i) => {
    const card = document.createElement('div');
    card.className   = 'mini-card' + (selectedProducts.includes(i) ? ' selected' : '');
    card.dataset.index = i;

    card.innerHTML = `
      <div class="mini-card-img-wrap">
        <img src="${imgSrc(p.filename)}" alt="${p.name}" class="mini-card-img" draggable="false">
      </div>
      <div class="mini-card-footer">
        <span class="mini-card-name">${p.name}</span>
        <span class="mini-card-added">Eklendi</span>
        <button class="mini-card-btn" aria-label="${p.name} seç">${selectedProducts.includes(i) ? '✓' : '+'}</button>
      </div>
    `;

    card.addEventListener('click', () => toggleProduct(i));
    container.appendChild(card);
  });
}

/* ─────────────────────────── Sipariş özeti (Step 3) ─── */
function buildSummary() {
  const container = document.getElementById('summaryItems');
  if (!container) return;
  container.innerHTML = '';

  selectedProducts.forEach(i => {
    const p    = PRODUCTS[i];
    const item = document.createElement('div');
    item.className = 'summary-item';
    item.dataset.index = i;

    item.innerHTML = `
      <div class="summary-img-wrap">
        <img src="${imgSrc(p.filename)}" alt="${p.name}" class="summary-img">
      </div>
      <span class="summary-name">${p.name}</span>
      <button class="summary-remove-btn" aria-label="${p.name} kaldır" data-idx="${i}">×</button>
    `;

    item.querySelector('.summary-remove-btn').addEventListener('click', () => {
      removeFromSummary(i);
    });

    container.appendChild(item);
  });
}

function removeFromSummary(index) {
  const pos = selectedProducts.indexOf(index);
  if (pos !== -1) selectedProducts.splice(pos, 1);
  updateSelectionUI();

  if (selectedProducts.length === 0) {
    gotoStep(2, 'Lütfen en az 1 ürün seçiniz.');
  } else {
    buildSummary();
  }
}

/* ─────────────────────────── Galeri ok butonları ─── */
document.getElementById('prevBtn').addEventListener('click', () => {
  selectProduct((activeIndex - 1 + PRODUCTS.length) % PRODUCTS.length);
});
document.getElementById('nextBtn').addEventListener('click', () => {
  selectProduct((activeIndex + 1) % PRODUCTS.length);
});

/* Klavye */
document.addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft')  selectProduct((activeIndex - 1 + PRODUCTS.length) % PRODUCTS.length);
  if (e.key === 'ArrowRight') selectProduct((activeIndex + 1) % PRODUCTS.length);
});

/* ─────────────────────────── Hamburger ─── */
document.getElementById('hamburger').addEventListener('click', () => {
  document.getElementById('mobileDrawer').classList.toggle('open');
});

/* ─────────────────────────── Adım butonları ─── */
document.getElementById('startBtn').addEventListener('click', () => {
  gotoStep(2);
});

document.getElementById('backBtn2').addEventListener('click', () => {
  gotoStep(1);
});

document.getElementById('continueBtn').addEventListener('click', () => {
  if (selectedProducts.length === 0) return;
  gotoStep(3);
});

document.getElementById('backBtn3').addEventListener('click', () => {
  gotoStep(2);
});

document.getElementById('resetBtn').addEventListener('click', () => {
  resetFlow();
});

/* ─────────────────────────── Telefon: sadece rakam ─── */
const phoneInput = document.getElementById('phoneInput');

phoneInput.addEventListener('input', function () {
  const cleaned = this.value.replace(/[^0-9]/g, '');
  if (this.value !== cleaned) this.value = cleaned;
});
phoneInput.addEventListener('keydown', function (e) {
  const pass = ['Backspace','Delete','ArrowLeft','ArrowRight','Tab','Home','End','Enter'];
  if (!pass.includes(e.key) && !/^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
    e.preventDefault();
  }
});
phoneInput.addEventListener('paste', function (e) {
  e.preventDefault();
  const digits = (e.clipboardData || window.clipboardData)
    .getData('text').replace(/[^0-9]/g, '');
  document.execCommand('insertText', false, digits);
});

/* ─────────────────────────── Form gönderimi ─── */
document.getElementById('preorderForm').addEventListener('submit', function (e) {
  e.preventDefault();

  const form  = this;
  const btn   = document.getElementById('submitBtn');
  const msgEl = document.getElementById('formMsg');

  const name         = form.querySelector('[name="name"]').value.trim();
  const email        = form.querySelector('[name="email"]').value.trim();
  const phone        = form.querySelector('[name="phone"]').value.trim();
  const productNames = selectedProducts.map(i => PRODUCTS[i].name);

  /* Reset hata durumları */
  msgEl.className   = 'form-msg';
  msgEl.textContent = '';
  form.querySelectorAll('.field').forEach(f => f.classList.remove('field-error'));

  /* Doğrulama */
  if (productNames.length === 0) {
    msgEl.className   = 'form-msg msg-error';
    msgEl.textContent = 'Lütfen en az bir ürün seçiniz.';
    return;
  }
  if (name.length < 2) {
    markFieldError(form.querySelector('[name="name"]').closest('.field'), msgEl,
      'Lütfen adınızı ve soyadınızı giriniz.');
    return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    markFieldError(form.querySelector('[name="email"]').closest('.field'), msgEl,
      'Geçerli bir e-posta adresi giriniz.');
    return;
  }
  if (!/^[0-9]{10,}$/.test(phone)) {
    markFieldError(form.querySelector('[name="phone"]').closest('.field'), msgEl,
      'Geçerli bir telefon numarası giriniz (en az 10 rakam).');
    return;
  }

  btn.disabled = true;
  btn.querySelector('span:first-child').textContent = 'GÖNDERİLİYOR...';

  fetch(FORM_ENDPOINT, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify({ name, email, phone, products: productNames })
  })
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(data => {
      if (data.success) {
        gotoStep('success');
      } else {
        msgEl.className   = 'form-msg msg-error';
        msgEl.textContent = data.message || 'Bir hata oluştu. Lütfen tekrar deneyiniz.';
      }
    })
    .catch(() => {
      msgEl.className   = 'form-msg msg-error';
      msgEl.textContent = 'Bağlantı hatası. Lütfen internet bağlantınızı kontrol ediniz.';
    })
    .finally(() => {
      btn.disabled = false;
      btn.querySelector('span:first-child').textContent = 'Ön Sipariş Formunu Gönder';
    });
});

function markFieldError(fieldEl, msgEl, text) {
  if (fieldEl) fieldEl.classList.add('field-error');
  msgEl.className   = 'form-msg msg-error';
  msgEl.textContent = text;
  if (fieldEl) fieldEl.querySelector('input').focus();
}

/* ─────────────────────────── Sıfırla ─── */
function resetFlow() {
  selectedProducts = [];
  currentStep      = 1;

  const form = document.getElementById('preorderForm');
  if (form) form.reset();

  const msgEl = document.getElementById('formMsg');
  if (msgEl) { msgEl.className = 'form-msg'; msgEl.textContent = ''; }

  form.querySelectorAll('.field').forEach(f => f.classList.remove('field-error'));

  updateSelectionUI();
  gotoStep(1);
}

/* ─────────────────────────── Başlangıç ─── */
buildStrip();
selectProduct(0);
gotoStep(1);

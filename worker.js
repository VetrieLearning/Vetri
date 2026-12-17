<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>कैंडिडेट डैशबोर्ड | Candidate Login</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    * { box-sizing: border-box; font-family: 'Noto Sans Devanagari', 'Segoe UI', sans-serif; }
    body { margin: 0; background: #eef2f6; color: #1e293b; }
    .header { background: #0b3c6d; color: #fff; padding: 14px 5%; border-bottom: 4px solid #d9531e; display: flex; justify-content: space-between; align-items: center; }
    .login-card { max-width: 420px; margin: 70px auto; background: #fff; padding: 28px; border-radius: 8px; box-shadow: 0 3px 12px rgba(0,0,0,0.1); }
    .dash-card { max-width: 920px; margin: 25px auto; background: #fff; padding: 25px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.08); }
    label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 5px; }
    input { width: 100%; padding: 10px; border: 1px solid #cbd5e1; border-radius: 5px; margin-bottom: 14px; font-size: 14px; }
    .btn { background: #0b3c6d; color: #fff; border: none; padding: 10px 18px; border-radius: 5px; cursor: pointer; font-weight: 700; font-size: 14px; }
    .btn-payu { background: #16a34a; }
    .btn-rzp { background: #2563eb; }
    .btn-exam { background: #d9531e; font-size: 15px; padding: 11px 20px; margin: 4px 0; }
    .info-table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    .info-table td, .info-table th { border: 1px solid #cbd5e1; padding: 9px; font-size: 14px; }
    .admit-box { border: 2px solid #0b3c6d; padding: 20px; margin-top: 20px; background: #fff; }
    .mode-badge { display: inline-block; background: #e0f2fe; color: #0369a1; padding: 4px 12px; border-radius: 20px; font-size: 12.5px; font-weight: 700; margin-bottom: 12px; }
    .manual-pay-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 15px; margin-top: 15px; }
    .bank-box, .qr-box { background: #fff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 15px; }
    .qr-box { text-align: center; }
    .qr-box img { width: 185px; height: 185px; object-fit: contain; border: 1px solid #e2e8f0; border-radius: 6px; padding: 5px; }
    .copy-btn { background: #e2e8f0; color: #0f172a; border: none; padding: 3px 8px; border-radius: 4px; font-size: 11px; cursor: pointer; font-weight: 700; margin-left: 6px; }
    @media print {
      body * { visibility: hidden; }
      #admit-print-area, #admit-print-area * { visibility: visible; }
      #admit-print-area { position: absolute; left: 0; top: 0; width: 100%; }
    }
  </style>
</head>
<body>

  <div class="header">
    <strong>🎓 Candidate Portal (अभ्यर्थी डैशबोर्ड)</strong>
    <a href="/" style="color:#fff;font-weight:bold;">🏠 मुख्य पृष्ठ</a>
  </div>

  <!-- LOGIN BOX -->
  <div class="login-card" id="login-box">
    <div id="login-mode-badge" class="mode-badge" style="display:none;"></div>
    <h2 id="login-heading" style="color:#0b3c6d;margin-top:0;">अभ्यर्थी लॉगिन</h2>
    <label>रजिस्ट्रेशन नंबर (Registration No.)</label>
    <input id="reg_no" placeholder="जैसे: UP202600110" />
    <label>जन्मतिथि (Date of Birth)</label>
    <input type="date" id="dob" />
    <button class="btn" style="width:100%;" onclick="candLogin()">लॉगिन करें</button>
    <p style="text-align:center;margin-top:15px;font-size:13px;">नया आवेदन करने के लिए <a href="/apply.html" style="color:#d9531e;font-weight:bold;">यहाँ क्लिक करें</a></p>
  </div>

  <!-- DASHBOARD -->
  <div class="dash-card" id="dash-box" style="display:none;">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;border-bottom:1px solid #e2e8f0;padding-bottom:12px;">
      <h2 style="margin:0;color:#0b3c6d;">स्वागत है, <span id="d-name"></span></h2>
      <div style="display:flex;gap:8px;">
        <button id="show-all-btn" class="btn" style="background:#475569;display:none;" onclick="showFullDashboard()">📋 पूरा डैशबोर्ड देखें</button>
        <button class="btn" style="background:#dc2626;" onclick="location.href='/login.html'">Logout</button>
      </div>
    </div>

    <table class="info-table" id="cand-info-table">
      <tr><th>रजिस्ट्रेशन नंबर</th><td id="d-reg"></td><th>आवेदित योजना</th><td id="d-post"></td></tr>
      <tr><th>पिता का नाम</th><td id="d-father"></td><th>श्रेणी (Category)</th><td id="d-cat"></td></tr>
      <tr><th>आवेदन शुल्क</th><td id="d-fee"></td><th>भुगतान स्थिति</th><td id="d-pay"></td></tr>
    </table>

    <!-- PAYMENT SECTION -->
    <div id="pay-section" style="margin-top:20px;padding:20px;background:#fef3c7;border:1px solid #f59e0b;border-radius:6px;display:none;">
      <h3 style="margin-top:0;color:#92400e;">💳 ऑनलाइन आवेदन शुल्क भुगतान (<span id="pay-amt"></span>)</h3>
      <div id="pay-controls">
        <div id="gateway-btns-wrap" style="display:flex;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
          <button id="btn-payu" class="btn btn-payu" onclick="payWithPayU()">Pay via PayU Money</button>
          <button id="btn-rzp" class="btn btn-rzp" onclick="payWithRazorpay()">Pay via Razorpay</button>
        </div>
        <div class="manual-pay-grid" id="manual-pay-grid">
          <div class="qr-box" id="qr-display-box" style="display:none;">
            <strong style="color:#0b3c6d;display:block;margin-bottom:8px;">📱 Scan QR Code to Pay (<span id="qr-fee-txt"></span>)</strong>
            <img id="cand-qr-img" src="" alt="QR">
            <div id="cand-upi-txt" style="margin-top:8px;font-size:13px;font-weight:bold;"></div>
          </div>
          <div class="bank-box" id="bank-display-box" style="display:none;">
            <strong style="color:#0b3c6d;display:block;margin-bottom:10px;">🏦 Direct Bank Account Transfer</strong>
            <div style="font-size:13.5px;line-height:1.9;">
              <div><strong>खाताधारक:</strong> <span id="b-holder"></span></div>
              <div><strong>बैंक का नाम:</strong> <span id="b-name"></span></div>
              <div><strong>खाता संख्या:</strong> <span id="b-acc" style="font-weight:700;"></span> <button class="copy-btn" onclick="copyText('b-acc')">Copy</button></div>
              <div><strong>IFSC Code:</strong> <span id="b-ifsc" style="font-weight:700;"></span> <button class="copy-btn" onclick="copyText('b-ifsc')">Copy</button></div>
            </div>
          </div>
        </div>
        <div id="utr-submit-box" style="margin-top:15px;background:#fff;padding:14px;border-radius:6px;border:1px solid #cbd5e1;display:none;">
          <label>UTR / Transaction ID सबमिट करें:</label>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <input id="utr-input" placeholder="12 अंकों का UTR लिखें" style="margin-bottom:0;flex:1;">
            <button class="btn" style="background:#16a34a;" onclick="submitManualUTR()">✅ सबमिट करें</button>
          </div>
          <div id="utr-status-msg" style="margin-top:8px;font-size:13px;font-weight:bold;color:#0369a1;"></div>
        </div>
        <div id="no-pay-method-msg" style="display:none;color:#991b1b;font-weight:bold;">⚠️ वर्तमान में ऑनलाइन पेमेंट बंद है।</div>
      </div>
      <div id="pay-already-done" style="display:none;color:#166534;font-weight:bold;">✅ आवेदन शुल्क जमा (PAID) हो चुका है!</div>
    </div>

    <!-- EXAM & RESULT SECTION -->
    <div id="exam-section" style="margin-top:20px;padding:20px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:6px;display:none;">
      <h3 style="margin-top:0;color:#0b3c6d;">🖥️ ऑनलाइन परीक्षा व परिणाम (Result & Rank)</h3>
      <div id="exam-action-area"></div>
    </div>

    <!-- ADMIT CARD SECTION -->
    <div id="admit-section" style="display:none;">
      <div id="admit-pending-msg" style="display:none;margin-top:20px;padding:16px;background:#fee2e2;border:1px solid #ef4444;color:#991b1b;border-radius:6px;font-weight:bold;">
        ❌ आपका प्रवेश पत्र अभी जारी नहीं हुआ है।
      </div>
      <div id="admit-ready-wrap" style="display:none;">
        <div style="margin-top:20px;text-align:right;"><button class="btn" onclick="window.print()">🖨️ एडमिट कार्ड प्रिंट / PDF</button></div>
        <div class="admit-box" id="admit-print-area">
          <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #0b3c6d;padding-bottom:10px;">
            <img id="ac-logo" src="" style="height:60px;">
            <div style="text-align:center;">
              <h2 id="ac-org" style="margin:0;color:#0b3c6d;font-size:20px;"></h2>
              <p style="margin:4px 0 0;font-weight:bold;color:#d9531e;">ई-प्रवेश पत्र (E-ADMIT CARD)</p>
            </div>
            <div style="width:60px;"></div>
          </div>
          <table class="info-table">
            <tr>
              <th>रजिस्ट्रेशन नंबर:</th><td><strong id="ac-reg"></strong></td>
              <td rowspan="5" style="width:140px;text-align:center;">
                <img id="ac-photo" style="width:110px;height:130px;object-fit:cover;border:1px solid #000;"><br>
                <img id="ac-sign" style="width:110px;height:38px;object-fit:contain;border:1px solid #000;margin-top:4px;">
              </td>
            </tr>
            <tr><th>अभ्यर्थी का नाम:</th><td id="ac-name"></td></tr>
            <tr><th>पिता का नाम:</th><td id="ac-father"></td></tr>
            <tr><th>जन्मतिथि / श्रेणी:</th><td id="ac-dob-cat"></td></tr>
            <tr><th>आवेदित योजना:</th><td id="ac-post"></td></tr>
            <tr><th>परीक्षा तिथि:</th><td colspan="2" id="ac-date"></td></tr>
            <tr><th>परीक्षा केंद्र:</th><td colspan="2" id="ac-center"></td></tr>
          </table>
        </div>
      </div>
    </div>
  </div>

  <form id="payu-form" action="https://secure.payu.in/_payment" method="post" style="display:none;">
    <input name="key" id="pu-key"><input name="txnid" id="pu-txnid"><input name="amount" id="pu-amount">
    <input name="productinfo" id="pu-prod"><input name="firstname" id="pu-fname"><input name="email" id="pu-email">
    <input name="phone" id="pu-phone"><input name="udf1" id="pu-udf1"><input name="surl" id="pu-surl">
    <input name="furl" id="pu-furl"><input name="hash" id="pu-hash">
  </form>

  <script>
    let currentCand = null, siteSettings = {}, availTests = [];
    const params = new URLSearchParams(location.search);
    const activeTab = (params.get('tab') || '').toLowerCase();
    if (params.get('reg')) document.getElementById('reg_no').value = params.get('reg');

    const badgeEl = document.getElementById('login-mode-badge'), headingEl = document.getElementById('login-heading');
    if (activeTab === 'payment') { badgeEl.style.display = 'inline-block'; badgeEl.textContent = '💳 शुल्क भुगतान पोर्टल'; headingEl.textContent = 'शुल्क भुगतान हेतु लॉगिन करें'; }
    else if (activeTab === 'admit') { badgeEl.style.display = 'inline-block'; badgeEl.textContent = '🪪 ई-प्रवेश पत्र पोर्टल'; headingEl.textContent = 'प्रवेश पत्र हेतु लॉगिन करें'; }
    else if (activeTab === 'exam') { badgeEl.style.display = 'inline-block'; badgeEl.textContent = '🖥️ ऑनलाइन परीक्षा पोर्टल'; headingEl.textContent = 'परीक्षा शुरू करने हेतु लॉगिन करें'; }

    function copyText(elId) { navigator.clipboard.writeText(document.getElementById(elId).textContent); alert('Copied!'); }

    async function candLogin() {
      const reg_no = document.getElementById('reg_no').value.trim();
      const dob = document.getElementById('dob').value.trim();
      if (!reg_no || !dob) return alert('कृपया रजिस्ट्रेशन नंबर और जन्मतिथि दर्ज करें!');

      const res = await fetch('/api/candidate/login', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reg_no, dob })
      });
      const d = await res.json();
      if (!d.success) return alert(d.error);

      currentCand = d.candidate;
      siteSettings = d.settings || {};
      availTests = d.tests || [];

      // DIRECT REDIRECT TO exam.html WHEN LOGGING IN FROM ?tab=exam
      if (activeTab === 'exam') {
        if (currentCand.payment_status === 'PAID' && currentCand.exam_allowed && currentCand.exam_status !== 'COMPLETED' && currentCand.exam_status !== 'LOCKED') {
          const testParam = availTests.length > 0 ? `&test_id=${availTests[0].id}` : '';
          location.href = `/exam.html?reg=${encodeURIComponent(currentCand.reg_no)}&dob=${encodeURIComponent(currentCand.dob)}${testParam}`;
          return;
        }
      }

      document.getElementById('login-box').style.display = 'none';
      document.getElementById('dash-box').style.display = 'block';

      document.getElementById('d-name').textContent = currentCand.full_name;
      document.getElementById('d-reg').textContent = currentCand.reg_no;
      document.getElementById('d-post').textContent = currentCand.post_name;
      document.getElementById('d-father').textContent = currentCand.father_name;
      document.getElementById('d-cat').textContent = currentCand.category;
      document.getElementById('d-fee').textContent = '₹' + currentCand.fee_amount;
      document.getElementById('d-pay').innerHTML = currentCand.payment_status === 'PAID'
        ? '<span style="color:#16a34a;font-weight:bold;">✅ PAID</span>'
        : '<span style="color:#dc2626;font-weight:bold;">❌ PENDING</span>';

      document.getElementById('pay-amt').textContent = '₹' + currentCand.fee_amount;
      document.getElementById('qr-fee-txt').textContent = '₹' + currentCand.fee_amount;
      if (currentCand.payment_status === 'PAID') {
        document.getElementById('pay-controls').style.display = 'none';
        document.getElementById('pay-already-done').style.display = 'block';
      } else {
        document.getElementById('pay-controls').style.display = 'block';
        document.getElementById('pay-already-done').style.display = 'none';
        const payuOn = (siteSettings.enable_payu || 'ON') === 'ON';
        const rzpOn = (siteSettings.enable_razorpay || 'ON') === 'ON';
        const qrOn = (siteSettings.enable_qr || 'ON') === 'ON' && !!siteSettings.qr_code_url;
        const bankOn = (siteSettings.enable_bank || 'ON') === 'ON' && !!(siteSettings.bank_account_no || siteSettings.bank_ifsc);
        document.getElementById('btn-payu').style.display = payuOn ? 'inline-block' : 'none';
        document.getElementById('btn-rzp').style.display = rzpOn ? 'inline-block' : 'none';
        document.getElementById('gateway-btns-wrap').style.display = (payuOn || rzpOn) ? 'flex' : 'none';
        if (qrOn) { document.getElementById('qr-display-box').style.display = 'block'; document.getElementById('cand-qr-img').src = siteSettings.qr_code_url; document.getElementById('cand-upi-txt').textContent = siteSettings.upi_id ? `UPI ID: ${siteSettings.upi_id}` : ''; }
        else document.getElementById('qr-display-box').style.display = 'none';
        if (bankOn) { document.getElementById('bank-display-box').style.display = 'block'; document.getElementById('b-holder').textContent = siteSettings.bank_holder_name || siteSettings.site_title_hi || ''; document.getElementById('b-name').textContent = siteSettings.bank_name || ''; document.getElementById('b-acc').textContent = siteSettings.bank_account_no || ''; document.getElementById('b-ifsc').textContent = siteSettings.bank_ifsc || ''; }
        else document.getElementById('bank-display-box').style.display = 'none';
        document.getElementById('utr-submit-box').style.display = (qrOn || bankOn) ? 'block' : 'none';
        document.getElementById('no-pay-method-msg').style.display = (!payuOn && !rzpOn && !qrOn && !bankOn) ? 'block' : 'none';
      }

      if (currentCand.admit_card_issued) {
        document.getElementById('admit-ready-wrap').style.display = 'block';
        document.getElementById('admit-pending-msg').style.display = 'none';
        document.getElementById('ac-logo').src = siteSettings.logo_url || '';
        document.getElementById('ac-org').textContent = siteSettings.site_title_hi || '';
        document.getElementById('ac-reg').textContent = currentCand.reg_no;
        document.getElementById('ac-name').textContent = currentCand.full_name;
        document.getElementById('ac-father').textContent = currentCand.father_name;
        document.getElementById('ac-dob-cat').textContent = `${currentCand.dob} / ${currentCand.category}`;
        document.getElementById('ac-post').textContent = currentCand.post_name;
        document.getElementById('ac-date').textContent = siteSettings.exam_date || '15-04-2027';
        document.getElementById('ac-center').textContent = siteSettings.exam_center || 'Online Proctored CBT';
        document.getElementById('ac-photo').src = currentCand.photo_url;
        document.getElementById('ac-sign').src = currentCand.sign_url;
      } else {
        document.getElementById('admit-ready-wrap').style.display = 'none';
        document.getElementById('admit-pending-msg').style.display = 'block';
      }

      const examArea = document.getElementById('exam-action-area');
      if (currentCand.effective_result_published || currentCand.result_published) {
        examArea.innerHTML = `<a href="/result.html?reg=${encodeURIComponent(currentCand.reg_no)}"><button class="btn btn-exam" style="background:#16a34a;">🏆 पूरा रिजल्ट, रैंक व सभी हल किए गए प्रश्न देखें →</button></a>`;
      } else if (currentCand.exam_status === 'COMPLETED' || currentCand.exam_status === 'LOCKED') {
        examArea.innerHTML = `<p style="color:#dc2626;font-weight:bold;">आपकी परीक्षा स्थिति: ${currentCand.exam_status} (परिणाम शीघ्र प्रकाशित होगा)</p>`;
      } else if (currentCand.payment_status === 'PAID' && currentCand.exam_allowed) {
        const testParam = availTests.length > 0 ? `&test_id=${availTests[0].id}` : '';
        examArea.innerHTML = `<a href="/exam.html?reg=${encodeURIComponent(currentCand.reg_no)}&dob=${encodeURIComponent(currentCand.dob)}${testParam}"><button class="btn btn-exam">🚀 ऑनलाइन परीक्षा शुरू करें (Start CBT Exam)</button></a>`;
      } else {
        examArea.innerHTML = `<p style="color:#dc2626;font-weight:600;">परीक्षा लिंक सक्रिय होने के लिए शुल्क भुगतान (PAID) व Admin अनुमति आवश्यक है।</p>`;
      }

      applyTabView(activeTab);
    }

    async function submitManualUTR() {
      const utr = document.getElementById('utr-input').value.trim(); if (!utr) return alert('UTR दर्ज करें!');
      const res = await fetch('/api/candidate/submit-utr', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reg_no: currentCand.reg_no, dob: currentCand.dob, txnid: utr }) });
      if ((await res.json()).success) { alert('✅ UTR सबमिट हो गया!'); document.getElementById('utr-status-msg').textContent = `⏳ UTR (${utr}) सबमिट है।`; }
    }

    function applyTabView(mode) {
      const p = document.getElementById('pay-section'), e = document.getElementById('exam-section'), a = document.getElementById('admit-section'), i = document.getElementById('cand-info-table'), btn = document.getElementById('show-all-btn');
      p.style.display = 'none'; e.style.display = 'none'; a.style.display = 'none';
      if (mode === 'payment') { i.style.display = 'table'; p.style.display = 'block'; btn.style.display = 'inline-block'; }
      else if (mode === 'exam') { i.style.display = 'none'; e.style.display = 'block'; btn.style.display = 'inline-block'; }
      else if (mode === 'admit') { i.style.display = 'none'; a.style.display = 'block'; btn.style.display = 'inline-block'; }
      else showFullDashboard();
    }

    function showFullDashboard() {
      document.getElementById('cand-info-table').style.display = 'table';
      document.getElementById('show-all-btn').style.display = 'none';
      document.getElementById('pay-section').style.display = currentCand.payment_status !== 'PAID' ? 'block' : 'none';
      document.getElementById('exam-section').style.display = 'block';
      document.getElementById('admit-section').style.display = currentCand.admit_card_issued ? 'block' : 'none';
    }

    async function payWithPayU() {
      const res = await fetch('/api/payu/init', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reg_no: currentCand.reg_no }) });
      const d = await res.json(); if (d.error) return alert(d.error);
      document.getElementById('pu-key').value = d.key; document.getElementById('pu-txnid').value = d.txnid; document.getElementById('pu-amount').value = d.amount;
      document.getElementById('pu-prod').value = d.productinfo; document.getElementById('pu-fname').value = d.firstname; document.getElementById('pu-email').value = d.email;
      document.getElementById('pu-phone').value = d.phone; document.getElementById('pu-udf1').value = d.udf1; document.getElementById('pu-surl').value = d.surl;
      document.getElementById('pu-furl').value = d.furl; document.getElementById('pu-hash').value = d.hash;
      document.getElementById('payu-form').submit();
    }

    async function payWithRazorpay() {
      const res = await fetch('/api/razorpay/order', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reg_no: currentCand.reg_no }) });
      const d = await res.json(); if (d.error) return alert(d.error);
      new Razorpay({
        key: d.key_id, amount: d.amount, currency: 'INR', name: siteSettings.site_title_hi || 'Fee', order_id: d.order_id,
        handler: async r => {
          const v = await (await fetch('/api/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reg_no: currentCand.reg_no, ...r }) })).json();
          if (v.success) { alert('✅ भुगतान सफल!'); candLogin(); }
        }
      }).open();
    }
  </script>
</body>
</html>

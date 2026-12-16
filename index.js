export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Default Demo Data Initialization (agar KV khali ho)
    if (env.EXAM_KV) {
      const existing = await env.EXAM_KV.get("cand:UP202600110");
      if (!existing) {
        await env.EXAM_KV.put("cand:UP202600110", JSON.stringify({
          regNo: "UP202600110",
          name: "VIKRAM SINGH",
          father: "BP SINGH",
          category: "OBC",
          post: "प्रवक्ता / सहायक आचार्य",
          dob: "1997-08-04",
          mobile: "9520063490",
          fee: "PAID",
          admitCard: true,
          cbtAllow: true,
          status: "PENDING", // PENDING ya LOCKED
          score: 0,
          blockReason: "",
          resultPublished: false
        }));
      }
    }

    // ==================== API ROUTES ====================

    // 1. Admin API: Reset Test
    if (path === "/api/admin/reset-test" && request.method === "POST") {
      const { regNo } = await request.json();
      if (env.EXAM_KV) {
        const raw = await env.EXAM_KV.get(`cand:${regNo}`);
        if (raw) {
          const cand = JSON.parse(raw);
          cand.status = "PENDING";
          cand.score = 0;
          cand.blockReason = "";
          cand.resultPublished = false;
          await env.EXAM_KV.put(`cand:${regNo}`, JSON.stringify(cand));
        }
      }
      return jsonResponse({ success: true, message: "Test Reset Successfully!" });
    }

    // 2. Exam API: Submit or Block Exam
    if (path === "/api/exam/finish" && request.method === "POST") {
      const { regNo, score, status, reason } = await request.json();
      if (env.EXAM_KV) {
        const raw = await env.EXAM_KV.get(`cand:${regNo}`);
        if (raw) {
          const cand = JSON.parse(raw);
          cand.status = status || "LOCKED";
          cand.score = score ?? cand.score;
          cand.blockReason = reason || "Submitted by Candidate";
          await env.EXAM_KV.put(`cand:${regNo}`, JSON.stringify(cand));
        }
      }
      return jsonResponse({ success: true });
    }

    // ==================== HTML PAGES ====================

    // PAGE 1: MASTER ADMIN PANEL (/admin)
    if (path === "/admin") {
      let cand = {
        regNo: "UP202600110", name: "VIKRAM SINGH", father: "BP SINGH",
        category: "OBC", post: "प्रवक्ता / सहायक आचार्य", dob: "1997-08-04",
        mobile: "9520063490", fee: "PAID", status: "LOCKED", score: 0, blockReason: ""
      };
      if (env.EXAM_KV) {
        const raw = await env.EXAM_KV.get("cand:UP202600110");
        if (raw) cand = JSON.parse(raw);
      }
      return new Response(renderAdminHTML(cand), { headers: { "Content-Type": "text/html; charset=utf-8" } });
    }

    // PAGE 2: CANDIDATE EXAM PORTAL (/ ya /exam)
    let candData = { regNo: "UP202600110", name: "VIKRAM SINGH", status: "PENDING" };
    if (env.EXAM_KV) {
      const raw = await env.EXAM_KV.get("cand:UP202600110");
      if (raw) candData = JSON.parse(raw);
    }
    return new Response(renderExamHTML(candData), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
};

function jsonResponse(data) {
  return new Response(JSON.stringify(data), { headers: { "Content-Type": "application/json" } });
}

// ==================== ADMIN HTML ====================
function renderAdminHTML(c) {
  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <title>Master Admin Control Panel - VETRI e-Learning</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f1f5f9; margin: 0; }
    .topbar { background: #0f3460; color: #fff; padding: 14px 25px; display: flex; justify-content: space-between; align-items: center; }
    .container { max-width: 1200px; margin: 25px auto; background: #fff; padding: 20px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.08); }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 14px; }
    th, td { border: 1px solid #e2e8f0; padding: 12px; text-align: left; }
    th { background: #f8fafc; color: #1e293b; }
    .badge-green { background: #16a34a; color: #fff; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .badge-red { background: #dc2626; color: #fff; padding: 4px 10px; border-radius: 4px; font-size: 12px; font-weight: bold; }
    .btn-reset { background: #f59e0b; color: #fff; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold; margin-top: 6px; display: inline-block; }
    .btn-reset:hover { background: #d97706; }
    .btn-exam { background: #16a34a; color: #fff; text-decoration: none; padding: 8px 14px; border-radius: 5px; font-weight: bold; font-size: 13px; }
  </style>
</head>
<body>
  <div class="topbar">
    <div style="font-size: 18px; font-weight: bold;">⚙️ Master Admin Control Panel — VETRI e-Learning</div>
    <a href="/exam" target="_blank" class="btn-exam">🌐 Exam Portal खोलें</a>
  </div>
  <div class="container">
    <h3>पंजीकृत अभ्यर्थी (शुल्क, एडमिट कार्ड, टेस्ट Allow ON/OFF व रिजल्ट कंट्रोल)</h3>
    <table>
      <thead>
        <tr>
          <th>Reg No</th>
          <th>नाम / पिता / श्रेणी</th>
          <th>DOB / मोबाइल</th>
          <th>शुल्क</th>
          <th>CBT टेस्ट Allow</th>
          <th>स्कोर व रिजल्ट / Reset</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td><strong>${c.regNo}</strong><br><small>${c.post}</small></td>
          <td><strong>${c.name}</strong><br><small>पिता: ${c.father} | ${c.category}</small></td>
          <td>${c.dob}<br><small>${c.mobile}</small></td>
          <td><span class="badge-green">₹25 — ${c.fee}</span></td>
          <td><span class="badge-green">ON (Allowed)</span></td>
          <td>
            <div>Status: <strong style="color:${c.status === 'LOCKED' ? '#dc2626' : '#16a34a'}">${c.status}</strong> | Score: <strong>${c.score}</strong></div>
            ${c.blockReason ? `<div style="color:#dc2626; font-size:12px;">Reason: ${c.blockReason}</div>` : ''}
            <button class="btn-reset" onclick="resetTest('${c.regNo}')">🔄 Reset Test (Unlock)</button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
  <script>
    async function resetTest(regNo) {
      if (!confirm('Kya aap ' + regNo + ' ka test reset karna chahte hain?')) return;
      const res = await fetch('/api/admin/reset-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regNo })
      });
      if (res.ok) {
        alert('✅ Test Reset Ho Gaya! Ab candidate dobara exam de sakta hai.');
        location.reload();
      }
    }
  </script>
</body>
</html>`;
}

// ==================== EXAM PORTAL HTML (INSTRUCTIONS + TCS UI + AI CAMERA BLOCK) ====================
function renderExamHTML(cand) {
  return `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VETRI e-Learning | TCS iON CBT Exam Portal</title>
  <!-- TensorFlow.js & COCO-SSD for Face + Mobile Detection -->
  <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.10.0"></script>
  <script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: Arial, sans-serif; }
    body { background: #f0f2f5; user-select: none; overflow-x: hidden; }

    /* Top Header */
    .tcs-header { background: #222f3e; color: #fff; padding: 10px 20px; display: flex; justify-content: space-between; align-items: center; }
    .timer-pill { background: #ee5253; padding: 6px 14px; border-radius: 4px; font-weight: bold; font-size: 16px; }

    /* Step 1: Instructions Screen */
    #instruction-screen { max-width: 960px; margin: 20px auto; background: #fff; border: 1px solid #cbd5e1; padding: 25px; border-radius: 6px; box-shadow: 0 2px 8px rgba(0,0,0,0.06); }
    .inst-banner { background: #0056b3; color: #fff; padding: 12px 16px; font-size: 18px; font-weight: bold; margin-bottom: 16px; border-radius: 4px; }
    .inst-list { margin-left: 22px; line-height: 1.8; font-size: 14px; color: #1e293b; }
    .legend-table { width: 100%; border-collapse: collapse; margin: 15px 0; font-size: 13px; }
    .legend-table td { border: 1px solid #cbd5e1; padding: 8px 12px; }
    .badge { display: inline-block; width: 28px; height: 28px; line-height: 28px; text-align: center; font-weight: bold; color: #fff; margin-right: 6px; }
    .b-not-visited { background: #e2e8f0; color: #000; border: 1px solid #94a3b8; border-radius: 4px; }
    .b-not-answered { background: #ef4444; border-radius: 0 0 12px 12px; }
    .b-answered { background: #22c55e; border-radius: 12px 12px 0 0; }
    .b-marked { background: #8b5cf6; border-radius: 50%; }
    .decl-box { background: #fef3c7; border: 1px solid #f59e0b; padding: 14px; margin-top: 16px; border-radius: 4px; font-size: 14px; }
    .btn-start { background: #0284c7; color: #fff; border: none; padding: 12px 24px; font-size: 15px; font-weight: bold; border-radius: 4px; cursor: pointer; margin-top: 15px; }
    .btn-start:disabled { background: #94a3b8; cursor: not-allowed; }

    /* Step 2: TCS CBT Interface */
    #exam-screen { display: none; height: calc(100vh - 52px); flex-direction: row; }
    .left-panel { width: 76%; display: flex; flex-direction: column; background: #fff; border-right: 2px solid #94a3b8; }
    .q-topbar { background: #e2e8f0; padding: 10px 20px; display: flex; justify-content: space-between; font-weight: bold; border-bottom: 1px solid #cbd5e1; }
    .q-area { flex: 1; padding: 25px; overflow-y: auto; font-size: 16px; }
    .opt-label { display: block; border: 1px solid #cbd5e1; padding: 12px 14px; margin: 10px 0; border-radius: 4px; cursor: pointer; }
    .opt-label:hover { background: #f0f9ff; border-color: #0284c7; }
    .q-footer { background: #f8fafc; padding: 12px 20px; border-top: 1px solid #cbd5e1; display: flex; justify-content: space-between; }

    /* Right Panel (Webcam + Candidate + Palette) */
    .right-panel { width: 24%; background: #e0f2fe; display: flex; flex-direction: column; }
    .proctor-box { background: #0f172a; color: #fff; padding: 8px; text-align: center; position: relative; }
    #webcam { width: 100%; height: 135px; object-fit: cover; border-radius: 4px; background: #000; transform: scaleX(-1); }
    .cam-status { font-size: 11px; margin-top: 4px; color: #4ade80; font-weight: bold; }
    .cand-info { background: #fff; padding: 8px 12px; border-bottom: 1px solid #cbd5e1; font-size: 13px; }
    .palette-stats { background: #fff; padding: 8px; display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 12px; border-bottom: 1px solid #cbd5e1; }
    .palette-grid { padding: 10px; display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; overflow-y: auto; flex: 1; align-content: start; }
    .p-btn { height: 34px; border: 1px solid #64748b; background: #e2e8f0; font-weight: bold; cursor: pointer; border-radius: 4px; }
    .submit-wrap { padding: 10px; background: #bae6fd; }

    /* Action Buttons */
    .btn-save { background: #16a34a; color: #fff; border: none; padding: 10px 18px; border-radius: 4px; font-weight: bold; cursor: pointer; }
    .btn-review { background: #7c3aed; color: #fff; border: none; padding: 10px 16px; border-radius: 4px; cursor: pointer; }
    .btn-clear { background: #fff; color: #1e293b; border: 1px solid #64748b; padding: 10px 16px; border-radius: 4px; cursor: pointer; }
    .btn-submit { background: #0284c7; color: #fff; border: none; padding: 11px; width: 100%; font-size: 15px; font-weight: bold; border-radius: 4px; cursor: pointer; }

    /* BIG EXAM BLOCK POPUP MODAL */
    #block-modal {
      display: none; position: fixed; inset: 0; background: rgba(15, 23, 42, 0.94);
      z-index: 99999; align-items: center; justify-content: center; padding: 20px;
    }
    .block-card {
      background: #fff; max-width: 620px; width: 100%; border-radius: 12px;
      border: 6px solid #dc2626; padding: 35px 30px; text-align: center;
      box-shadow: 0 25px 50px rgba(220, 38, 38, 0.5); animation: shake 0.4s ease-in-out;
    }
    @keyframes shake {
      0%, 100% { transform: translateX(0); }
      25% { transform: translateX(-10px); }
      75% { transform: translateX(10px); }
    }
    .block-icon { font-size: 68px; margin-bottom: 10px; }
    .block-title { color: #dc2626; font-size: 30px; font-weight: 900; margin-bottom: 12px; text-transform: uppercase; }
    .block-reason-box {
      background: #fef2f2; border: 2px solid #f87171; color: #991b1b;
      padding: 15px; border-radius: 8px; font-size: 18px; font-weight: bold; margin: 15px 0;
    }
    .block-note { color: #334155; font-size: 15px; line-height: 1.6; margin-bottom: 20px; }

    /* Live Warning Toast (Jab face nahi dikhta) */
    #face-warning-banner {
      display: none; position: fixed; top: 58px; left: 50%; transform: translateX(-50%);
      background: #dc2626; color: #fff; padding: 12px 24px; border-radius: 6px;
      font-weight: bold; font-size: 15px; z-index: 9999; box-shadow: 0 4px 15px rgba(0,0,0,0.4);
    }
  </style>
</head>
<body>

  <!-- Header -->
  <div class="tcs-header">
    <div><strong>VETRI e-Learning</strong> | CBT Examination Portal</div>
    <div class="timer-pill">Time Left: <span id="timer">60:00</span></div>
  </div>

  <!-- Live Face Missing Warning Banner -->
  <div id="face-warning-banner">
    ⚠️ चेतावनी: कैमरे के सामने आपका चेहरा नहीं दिख रहा है! (<span id="no-face-sec">0</span> / 300 सेकंड के बाद परीक्षा BLOCK हो जाएगी)
  </div>

  <!-- STEP 1: MAHATVAPURNA NIRDESH -->
  <div id="instruction-screen">
    <div class="inst-banner">महत्वपूर्ण निर्देश (Important Instructions) — कृपया ध्यानपूर्वक पढ़ें</div>
    <ol class="inst-list">
      <li>परीक्षा की कुल अवधि <strong>60 मिनट</strong> है। दाईं ओर शीर्ष पर उल्टी गिनती (Timer) चलती रहेगी।</li>
      <li><strong>AI Live Proctoring चेतावनी:</strong> परीक्षा के दौरान वेबकैम (Webcam) चालू रखना अनिवार्य है।</li>
      <li>यदि परीक्षा के दौरान <strong>कैमरे के सामने मोबाइल फोन</strong> दिखाई देता है, या <strong>लगातार 5 मिनट तक आपका चेहरा नहीं दिखता है</strong>, तो आपकी परीक्षा तुरंत <strong>BLOCK (LOCK)</strong> कर दी जाएगी।</li>
      <li>प्रश्नों की स्थिति दाईं ओर <strong>Question Palette</strong> में निम्नलिखित रंगों से दिखेगी:</li>
    </ol>

    <table class="legend-table">
      <tr>
        <td><span class="badge b-not-visited">1</span> आप अभी तक प्रश्न पर नहीं गए हैं (Not Visited)।</td>
        <td><span class="badge b-not-answered">2</span> आपने प्रश्न का उत्तर नहीं दिया है (Not Answered)।</td>
      </tr>
      <tr>
        <td><span class="badge b-answered">3</span> आपने प्रश्न का उत्तर दे दिया है (Answered)।</td>
        <td><span class="badge b-marked">4</span> पुनर्विचार के लिए चिह्नित (Marked for Review)।</td>
      </tr>
    </table>

    <div class="decl-box">
      <label style="cursor:pointer;">
        <input type="checkbox" id="decl-check" onchange="document.getElementById('start-btn').disabled = !this.checked">
        <strong>घोषणा:</strong> मैंने सभी महत्वपूर्ण निर्देश और AI कैमरा निगरानी के नियम पढ़ लिए हैं। मैं परीक्षा शुरू करने के लिए सहमत हूँ।
      </label>
    </div>

    <button id="start-btn" class="btn-start" disabled onclick="startExamFlow()">I am ready to begin (परीक्षा शुरू करें)</button>
  </div>

  <!-- STEP 2: TCS iON CBT INTERFACE -->
  <div id="exam-screen">
    <div class="left-panel">
      <div class="q-topbar">
        <span id="q-title">Question No. 1</span>
        <span style="color:#16a34a;">Right: +1.00 | Wrong: 0.00</span>
      </div>
      <div class="q-area" id="q-body"></div>
      <div class="q-footer">
        <div>
          <button class="btn-review" onclick="markReview()">Mark for Review & Next</button>
          <button class="btn-clear" onclick="clearOpt()">Clear Response</button>
        </div>
        <button class="btn-save" onclick="saveNext()">Save & Next</button>
      </div>
    </div>

    <div class="right-panel">
      <div class="proctor-box">
        <video id="webcam" autoplay playsinline muted></video>
        <div class="cam-status" id="cam-status">🔄 AI Camera Loading...</div>
      </div>

      <div class="cand-info">
        <strong>${cand.name}</strong><br>
        <span style="color:#475569;">Reg No: ${cand.regNo}</span>
      </div>

      <div class="palette-stats">
        <div><span class="badge b-answered" id="st-ans">0</span> Answered</div>
        <div><span class="badge b-not-answered" id="st-notans">0</span> Not Answered</div>
        <div><span class="badge b-not-visited" id="st-notvis">0</span> Not Visited</div>
        <div><span class="badge b-marked" id="st-mark">0</span> Marked</div>
      </div>

      <div style="background:#0284c7; color:#fff; padding:6px 12px; font-size:13px; font-weight:bold;">Question Palette</div>
      <div class="palette-grid" id="palette-grid"></div>

      <div class="submit-wrap">
        <button class="btn-submit" onclick="manualSubmit()">Submit Exam</button>
      </div>
    </div>
  </div>

  <!-- BIG EXAM BLOCK WARNING POPUP -->
  <div id="block-modal">
    <div class="block-card">
      <div class="block-icon">🚫⚠️</div>
      <div class="block-title">EXAM BLOCKED (परीक्षा रद्द / लॉक)</div>
      <div class="block-reason-box" id="block-reason-text">
        अनुचित गतिविधि पाई गई है!
      </div>
      <p class="block-note">
        AI Proctoring नियमों के उल्लंघन के कारण आपका ऑनलाइन टेस्ट तुरंत प्रभाव से <strong>BLOCK</strong> कर दिया गया है और आपकी उत्तर पुस्तिका लॉक हो गई है।<br>
        पुनः परीक्षा देने के लिए केवल <strong>Master Admin</strong> ही आपका टेस्ट Reset कर सकते हैं।
      </p>
      <button onclick="window.location.href='/'" style="background:#dc2626; color:#fff; border:none; padding:12px 28px; font-size:16px; font-weight:bold; border-radius:6px; cursor:pointer;">
        डैशबोर्ड पर वापस जाएं
      </button>
    </div>
  </div>

  <script>
    const CAND_REG = "${cand.regNo}";
    const INITIAL_STATUS = "${cand.status}";

    // Sample Questions (Apne database se replace karein)
    const questions = [
      { text: "भारत का संविधान कब लागू हुआ था?", options: ["15 अगस्त 1947", "26 जनवरी 1950", "26 नवंबर 1949", "2 अक्टूबर 1950"], ans: 1 },
      { text: "उत्तर प्रदेश की राजधानी कहाँ है?", options: ["कानपुर", "प्रयागराज", "लखनऊ", "वाराणसी"], ans: 2 },
      { text: "कंप्यूटर का मस्तिष्क (Brain) किसे कहा जाता है?", options: ["RAM", "Hard Disk", "CPU", "Monitor"], ans: 2 },
      { text: "विश्व पर्यावरण दिवस कब मनाया जाता है?", options: ["5 जून", "22 अप्रैल", "16 सितंबर", "1 दिसंबर"], ans: 0 }
    ];

    let curIdx = 0;
    let qState = questions.map(() => ({ status: 'not_visited', selected: null }));
    let timeLeft = 60 * 60;
    let isExamBlocked = false;
    let aiModel = null;
    let noFaceSeconds = 0;
    let proctorInterval = null;

    // Agar pehle se LOCKED hai toh direct Block Popup dikhayein
    if (INITIAL_STATUS === "LOCKED") {
      triggerExamBlock("आपका टेस्ट पहले से LOCKED है। कृपया एडमिन से संपर्क करें।", false);
    }

    async function startExamFlow() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        document.getElementById('webcam').srcObject = stream;
      } catch (err) {
        alert("⚠️ परीक्षा शुरू करने के लिए Webcam (Camera) की अनुमति देना अनिवार्य है!");
        return;
      }

      document.getElementById('instruction-screen').style.display = 'none';
      document.getElementById('exam-screen').style.display = 'flex';
      renderQuestion(0);
      startExamTimer();
      initAIProctoring();
    }

    // AI Webcam Proctoring: Mobile Detection + 5 Min No-Face Detection
    async function initAIProctoring() {
      const statusEl = document.getElementById('cam-status');
      const video = document.getElementById('webcam');
      try {
        aiModel = await cocoSsd.load();
        statusEl.textContent = "🟢 AI Proctoring Active";
      } catch (e) {
        statusEl.textContent = "🟡 Camera Active";
      }

      // Har 1 second mein check karein
      proctorInterval = setInterval(async () => {
        if (isExamBlocked || !aiModel || video.readyState !== 4) return;

        const predictions = await aiModel.detect(video);
        let personFound = false;
        let mobileFound = false;

        predictions.forEach(pred => {
          if (pred.class === 'person' && pred.score > 0.45) personFound = true;
          if (pred.class === 'cell phone' && pred.score > 0.45) mobileFound = true;
        });

        // RULE 1: Camera ke samne Mobile dikhe toh turant Block
        if (mobileFound) {
          triggerExamBlock("चेतावनी: कैमरे के सामने मोबाइल फोन (Mobile Phone) पाया गया है!", true);
          return;
        }

        // RULE 2: 5 Minute (300 seconds) tak Face/Person na dikhe toh Block
        if (!personFound) {
          noFaceSeconds++;
          document.getElementById('face-warning-banner').style.display = 'block';
          document.getElementById('no-face-sec').textContent = noFaceSeconds;
          statusEl.style.color = "#f87171";
          statusEl.textContent = "⚠️ Face Not Visible (" + noFaceSeconds + "s / 300s)";

          if (noFaceSeconds >= 300) {
            triggerExamBlock("चेतावनी: लगातार 5 मिनट तक कैमरे के सामने आपका चेहरा नहीं दिखा!", true);
          }
        } else {
          noFaceSeconds = 0;
          document.getElementById('face-warning-banner').style.display = 'none';
          statusEl.style.color = "#4ade80";
          statusEl.textContent = "🟢 AI Monitoring: Face OK";
        }
      }, 1000);
    }

    async function triggerExamBlock(reason, saveToServer) {
      if (isExamBlocked) return;
      isExamBlocked = true;
      clearInterval(proctorInterval);

      document.getElementById('face-warning-banner').style.display = 'none';
      document.getElementById('block-reason-text').textContent = reason;
      document.getElementById('block-modal').style.display = 'flex';

      if (saveToServer) {
        const score = calculateScore();
        await fetch('/api/exam/finish', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ regNo: CAND_REG, score, status: 'LOCKED', reason })
        });
      }
    }

    function startExamTimer() {
      setInterval(() => {
        if (isExamBlocked) return;
        if (timeLeft <= 0) { manualSubmit(true); return; }
        timeLeft--;
        const m = String(Math.floor(timeLeft / 60)).padStart(2, '0');
        const s = String(timeLeft % 60).padStart(2, '0');
        document.getElementById('timer').textContent = m + ":" + s;
      }, 1000);
    }

    function renderQuestion(idx) {
      curIdx = idx;
      if (qState[idx].status === 'not_visited') qState[idx].status = 'not_answered';
      const q = questions[idx];
      document.getElementById('q-title').textContent = "Question No. " + (idx + 1);

      let html = '<p style="font-weight:bold; margin-bottom:18px;">' + q.text + '</p>';
      q.options.forEach((opt, i) => {
        const chk = qState[idx].selected === i ? 'checked' : '';
        html += '<label class="opt-label"><input type="radio" name="opt" ' + chk + ' onchange="qState[' + idx + '].selected=' + i + '"> ' + opt + '</label>';
      });
      document.getElementById('q-body').innerHTML = html;
      updatePalette();
    }

    function saveNext() {
      qState[curIdx].status = qState[curIdx].selected !== null ? 'answered' : 'not_answered';
      if (curIdx < questions.length - 1) renderQuestion(curIdx + 1);
      else updatePalette();
    }

    function markReview() {
      qState[curIdx].status = 'marked';
      if (curIdx < questions.length - 1) renderQuestion(curIdx + 1);
      else updatePalette();
    }

    function clearOpt() {
      qState[curIdx].selected = null;
      qState[curIdx].status = 'not_answered';
      renderQuestion(curIdx);
    }

    function updatePalette() {
      const grid = document.getElementById('palette-grid');
      grid.innerHTML = '';
      let a = 0, na = 0, nv = 0, m = 0;

      qState.forEach((st, i) => {
        const btn = document.createElement('button');
        btn.className = 'p-btn';
        btn.textContent = i + 1;
        if (st.status === 'answered') { btn.style.background = '#22c55e'; btn.style.color = '#fff'; a++; }
        else if (st.status === 'not_answered') { btn.style.background = '#ef4444'; btn.style.color = '#fff'; na++; }
        else if (st.status === 'marked') { btn.style.background = '#8b5cf6'; btn.style.color = '#fff'; btn.style.borderRadius = '50%'; m++; }
        else { nv++; }

        if (i === curIdx) btn.style.outline = '2px solid #000';
        btn.onclick = () => renderQuestion(i);
        grid.appendChild(btn);
      });

      document.getElementById('st-ans').textContent = a;
      document.getElementById('st-notans').textContent = na;
      document.getElementById('st-notvis').textContent = nv;
      document.getElementById('st-mark').textContent = m;
    }

    function calculateScore() {
      let score = 0;
      qState.forEach((st, i) => {
        if (st.selected === questions[i].ans) score += 1;
      });
      return score;
    }

    async function manualSubmit(auto = false) {
      if (!auto && !confirm('Kya aap exam submit karna chahte hain?')) return;
      isExamBlocked = true;
      const score = calculateScore();
      await fetch('/api/exam/finish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ regNo: CAND_REG, score, status: 'LOCKED', reason: 'Completed Successfully' })
      });
      alert('✅ Exam Submit Ho Gaya! Aapka Score: ' + score);
      window.location.href = '/admin';
    }
  </script>
</body>
</html>`;
}

async function sha512(str) {
  const buf = await crypto.subtle.digest('SHA-512', new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmacSha256(key, msg) {
  const enc = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, enc.encode(msg));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function ensureSchema(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_name TEXT NOT NULL,
      yojna TEXT NOT NULL,
      duration_min INTEGER DEFAULT 30,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `).run();
  try { await db.prepare('ALTER TABLE questions ADD COLUMN test_id INTEGER DEFAULT 0').run(); } catch (e) {}
  try { await db.prepare("ALTER TABLE candidates ADD COLUMN exam_answers TEXT DEFAULT '{}'").run(); } catch (e) {}
  try { await db.prepare('ALTER TABLE candidates ADD COLUMN exam_test_id INTEGER DEFAULT 0').run(); } catch (e) {}
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...cors }
      });

    const getSettingsMap = async (includeSecrets = false) => {
      const q = includeSecrets
        ? 'SELECT key, value FROM settings'
        : "SELECT key, value FROM settings WHERE key NOT IN ('admin_password','payu_salt','razorpay_key_secret')";
      const rows = await env.DB.prepare(q).all();
      const map = {};
      for (const r of rows.results) map[r.key] = r.value;
      return map;
    };

    const checkAdmin = async () => {
      const token = (request.headers.get('Authorization') || '').replace('Bearer ', '').trim();
      const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'").first();
      return token === (row ? row.value : 'admin123');
    };

    try {
      await ensureSchema(env.DB);

      if (url.pathname === '/api/payu/callback' && request.method === 'POST') {
        const formData = await request.formData();
        const status = formData.get('status'), txnid = formData.get('txnid'), amount = formData.get('amount');
        const productinfo = formData.get('productinfo'), firstname = formData.get('firstname'), email = formData.get('email');
        const postedHash = formData.get('hash'), reg_no = formData.get('udf1');
        const s = await getSettingsMap(true);
        const calcHash = await sha512(`${s.payu_salt}|${status}||||||||||${reg_no}|${email}|${firstname}|${productinfo}|${amount}|${txnid}|${s.payu_key}`);
        if (status === 'success' && calcHash === postedHash) {
          await env.DB.prepare("UPDATE candidates SET payment_status='PAID', payment_gateway='PayU Money', txnid=?, admit_card_issued=1 WHERE reg_no=?")
            .bind(txnid, reg_no).run();
          return Response.redirect(`${url.origin}/login.html?reg=${encodeURIComponent(reg_no)}&pay=success`, 302);
        }
        return Response.redirect(`${url.origin}/login.html?reg=${encodeURIComponent(reg_no)}&pay=failed`, 302);
      }

      if (!url.pathname.startsWith('/api/')) {
        const assetRes = await env.ASSETS.fetch(request);
        const newHeaders = new Headers(assetRes.headers);
        newHeaders.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        return new Response(assetRes.body, { status: assetRes.status, statusText: assetRes.statusText, headers: newHeaders });
      }

      const path = url.pathname.replace('/api/', '');
      const method = request.method;

      if (path === 'site-data' && method === 'GET') {
        const settings = await getSettingsMap(false);
        const notices = await env.DB.prepare('SELECT * FROM notices ORDER BY id DESC').all();
        const banners = await env.DB.prepare('SELECT * FROM banners ORDER BY id DESC').all();
        const pages = await env.DB.prepare('SELECT * FROM pages').all();
        return json({ settings, notices: notices.results, banners: banners.results, pages: pages.results });
      }

      if (path === 'register' && method === 'POST') {
        const d = await request.json();
        const s = await getSettingsMap(false);
        const countRow = await env.DB.prepare('SELECT COUNT(*) as cnt FROM candidates').first();
        const nextNum = parseInt(s.reg_start || '110', 10) + (countRow ? countRow.cnt : 0);
        const reg_no = `${s.reg_prefix || 'UP2026'}${String(nextNum).padStart(5, '0')}`;
        const fee_amount = parseInt(s[`fee_${(d.category || 'UR').toUpperCase()}`] || '950', 10);

        await env.DB.prepare(`
          INSERT INTO candidates (
            reg_no, post_name, full_name, father_name, mother_name, dob, gender, category,
            mobile, email, aadhaar, address, state, district, pincode,
            qualification, board_univ, passing_year, percentage, photo_url, sign_url, fee_amount
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
          reg_no, d.post_name || '', d.full_name, d.father_name, d.mother_name || '',
          d.dob, d.gender, d.category, d.mobile, d.email || '', d.aadhaar || '',
          d.address || '', d.state || '', d.district || '', d.pincode || '',
          d.qualification || '', d.board_univ || '', d.passing_year || '', d.percentage || '',
          d.photo_url || '', d.sign_url || '', fee_amount
        ).run();
        return json({ success: true, reg_no, fee_amount });
      }

      if (path === 'candidate/login' && method === 'POST') {
        const { reg_no, dob } = await request.json();
        const cand = await env.DB.prepare('SELECT * FROM candidates WHERE UPPER(reg_no) = UPPER(?) AND dob = ?')
          .bind((reg_no || '').trim(), (dob || '').trim()).first();
        if (!cand) return json({ success: false, error: 'रजिस्ट्रेशन नंबर या जन्मतिथि गलत है!' }, 401);

        const settings = await getSettingsMap(false);
        const postUpper = (cand.post_name || '').toUpperCase();
        let examGroup = postUpper;
        if (postUpper.includes('CLASS 9') || postUpper.includes('CLASS 10') || postUpper.includes('TABLATE') || postUpper.includes('TABLET')) {
          examGroup = 'VETRI TABLATE YOJNA (CLASS 9 & 10)';
        } else if (postUpper.includes('CLASS 11') || postUpper.includes('CLASS 12') || postUpper.includes('LAPTOP')) {
          examGroup = 'VETRI LAPTOP YOJNA (CLASS 11 & 12)';
        }

        const tests = await env.DB.prepare(
          'SELECT * FROM tests WHERE is_active = 1 AND (UPPER(yojna) = UPPER(?) OR UPPER(yojna) = UPPER(?) OR yojna = "ALL") ORDER BY id DESC'
        ).bind(examGroup, cand.post_name || '').all();

        let globalResultLive = false;
        if (settings.result_publish_at) {
          const pubTime = new Date(settings.result_publish_at).getTime();
          if (!isNaN(pubTime) && Date.now() >= pubTime) globalResultLive = true;
        }

        const allScored = await env.DB.prepare('SELECT id, exam_score FROM candidates ORDER BY exam_score DESC, id ASC').all();
        let rank = 1;
        for (let i = 0; i < allScored.results.length; i++) {
          if (i > 0 && Number(allScored.results[i].exam_score) < Number(allScored.results[i - 1].exam_score)) rank = i + 1;
          if (allScored.results[i].id === cand.id) break;
        }
        cand.rank = rank;
        cand.total_candidates = allScored.results.length;
        cand.effective_result_published = (cand.result_published === 1 || globalResultLive) ? 1 : 0;

        return json({ success: true, candidate: cand, settings, tests: tests.results });
      }

      // NEW: CANDIDATE RESULT + RANK + ALL ATTEMPTED QUESTIONS API
      if (path === 'candidate/result' && method === 'POST') {
        const { reg_no, dob } = await request.json();
        const cand = await env.DB.prepare('SELECT * FROM candidates WHERE UPPER(reg_no) = UPPER(?) AND dob = ?')
          .bind((reg_no || '').trim(), (dob || '').trim()).first();
        if (!cand) return json({ success: false, error: 'रजिस्ट्रेशन नंबर या जन्मतिथि गलत है!' }, 401);

        const settings = await getSettingsMap(false);
        let globalResultLive = false;
        if (settings.result_publish_at) {
          const pubTime = new Date(settings.result_publish_at).getTime();
          if (!isNaN(pubTime) && Date.now() >= pubTime) globalResultLive = true;
        }
        if (cand.result_published !== 1 && !globalResultLive) {
          const pubNote = settings.result_publish_at ? `परिणाम ${settings.result_publish_at.replace('T', ' ')} को जारी होगा।` : 'परिणाम अभी जारी नहीं हुआ है।';
          return json({ success: false, error: pubNote }, 403);
        }

        const allScored = await env.DB.prepare('SELECT id, exam_score FROM candidates ORDER BY exam_score DESC, id ASC').all();
        let rank = 1;
        for (let i = 0; i < allScored.results.length; i++) {
          if (i > 0 && Number(allScored.results[i].exam_score) < Number(allScored.results[i - 1].exam_score)) rank = i + 1;
          if (allScored.results[i].id === cand.id) break;
        }

        let answers = {};
        try { answers = JSON.parse(cand.exam_answers || '{}'); } catch (e) {}

        const qs = (cand.exam_test_id && Number(cand.exam_test_id) > 0)
          ? await env.DB.prepare('SELECT * FROM questions WHERE test_id = ? ORDER BY id ASC').bind(Number(cand.exam_test_id)).all()
          : await env.DB.prepare('SELECT * FROM questions ORDER BY id ASC').all();

        let correct = 0, wrong = 0, skipped = 0;
        const review = qs.results.map(q => {
          const user_ans = answers[q.id] || '';
          const status = !user_ans ? 'SKIPPED' : (user_ans === q.correct_opt ? 'CORRECT' : 'WRONG');
          if (status === 'CORRECT') correct++;
          else if (status === 'WRONG') wrong++;
          else skipped++;
          return {
            id: q.id,
            question_text: q.question_text,
            opt_a: q.opt_a, opt_b: q.opt_b, opt_c: q.opt_c, opt_d: q.opt_d,
            correct_opt: q.correct_opt,
            user_ans,
            marks: q.marks,
            negative_marks: q.negative_marks,
            status
          };
        });

        return json({
          success: true,
          candidate: {
            reg_no: cand.reg_no, full_name: cand.full_name, father_name: cand.father_name,
            post_name: cand.post_name, qualification: cand.qualification, category: cand.category,
            exam_status: cand.exam_status, exam_score: cand.exam_score,
            rank, total_candidates: allScored.results.length
          },
          summary: { total: review.length, correct, wrong, skipped },
          review,
          settings: { site_title_hi: settings.site_title_hi, logo_url: settings.logo_url }
        });
      }

      if (path === 'candidate/submit-utr' && method === 'POST') {
        const { reg_no, dob, txnid } = await request.json();
        if (!reg_no || !dob || !txnid) return json({ error: 'अधूरा विवरण!' }, 400);
        await env.DB.prepare("UPDATE candidates SET txnid = ?, payment_gateway = 'QR / Bank Transfer' WHERE UPPER(reg_no) = UPPER(?) AND dob = ?")
          .bind(txnid.trim(), reg_no.trim(), dob.trim()).run();
        return json({ success: true });
      }

      if (path === 'payu/init' && method === 'POST') {
        const { reg_no } = await request.json();
        const cand = await env.DB.prepare('SELECT * FROM candidates WHERE reg_no = ?').bind(reg_no).first();
        if (!cand) return json({ error: 'Candidate not found' }, 404);
        const s = await getSettingsMap(true);
        if (!s.payu_key || !s.payu_salt) return json({ error: 'Admin ने PayU API Keys सेट नहीं की हैं।' }, 400);
        const txnid = 'TXN' + Date.now(), amount = Number(cand.fee_amount).toFixed(2);
        const productinfo = 'ApplicationFee', firstname = cand.full_name.split(' ')[0], email = cand.email || 'candidate@vetrielearning.in';
        const hash = await sha512(`${s.payu_key}|${txnid}|${amount}|${productinfo}|${firstname}|${email}|${cand.reg_no}||||||||||${s.payu_salt}`);
        return json({ key: s.payu_key, txnid, amount, productinfo, firstname, email, phone: cand.mobile, udf1: cand.reg_no, surl: `${url.origin}/api/payu/callback`, furl: `${url.origin}/api/payu/callback`, hash });
      }

      if (path === 'razorpay/order' && method === 'POST') {
        const { reg_no } = await request.json();
        const cand = await env.DB.prepare('SELECT * FROM candidates WHERE reg_no = ?').bind(reg_no).first();
        if (!cand) return json({ error: 'Candidate not found' }, 404);
        const s = await getSettingsMap(true);
        if (!s.razorpay_key_id || !s.razorpay_key_secret) return json({ error: 'Admin ने Razorpay API Keys सेट नहीं की हैं।' }, 400);
        const auth = btoa(`${s.razorpay_key_id}:${s.razorpay_key_secret}`);
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST', headers: { 'Authorization': `Basic ${auth}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ amount: cand.fee_amount * 100, currency: 'INR', receipt: cand.reg_no })
        });
        const order = await rzpRes.json();
        if (!rzpRes.ok) return json({ error: order.error?.description || 'Razorpay Order Error' }, 400);
        return json({ key_id: s.razorpay_key_id, order_id: order.id, amount: order.amount, candidate: cand });
      }

      if (path === 'razorpay/verify' && method === 'POST') {
        const { reg_no, razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();
        const s = await getSettingsMap(true);
        const expectedSig = await hmacSha256(s.razorpay_key_secret, `${razorpay_order_id}|${razorpay_payment_id}`);
        if (expectedSig !== razorpay_signature) return json({ success: false, error: 'Signature Verification Failed' }, 400);
        await env.DB.prepare("UPDATE candidates SET payment_status='PAID', payment_gateway='Razorpay', txnid=?, admit_card_issued=1 WHERE reg_no=?")
          .bind(razorpay_payment_id, reg_no).run();
        return json({ success: true });
      }

      if (path === 'exam/start' && method === 'POST') {
        const { reg_no, dob, test_id } = await request.json();
        const cand = await env.DB.prepare('SELECT * FROM candidates WHERE UPPER(reg_no)=UPPER(?) AND dob=?').bind(reg_no, dob).first();
        if (!cand) return json({ error: 'अमान्य लॉगिन विवरण!' }, 401);
        if (!cand.exam_allowed) return json({ error: 'Admin द्वारा आपकी परीक्षा रोकी गई है (Not Allowed)।' }, 403);
        if (cand.exam_status === 'COMPLETED' || cand.exam_status === 'LOCKED') {
          return json({ error: `आपकी परीक्षा पहले ही ${cand.exam_status} हो चुकी है।` }, 403);
        }
        const s = await getSettingsMap(false);
        let qs, duration = parseInt(s.exam_duration_min || '30', 10), exam_title = s.exam_title || 'AI Proctored CBT';
        if (test_id && Number(test_id) > 0) {
          const testRow = await env.DB.prepare('SELECT * FROM tests WHERE id = ?').bind(Number(test_id)).first();
          if (testRow) { exam_title = testRow.test_name; duration = testRow.duration_min || duration; }
          qs = await env.DB.prepare('SELECT id, question_text, opt_a, opt_b, opt_c, opt_d, marks, negative_marks FROM questions WHERE test_id = ?').bind(Number(test_id)).all();
        } else {
          qs = await env.DB.prepare('SELECT id, question_text, opt_a, opt_b, opt_c, opt_d, marks, negative_marks FROM questions').all();
        }
        return json({ candidate: cand, questions: qs.results, duration, exam_title });
      }

      if (path === 'exam/submit' && method === 'POST') {
        const { reg_no, answers, status, test_id } = await request.json();
        const qs = (test_id && Number(test_id) > 0)
          ? await env.DB.prepare('SELECT id, correct_opt, marks, negative_marks FROM questions WHERE test_id = ?').bind(Number(test_id)).all()
          : await env.DB.prepare('SELECT id, correct_opt, marks, negative_marks FROM questions').all();
        let score = 0;
        for (const q of qs.results) {
          const ans = (answers || {})[q.id];
          if (ans) { if (ans === q.correct_opt) score += Number(q.marks); else score -= Number(q.negative_marks); }
        }
        await env.DB.prepare('UPDATE candidates SET exam_status=?, exam_score=?, exam_answers=?, exam_test_id=? WHERE reg_no=?')
          .bind(status || 'COMPLETED', score, JSON.stringify(answers || {}), Number(test_id || 0), reg_no).run();
        return json({ success: true, score });
      }

      if (path === 'login' && method === 'POST') {
        const { password } = await request.json();
        const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'admin_password'").first();
        const validPass = row ? row.value : 'admin123';
        if (password === validPass) return json({ success: true, token: validPass });
        return json({ success: false, error: 'गलत पासवर्ड!' }, 401);
      }

      if (!(await checkAdmin())) return json({ error: 'Unauthorized' }, 401);

      if (path === 'admin/full-data' && method === 'GET') {
        const settings = await getSettingsMap(true);
        const notices = await env.DB.prepare('SELECT * FROM notices ORDER BY id DESC').all();
        const banners = await env.DB.prepare('SELECT * FROM banners ORDER BY id DESC').all();
        const pages = await env.DB.prepare('SELECT * FROM pages').all();
        const candidates = await env.DB.prepare('SELECT * FROM candidates ORDER BY id DESC').all();
        const tests = await env.DB.prepare('SELECT * FROM tests ORDER BY id DESC').all();
        const questions = await env.DB.prepare('SELECT * FROM questions ORDER BY id DESC').all();
        return json({ settings, notices: notices.results, banners: banners.results, pages: pages.results, candidates: candidates.results, tests: tests.results, questions: questions.results });
      }

      if (path === 'settings' && method === 'POST') {
        const body = await request.json();
        const stmt = env.DB.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)');
        const batch = Object.entries(body).filter(([k, v]) => v !== undefined && !(k === 'admin_password' && String(v).trim() === '')).map(([k, v]) => stmt.bind(k, String(v)));
        if (batch.length > 0) await env.DB.batch(batch);
        return json({ success: true });
      }

      if (path === 'admin/result/bulk-publish' && method === 'POST') {
        const { value } = await request.json();
        await env.DB.prepare('UPDATE candidates SET result_published = ?').bind(value ? 1 : 0).run();
        return json({ success: true });
      }

      if (path === 'admin/tests' && method === 'POST') {
        const { test_name, yojna, duration_min } = await request.json();
        const res = await env.DB.prepare('INSERT INTO tests (test_name, yojna, duration_min) VALUES (?, ?, ?)').bind(test_name.trim(), yojna, Number(duration_min || 30)).run();
        return json({ success: true, id: res.meta?.last_row_id });
      }
      if (path === 'admin/tests/update' && method === 'POST') {
        const { id, test_name, yojna, duration_min } = await request.json();
        await env.DB.prepare('UPDATE tests SET test_name = ?, yojna = ?, duration_min = ? WHERE id = ?').bind(test_name.trim(), yojna, Number(duration_min || 30), id).run();
        return json({ success: true });
      }
      if (path.startsWith('admin/tests/') && method === 'DELETE') {
        const tid = Number(path.split('/')[2]);
        await env.DB.prepare('DELETE FROM questions WHERE test_id = ?').bind(tid).run();
        await env.DB.prepare('DELETE FROM tests WHERE id = ?').bind(tid).run();
        return json({ success: true });
      }

      if (path === 'admin/questions/bulk' && method === 'POST') {
        const { test_id, questions } = await request.json();
        if (!Array.isArray(questions) || !questions.length) return json({ error: 'कोई वैध प्रश्न नहीं मिला।' }, 400);
        const stmt = env.DB.prepare('INSERT INTO questions (test_id, question_text, opt_a, opt_b, opt_c, opt_d, correct_opt, marks, negative_marks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
        const batch = questions.map(q => stmt.bind(Number(test_id || 0), q.question_text, q.opt_a || '', q.opt_b || '', q.opt_c || '', q.opt_d || '', (q.correct_opt || 'A').toUpperCase(), Number(q.marks ?? 2), Number(q.negative_marks ?? 0.5)));
        await env.DB.batch(batch);
        return json({ success: true, count: batch.length });
      }

      if (path === 'admin/questions' && method === 'POST') {
        const q = await request.json();
        await env.DB.prepare('INSERT INTO questions (test_id, question_text, opt_a, opt_b, opt_c, opt_d, correct_opt, marks, negative_marks) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(Number(q.test_id || 0), q.question_text, q.opt_a, q.opt_b, q.opt_c, q.opt_d, q.correct_opt, q.marks || 2, q.negative_marks || 0.5).run();
        return json({ success: true });
      }

      if (path === 'admin/questions/update' && method === 'POST') {
        const q = await request.json();
        await env.DB.prepare('UPDATE questions SET test_id = ?, question_text = ?, opt_a = ?, opt_b = ?, opt_c = ?, opt_d = ?, correct_opt = ?, marks = ?, negative_marks = ? WHERE id = ?')
          .bind(Number(q.test_id || 0), q.question_text, q.opt_a || '', q.opt_b || '', q.opt_c || '', q.opt_d || '', (q.correct_opt || 'A').toUpperCase(), Number(q.marks ?? 2), Number(q.negative_marks ?? 0.5), Number(q.id)).run();
        return json({ success: true });
      }

      if (path.startsWith('admin/questions/') && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM questions WHERE id = ?').bind(path.split('/')[2]).run();
        return json({ success: true });
      }

      if (path === 'notices' && method === 'POST') {
        const { category, title, link, notice_date, is_new } = await request.json();
        await env.DB.prepare('INSERT INTO notices (category, title, link, notice_date, is_new) VALUES (?, ?, ?, ?, ?)').bind(category || 'notice', title, link || '#', notice_date || '', is_new ? 1 : 0).run();
        return json({ success: true });
      }
      if (path.startsWith('notices/') && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM notices WHERE id = ?').bind(path.split('/')[1]).run();
        return json({ success: true });
      }

      if (path === 'banners' && method === 'POST') {
        const { image_url, caption } = await request.json();
        await env.DB.prepare('INSERT INTO banners (image_url, caption) VALUES (?, ?)').bind(image_url, caption || '').run();
        return json({ success: true });
      }
      if (path.startsWith('banners/') && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM banners WHERE id = ?').bind(path.split('/')[1]).run();
        return json({ success: true });
      }

      if (path === 'pages' && method === 'POST') {
        const { slug, title, content } = await request.json();
        await env.DB.prepare('INSERT OR REPLACE INTO pages (slug, title, content) VALUES (?, ?, ?)').bind(slug, title, content).run();
        return json({ success: true });
      }

      if (path === 'admin/candidate/update' && method === 'POST') {
        const { id, field, value } = await request.json();
        const allowed = ['payment_status', 'admit_card_issued', 'exam_allowed', 'result_published', 'exam_status', 'exam_score'];
        if (!allowed.includes(field)) return json({ error: 'Invalid field' }, 400);
        await env.DB.prepare(`UPDATE candidates SET ${field} = ? WHERE id = ?`).bind(value, id).run();
        return json({ success: true });
      }

      if (path === 'admin/candidate/edit' && method === 'POST') {
        const c = await request.json();
        if (!c.id) return json({ error: 'Candidate ID आवश्यक है।' }, 400);
        await env.DB.prepare(`
          UPDATE candidates SET post_name=?, full_name=?, father_name=?, mother_name=?, dob=?, gender=?, category=?, mobile=?, email=?, aadhaar=?, address=?, state=?, district=?, pincode=?, qualification=?, board_univ=?, fee_amount=?, payment_status=?, txnid=?, exam_status=?, exam_score=?, result_published=? WHERE id=?
        `).bind(
          c.post_name || '', c.full_name || '', c.father_name || '', c.mother_name || '', c.dob || '', c.gender || 'Male', c.category || 'UR', c.mobile || '', c.email || '', c.aadhaar || '', c.address || '', c.state || 'उत्तर प्रदेश', c.district || '', c.pincode || '', c.qualification || '', c.board_univ || '', Number(c.fee_amount ?? 0), c.payment_status || 'PENDING', c.txnid || '', c.exam_status || 'PENDING', Number(c.exam_score ?? 0), Number(c.result_published ?? 0), c.id
        ).run();
        return json({ success: true });
      }

      if (path.startsWith('admin/candidate/') && method === 'DELETE') {
        await env.DB.prepare('DELETE FROM candidates WHERE id = ?').bind(path.split('/')[2]).run();
        return json({ success: true });
      }

      return json({ error: 'Route not found' }, 404);
    } catch (err) {
      return json({ error: err.message }, 500);
    }
  }
};

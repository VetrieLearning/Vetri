DROP TABLE IF EXISTS settings;
CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT
);

DROP TABLE IF EXISTS notices;
CREATE TABLE notices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT DEFAULT 'notice', -- 'notice', 'advertisement', 'result', 'admit_card'
    title TEXT NOT NULL,
    link TEXT DEFAULT '#',
    notice_date TEXT,
    is_new INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

DROP TABLE IF EXISTS banners;
CREATE TABLE banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    image_url TEXT NOT NULL,
    caption TEXT
);

DROP TABLE IF EXISTS pages;
CREATE TABLE pages (
    slug TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    content TEXT NOT NULL
);

-- Default Site Settings
INSERT INTO settings (key, value) VALUES 
('site_title_hi', 'वेट्री शिक्षा सेवा चयन आयोग'),
('site_title_en', 'VETRIE EDUCATION SERVICE SELECTION COMMISSION'),
('site_subtitle', 'उत्तर प्रदेश शासन के अधीन स्वायत्तशासी संस्था (Autonomous Body)'),
('logo_url', 'https://upload.wikimedia.org/wikipedia/commons/5/55/Emblem_of_India.svg'),
('right_logo_url', 'https://upload.wikimedia.org/wikipedia/commons/f/fa/Seal_of_Uttar_Pradesh.svg'),
('ticker_text', 'महत्वपूर्ण सूचना: वर्ष 2026-27 की आगामी भर्ती परीक्षाओं का कैलेंडर जारी कर दिया गया है। | ऑनलाइन आवेदन करने से पूर्व विज्ञापन ध्यानपूर्वक पढ़ें।'),
('official_name', 'प्रो. के. एस. वर्मा'),
('official_designation', 'अध्यक्ष (Chairman), चयन आयोग'),
('official_photo', 'https://cdn-icons-png.flaticon.com/512/3135/3135715.png'),
('official_message', 'आयोग पारदर्शी, निष्पक्ष एवं समयबद्ध चयन प्रक्रिया के लिए पूर्णतः प्रतिबद्ध है।'),
('helpline', '0532-2466851, +91-9520063490'),
('email', 'info@vetrielearning.in'),
('address', 'एलनगंज, प्रयागराज, उत्तर प्रदेश - 211002'),
('footer_text', '© 2026 वेट्री शिक्षा सेवा चयन आयोग (VetrieLearning). सर्वाधिकार सुरक्षित।'),
('admin_password', 'admin123');

-- Default Sample Notices
INSERT INTO notices (category, title, link, notice_date, is_new) VALUES
('notice', 'विज्ञापन संख्या 01/2026 के अंतर्गत लिखित परीक्षा तिथि के संबंध में आवश्यक सूचना।', '#', '16-12-2026', 1),
('advertisement', 'सहायक आचार्य एवं प्रवक्ता भर्ती परीक्षा 2026 हेतु विस्तृत विज्ञापन (Advertisement)।', '#', '12-12-2026', 1),
('admit_card', 'प्रारंभिक पात्रता परीक्षा 2026 के प्रवेश पत्र (Admit Card) डाउनलोड करने हेतु लिंक।', '#', '10-12-2026', 1),
('result', 'विज्ञापन संख्या 04/2025 का अंतिम चयन परिणाम (Final Result) घोषित।', '#', '05-12-2026', 0);

-- Default Banner
INSERT INTO banners (image_url, caption) VALUES
('https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1350&q=80', 'पारदर्शी एवं निष्पक्ष चयन प्रक्रिया - वेट्री शिक्षा सेवा चयन आयोग'),
('https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1350&q=80', 'ऑनलाइन आवेदन एवं परीक्षा पोर्टल में आपका स्वागत है');

-- Default Dynamic Pages
INSERT INTO pages (slug, title, content) VALUES
('about', 'आयोग का परिचय (About Us)', '<p>वेट्री शिक्षा सेवा चयन आयोग का गठन योग्य एवं प्रतिभाशाली अभ्यर्थियों के पारदर्शी चयन हेतु किया गया है। आयोग द्वारा समस्त परीक्षाएं आधुनिक तकनीक एवं निष्पक्ष प्रणाली के माध्यम से संपादित कराई जाती हैं।</p>'),
('calendar', 'परीक्षा कैलेंडर 2026-27 (Exam Calendar)', '<p>1. प्रारंभिक पात्रता परीक्षा: 15 अप्रैल 2027<br>2. मुख्य लिखित परीक्षा: जून 2027<br>3. साक्षात्कार एवं अभिलेख सत्यापन: अगस्त 2027</p>'),
('syllabus', 'पाठ्यक्रम (Syllabus)', '<p>सभी पदों के लिए विस्तृत पाठ्यक्रम आधिकारिक विज्ञापन के परिशिष्ट-1 में उपलब्ध है। सामान्य अध्ययन एवं संबंधित विषय से प्रश्न पूछे जाएंगे।</p>'),
('contact', 'संपर्क सूत्र (Contact Us)', '<p><strong>कार्यालय पता:</strong> एलनगंज, प्रयागराज, उत्तर प्रदेश - 211002<br><strong>हेल्पलाइन:</strong> +91-9520063490<br><strong>ईमेल:</strong> info@vetrielearning.in</p>');

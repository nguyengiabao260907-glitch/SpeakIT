// ===== Lấy các thẻ =====
let lastReply = '';

function speak(text) {
  speechSynthesis.cancel(); // dừng câu đang nói dở (nếu có)
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US';
  utterance.rate = 0.9; // nói chậm lại một chút cho dễ nghe
  speechSynthesis.speak(utterance);
}

let API_KEY = localStorage.getItem("GEMINI_KEY");
if (!API_KEY) {
  API_KEY = prompt("Dán Gemini API key vào đây:");
  if (API_KEY) localStorage.setItem("GEMINI_KEY", API_KEY);
}
const micBtn = document.getElementById('micBtn');
const sts = document.getElementById('status');
const inter = document.getElementById('inter');
const pro = document.getElementById('pro');
const meet = document.getElementById('meet');

// ===== Nhận diện giọng nói =====
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const recognition = new SpeechRecognition();
// Gọi Gemini, trả về object {reply, errors, better}
// Gọi Gemini, lỗi quá tải thì tự thử lại tối đa 3 lần
async function askGemini(text) {
  const scenario = document.querySelector('.selected').dataset.scenario;

  const scenarioPrompts = {
    interview: 'You are an interviewer at a software company. Interview the candidate for a junior developer job.',
    project: 'You are a classmate listening to a student presenting their IT project.',
    meeting: 'You are a teammate in a team meeting about a software project.'
  };

  const prompt = 'You are a friendly English speaking partner for an IT student. '
    + 'Scenario: ' + scenarioPrompts[scenario] + ' '
    + 'The student said: "' + text + '" '
    + 'Reply in JSON only: {"reply": "your natural reply in English", '
    + '"errors": ["grammar or vocabulary mistakes in what the student said"], '
    + '"better": "a better, more natural version of what the student said"}';

  for (let attempt = 1; attempt <= 3; attempt++) {
    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer ' + GROQ_API_KEY
  },
  body: JSON.stringify({
    model: 'openai/gpt-oss-20b',
    messages: [{ role: 'user', content: prompt }],
    response_format: { type: 'json_object' }
  })
});

const data = await response.json();
if (data.error) throw new Error(data.error.message);
let raw = data.choices[0].message.content; // khác Gemini: lấy từ choices[0].message.content
raw = raw.replace(/```json/g, '').replace(/```/g, '').trim();
return JSON.parse(raw);
  }
}

recognition.lang = 'vi-VN';        // nghe tiếng Anh
recognition.continuous = true;     // nghe liên tục tới khi bấm dừng
recognition.interimResults = true; // hiện chữ tạm trong lúc đang nói

// Có kết quả nói -> hiện vào ô transcript
recognition.onresult = function(event) {
  let text = '';
  for (let i = 0; i < event.results.length; i++) {
    text += event.results[i][0].transcript;
  }
  document.getElementById('transcript').textContent = text;
};

// Bắt đầu nghe thật sự -> đổi giao diện sang đang thu
recognition.onstart = function() {
  isListening = true;
  sts.textContent = 'Đang nghe...';
  micBtn.textContent = '⏹️';
  micBtn.classList.add('recording');
};

// Dừng nghe (do bấm dừng hay Chrome tự ngắt) -> trả về như cũ
recognition.onend = async function() {
  isListening = false;
  sts.textContent = 'Bấm mic rồi nói tiếng Anh nhé';
  micBtn.textContent = '🎤';
  micBtn.classList.remove('recording');

  const text = document.getElementById('transcript').textContent.trim();
  if (!text) return; // không nói gì thì thôi

  const feedbackBox = document.getElementById('feedback');
  feedbackBox.textContent = 'AI đang nghĩ...';
  try {
    const result = await askGemini(text);
    feedbackBox.innerHTML =
      '<p><b>AI:</b> ' + result.reply + '</p>' +
      '<p><b>Lỗi sai:</b> ' + (result.errors.join('; ') || 'Không có') + '</p>' +
      '<p><b>Nói hay hơn:</b> ' + result.better + '</p>';
      speak(result.reply);
  } catch (err) {
    feedbackBox.textContent = 'Lỗi: ' + err.message;
  }
};


// Lỗi mic -> báo ra dòng trạng thái
recognition.onerror = function(event) {
  sts.textContent = 'Lỗi mic: ' + event.error;
};

// ===== Nút mic: đang nghe thì dừng, chưa nghe thì bắt đầu =====
let isListening = false;

micBtn.addEventListener('click', function() {
  if (isListening) {
    recognition.stop();
  } else {
    recognition.start();
  }
});

// ===== Nút chọn tình huống: lúc nào cũng chỉ 1 nút được chọn =====
const scenarioBtns = [inter, pro, meet];
scenarioBtns.forEach(function(btn) {
  btn.addEventListener('click', function() {
    scenarioBtns.forEach(function(b) { b.classList.remove('selected'); });
    btn.classList.add('selected');
  });
});
document.getElementById('listenBtn').addEventListener('click', function() {
  if (lastReply) speak(lastReply);
});



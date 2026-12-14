const API_URL = "https://croprecomendation-backend.onrender.com";

const startVoiceBtn = document.getElementById("startVoiceBtn");
const stopVoiceBtn = document.getElementById("stopVoiceBtn");
const startVoiceLabel = document.getElementById("startVoiceLabel");
const assistantPrompt = document.getElementById("assistantPrompt");
const voiceStatusTitle = document.getElementById("voiceStatusTitle");
const voiceIndicator = document.getElementById("voiceIndicator");
const speakGuideBtn = document.getElementById("speakGuideBtn");

const cityInput = document.getElementById("cityInput");
const fetchWeatherBtn = document.getElementById("fetchWeatherBtn");
const cropForm = document.getElementById("cropForm");

const emptyGuideState = document.getElementById("emptyGuideState");
const guideResultContent = document.getElementById("guideResultContent");
const cropResult = document.getElementById("cropResult");
const confidenceScore = document.getElementById("confidenceScore");

let currentLang = localStorage.getItem("harvestiq_home_lang") || "en";
if (currentLang !== "en" && currentLang !== "bn") currentLang = "en";

let isVoiceRunning = false;
let activeRecognition = null;
let spokenGuideSummary = "";

const TEXTS = {
  en: {
    logoSub: "AI Powered",
    navHome: "Home",
    navFeatures: "Features",
    navCrop: "Crop & Harvest",
    navInsights: "Insights",
    navGuides: "Guides",
    statusLive: "Live",
    navModels: "Models",
    heroTagline: "VOICE CROP & HARVEST ASSISTANT",
    heroTitle: "Smart Crop Selection &amp; <span>Complete Harvest Guide</span>",
    heroDesc: "Speak your soil nutrients and weather parameters in English or Bengali—HarvestIQ predicts the best crop and guides you step-by-step on cultivation and harvesting.",
    voiceReady: "Voice Assistant Ready",
    voiceListening: "Listening to your voice...",
    voiceDefaultPrompt: 'Click "Start Voice Input" and speak each value when asked, or fill the form directly.',
    startVoice: "Start Voice Input",
    formTitle: "Soil & Climate Inputs",
    formSub: "Auto-fetch city climate or speak/type each parameter",
    autoWeather: "Auto-Fill",
    lblN: "Nitrogen (N)",
    lblP: "Phosphorus (P)",
    lblK: "Potassium (K)",
    lblTemp: "Temperature (°C)",
    lblHum: "Humidity (%)",
    lblPh: "Soil pH",
    lblRain: "Rainfall (mm)",
    predictBtn: "Recommend Crop & Harvest Guide",
    emptyTitle: "Ready for Crop & Harvest Guidance",
    emptyDesc: "Enter or speak your field values to see the best-suited crop, optimal season, irrigation & fertilizer plan, and harvesting steps.",
    bestCropLabel: "Best Recommended Crop",
    speakGuide: "Listen Guide",
    gSeason: "Best Season",
    gDuration: "Crop Duration",
    gWater: "Irrigation & Water",
    gFert: "Fertilizer Plan",
    gHarvest: "How to Harvest for Maximum Yield",
    linkDisease: "Disease Detection",
    linkFert: "Fertilizer Tool",
    linkGuides: "Farming Guides",
    askCity: "Say your city name to auto-fill weather, or say skip.",
    askN: "Please tell me the Nitrogen value.",
    askP: "Please tell me the Phosphorus value.",
    askK: "Please tell me the Potassium value.",
    askTemp: "What is the temperature in Celsius?",
    askHum: "What is the humidity percentage?",
    askPh: "What is the soil pH level?",
    askRain: "What is the rainfall in millimeters?",
    retryNum: "Please say a clear number again.",
    analyzing: "Predicting your best crop and preparing the harvest guide."
  },
  bn: {
    logoSub: "এআই চালিত",
    navHome: "হোম",
    navFeatures: "বৈশিষ্ট্য",
    navCrop: "ফসল ও কাটার গাইড",
    navInsights: "তথ্যচিত্র",
    navGuides: "গাইড",
    statusLive: "লাইভ",
    navModels: "মডেলসমূহ",
    heroTagline: "ভয়েস ফসল ও কাটার সহায়ক",
    heroTitle: "সেরা ফসল নির্বাচন ও <span>সম্পূর্ণ কাটার গাইড</span>",
    heroDesc: "ইংরেজি বা বাংলায় মাটির পুষ্টি ও আবহাওয়ার মান বলুন—হার্ভেস্ট আইকিউ সেরা ফসল নির্ণয় করে চাষ ও কাটার সম্পূর্ণ নির্দেশনা দেবে।",
    voiceReady: "ভয়েস অ্যাসিস্ট্যান্ট প্রস্তুত",
    voiceListening: "আপনার কথা শোনা হচ্ছে...",
    voiceDefaultPrompt: '"ভয়েস ইনপুট শুরু করুন" চাপুন এবং প্রতিটি প্রশ্নের উত্তর বলুন, অথবা ফর্ম পূরণ করুন।',
    startVoice: "ভয়েস ইনপুট শুরু করুন",
    formTitle: "মাটি ও আবহাওয়ার তথ্য",
    formSub: "শহরের আবহাওয়া অটো-ফিল করুন অথবা প্রতিটি মান বলুন বা লিখুন",
    autoWeather: "অটো-ফিল",
    lblN: "নাইট্রোজেন (N)",
    lblP: "ফসফরাস (P)",
    lblK: "পটাশিয়াম (K)",
    lblTemp: "তাপমাত্রা (°C)",
    lblHum: "আর্দ্রতা (%)",
    lblPh: "মাটির pH",
    lblRain: "বৃষ্টিপাত (mm)",
    predictBtn: "ফসল ও কাটার গাইড দেখুন",
    emptyTitle: "ফসল ও কাটার নির্দেশনার অপেক্ষায়",
    emptyDesc: "ভয়েস বা ফর্মের মাধ্যমে মান দিন—সেরা ফসল, মৌসুম, সেচ ও সার পরিকল্পনা এবং ফসল কাটার নিয়ম এখানে দেখা যাবে।",
    bestCropLabel: "সেরা প্রস্তাবিত ফসল",
    speakGuide: "গাইড শুনুন",
    gSeason: "চাষের মৌসুম",
    gDuration: "সময়কাল",
    gWater: "জলসেচ ও পানি",
    gFert: "সার পরিকল্পনা",
    gHarvest: "সর্বোচ্চ ফলনের জন্য কীভাবে ফসল কাটবেন",
    linkDisease: "রোগ শনাক্তকরণ",
    linkFert: "সার টুল",
    linkGuides: "চাষাবাদ গাইড",
    askCity: "আবহাওয়া নিতে শহরের নাম বলুন, অথবা স্কিপ বলুন।",
    askN: "মাটিতে নাইট্রোজেনের পরিমাণ বলুন।",
    askP: "মাটিতে ফসফরাসের পরিমাণ বলুন।",
    askK: "মাটিতে পটাশিয়ামের পরিমাণ বলুন।",
    askTemp: "তাপমাত্রা কত ডিগ্রি সেলসিয়াস?",
    askHum: "বাতাসের আর্দ্রতা কত শতাংশ?",
    askPh: "মাটির পিএইচ মান কত বলুন।",
    askRain: "বৃষ্টিপাত কত মিলিমিটার?",
    retryNum: "দয়া করে স্পষ্ট করে একটি সংখ্যা বলুন।",
    analyzing: "আপনার জমির সেরা ফসল নির্ণয় করে কাটার গাইড তৈরি করা হচ্ছে।"
  }
};

function dict() {
  return TEXTS[currentLang] || TEXTS.en;
}

window.setLanguage = function (lang) {
  currentLang = lang === "bn" ? "bn" : "en";
  localStorage.setItem("harvestiq_home_lang", currentLang);
  document.documentElement.lang = currentLang;

  const d = dict();
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (d[key]) el.textContent = d[key];
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const key = el.getAttribute("data-i18n-html");
    if (d[key]) el.innerHTML = d[key];
  });
  document.querySelectorAll(".lang-pill-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-lang") === currentLang);
  });
};

window.setLanguage(currentLang);

function extractNumber(raw) {
  const bnMap = "০১২৩৪৫৬৭৮৯";
  const cleaned = raw.replace(/[০-৯]/g, (c) => String(bnMap.indexOf(c)));
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  return match ? parseFloat(match[0]) : null;
}

function speakText(text) {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    window.speechSynthesis.cancel();
    assistantPrompt.textContent = text;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = currentLang === "bn" ? "bn-IN" : "en-IN";
    u.rate = 0.96;
    u.onend = resolve;
    u.onerror = resolve;
    window.speechSynthesis.speak(u);
  });
}

function listenOnce() {
  return new Promise((resolve) => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert("Speech Recognition requires Google Chrome or Microsoft Edge.");
      resolve("");
      return;
    }
    activeRecognition = new SR();
    activeRecognition.lang = currentLang === "bn" ? "bn-IN" : "en-IN";
    activeRecognition.interimResults = false;
    voiceIndicator.classList.add("listening");
    voiceStatusTitle.textContent = dict().voiceListening;

    activeRecognition.onresult = (e) => {
      const heard = e.results[0][0].transcript;
      assistantPrompt.textContent = `"${heard}"`;
      resolve(heard);
    };
    activeRecognition.onerror = () => resolve("");
    activeRecognition.onend = () => {
      voiceIndicator.classList.remove("listening");
      voiceStatusTitle.textContent = dict().voiceReady;
    };
    activeRecognition.start();
  });
}

function highlightGroup(fieldId) {
  document.querySelectorAll(".input-field").forEach((g) => g.classList.remove("active-voice"));
  if (fieldId) {
    const el = document.getElementById(`group-${fieldId}`);
    if (el) el.classList.add("active-voice");
  }
}

async function fetchWeatherByCity(city) {
  try {
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&format=json`);
    const geo = await geoRes.json();
    if (!geo.results || !geo.results.length) return false;

    const { latitude, longitude } = geo.results[0];
    const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,precipitation&timezone=auto`);
    const w = await wRes.json();

    document.getElementById("temperature").value = Math.round(w.current.temperature_2m * 10) / 10;
    document.getElementById("humidity").value = Math.round(w.current.relative_humidity_2m);
    document.getElementById("rainfall").value = w.current.precipitation || 120.0;
    return true;
  } catch {
    return false;
  }
}

fetchWeatherBtn.addEventListener("click", async () => {
  const city = cityInput.value.trim();
  if (!city) return;
  const ok = await fetchWeatherByCity(city);
  if (!ok) alert("Could not fetch weather for that city.");
});

startVoiceBtn.addEventListener("click", async () => {
  isVoiceRunning = true;
  stopVoiceBtn.classList.remove("hidden");
  const d = dict();

  await speakText(d.askCity);
  if (!isVoiceRunning) return;

  const citySaid = await listenOnce();
  let climateFilled = false;
  if (citySaid && !/skip|no|স্কিপ|না/i.test(citySaid)) {
    cityInput.value = citySaid;
    climateFilled = await fetchWeatherByCity(citySaid);
  }

  const questions = [
    { id: "nitrogen", prompt: d.askN },
    { id: "phosphorus", prompt: d.askP },
    { id: "potassium", prompt: d.askK },
    ...(!climateFilled
      ? [
          { id: "temperature", prompt: d.askTemp },
          { id: "humidity", prompt: d.askHum },
          { id: "rainfall", prompt: d.askRain }
        ]
      : []),
    { id: "ph", prompt: d.askPh }
  ];

  for (const q of questions) {
    if (!isVoiceRunning) return;
    highlightGroup(q.id);

    let val = null;
    while (val === null && isVoiceRunning) {
      await speakText(q.prompt);
      if (!isVoiceRunning) return;
      const speech = await listenOnce();
      val = extractNumber(speech);
      if (val === null && isVoiceRunning) await speakText(d.retryNum);
    }
    if (val !== null) document.getElementById(q.id).value = val;
  }

  highlightGroup(null);
  if (!isVoiceRunning) return;

  await speakText(d.analyzing);
  await runPrediction(true);
  stopVoiceBtn.classList.add("hidden");
  isVoiceRunning = false;
});

stopVoiceBtn.addEventListener("click", () => {
  isVoiceRunning = false;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (activeRecognition) activeRecognition.stop();
  voiceIndicator.classList.remove("listening");
  stopVoiceBtn.classList.add("hidden");
  highlightGroup(null);
  voiceStatusTitle.textContent = dict().voiceReady;
});

async function runPrediction(autoSpeak = false) {
  const payload = {
    nitrogen: parseFloat(document.getElementById("nitrogen").value),
    phosphorus: parseFloat(document.getElementById("phosphorus").value),
    potassium: parseFloat(document.getElementById("potassium").value),
    temperature: parseFloat(document.getElementById("temperature").value),
    humidity: parseFloat(document.getElementById("humidity").value),
    ph: parseFloat(document.getElementById("ph").value),
    rainfall: parseFloat(document.getElementById("rainfall").value)
  };

  try {
    const res = await fetch(`${API_URL}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (data.status !== "success") return alert(data.detail || "Prediction failed.");

    emptyGuideState.classList.add("hidden");
    guideResultContent.classList.remove("hidden");

    cropResult.textContent = data.crop;
    confidenceScore.textContent = `Confidence: ${data.confidence}%`;

    const g = data.guide || {};
    document.getElementById("guideSeason").textContent = g.season || "—";
    document.getElementById("guideDuration").textContent = g.duration || "—";
    document.getElementById("guideWater").textContent = g.water || "—";
    document.getElementById("guideFertilizer").textContent = g.fertilizer || "—";
    document.getElementById("guideHarvesting").textContent = g.harvesting || "—";

    spokenGuideSummary =
      currentLang === "bn"
        ? `সেরা ফসল হলো ${data.crop}। মৌসুম ${g.season}। সময়কাল ${g.duration}। জলসেচ: ${g.water}। সার: ${g.fertilizer}। কাটার নিয়ম: ${g.harvesting}`
        : `Recommended crop is ${data.crop}. Season: ${g.season}. Duration: ${g.duration}. Irrigation: ${g.water}. Fertilizer: ${g.fertilizer}. Harvesting: ${g.harvesting}`;

    if (autoSpeak) await speakText(spokenGuideSummary);
  } catch {
    alert("Could not reach the backend server. Verify FastAPI is running or deployed.");
  }
}

cropForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  await runPrediction(false);
});

speakGuideBtn.addEventListener("click", () => {
  if (spokenGuideSummary) speakText(spokenGuideSummary);
});

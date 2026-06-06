const TOTAL_QUESTIONS = 60;
const TEST_DURATION_MINUTES = 75;

// کلید پاسخنامه کامل برای ۶۰ سوال
const answerKey = {
  1: "b", 2: "b", 3: "a", 4: "b", 5: "c", 6: "b", 7: "a", 8: "c", 9: "b", 10: "a",
  11: "b", 12: "a", 13: "c", 14: "d", 15: "a", 16: "a", 17: "b", 18: "c", 19: "d", 20: "a",
  21: "d", 22: "a", 23: "d", 24: "d", 25: "c", 26: "c", 27: "a", 28: "c", 29: "b", 30: "c",
  31: "a", 32: "a", 33: "c", 34: "d", 35: "d", 36: "d", 37: "d", 38: "b", 39: "c", 40: "c",
  41: "c", 42: "d", 43: "c", 44: "a", 45: "a", 46: "b", 47: "a", 48: "b", 49: "d", 50: "c",
  51: "c", 52: "a", 53: "d", 54: "b", 55: "d", 56: "d", 57: "a", 58: "c", 59: "d", 60: "b"
};

const form = document.getElementById("level-test-form");
const resultSection = document.getElementById("result");
const scoreSpan = document.getElementById("score");
const feedbackDiv = document.getElementById("feedback");
const timerDisplay = document.getElementById("timer");
const unseenBox = document.getElementById("unseen-box");
const toggleButton = document.getElementById("theme-toggle");
const questionsGridContainer = document.getElementById("questions-grid");

let timerInterval; 
let isTestActive = true; // کنترل فعال بودن آزمون برای سیستم ضد تقلب و خروج ناگهانی
let totalSeconds = TEST_DURATION_MINUTES * 60;

// مجموعه‌ای برای ذخیره شماره سوالاتی که در صفحه دیده شده‌اند
const seenQuestions = new Set();

// ۱. تابع لود کردن پاسخ‌های ذخیره شده و زمان باقی‌مانده از لکال استوریج
function loadSavedProgress() {
  const savedAnswers = localStorage.getItem("test_saved_answers");
  if (savedAnswers) {
    const answers = JSON.parse(savedAnswers);
    Object.keys(answers).forEach(questionNumber => {
      const radio = document.querySelector(`.question[data-question="${questionNumber}"] input[type="radio"][value="${answers[questionNumber]}"]`);
      if (radio) {
        radio.checked = true;
      }
    });
  }

  const savedTime = localStorage.getItem("test_remaining_seconds");
  if (savedTime) {
    totalSeconds = parseInt(savedTime, 10);
    if (totalSeconds <= 0) {
      totalSeconds = 0;
    }
  }
}

// ۲. ذخیره پاسخ‌ها در localStorage
function saveProgress() {
  if (!isTestActive) return;
  const answers = {};
  document.querySelectorAll(".question").forEach(question => {
    const questionNumber = question.dataset.question;
    const selected = question.querySelector("input[type='radio']:checked");
    if (selected) {
      answers[questionNumber] = selected.value;
    }
  });
  localStorage.setItem("test_saved_answers", JSON.stringify(answers));
}

// ۳. سیستم ضد تقلب (خروج از تب یا پنجره)
function triggerAntiCheat() {
  if (!isTestActive) return;
  isTestActive = false; // غیرفعال کردن تست برای جلوگیری از اجرای چندباره آلرت
  clearInterval(timerInterval);

  alert("Violation Detected!\nYou left the test page or switched tabs. This is considered cheating. Your progress has been completely reset, and you must start over.");
  
  // پاک کردن کامل حافظه
  localStorage.removeItem("test_saved_answers");
  localStorage.removeItem("test_remaining_seconds");

  // ریلود صفحه برای شروع مجدد از صفر
  window.location.reload();
}

// گوش دادن به تغییر تب یا پنهان شدن مرورگر
document.addEventListener("visibilitychange", () => {
  if (document.hidden && isTestActive) {
    triggerAntiCheat();
  }
});

// گوش دادن به از دست رفتن فوکوس پنجره (مثلا باز کردن برنامه دیگر)
window.addEventListener("blur", () => {
  if (isTestActive) {
    triggerAntiCheat();
  }
});

// ۴. محافظت در برابر خروج ناگهانی یا رفرش اتفاقی دکمه مرورگر
window.addEventListener("beforeunload", (event) => {
  if (isTestActive) {
    event.preventDefault();
    event.returnValue = "Are you sure you want to leave? Your progress will be lost if you don't submit.";
  }
});

// تابع به‌روزرسانی باکس سوالات دیده نشده بر اساس اسکرول کاربر
function updateUnseenCount() {
  if (unseenBox) {
    const unseenCount = TOTAL_QUESTIONS - seenQuestions.size;
    unseenBox.textContent = `Unseen: ${unseenCount}`;
  }
}

// ایجاد ناظر برای تشخیص رسیدن کاربر به هر سوال حین اسکرول
function setupScrollTracker() {
  const questions = document.querySelectorAll(".question");
  
  const observerOptions = {
    root: null,
    rootMargin: "0px",
    threshold: 0.1
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const questionNumber = entry.target.dataset.question;
        if (questionNumber) {
          seenQuestions.add(questionNumber);
          updateUnseenCount();
        }
      }
    });
  }, observerOptions);

  questions.forEach(question => {
    observer.observe(question);
  });
}

// ایجاد شبکه هدایت‌گر (Grid Navigator)
function buildQuestionsGrid() {
  if (!questionsGridContainer) return;

  questionsGridContainer.innerHTML = "";

  for (let i = 1; i <= TOTAL_QUESTIONS; i++) {
    const square = document.createElement("div");
    square.classList.add("grid-item");
    square.textContent = i;
    square.setAttribute("data-grid-q", i);

    square.addEventListener("click", () => {
      const targetQuestion = document.querySelector(`.question[data-question="${i}"]`);
      if (targetQuestion) {
        targetQuestion.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    });

    questionsGridContainer.appendChild(square);
  }
}

// به‌روزرسانی وضعیت رنگ مربع‌ها
function updateGridStatus() {
  for (let i = 1; i <= TOTAL_QUESTIONS; i++) {
    const questionCard = document.querySelector(`.question[data-question="${i}"]`);
    const gridItem = document.querySelector(`.grid-item[data-grid-q="${i}"]`);
    
    if (questionCard && gridItem) {
      const isChecked = questionCard.querySelector("input[type='radio']:checked");
      if (isChecked) {
        gridItem.classList.add("answered");
      } else {
        gridItem.classList.remove("answered");
      }
    }
  }
}

function getLevel(percentage) {
  if (percentage <= 28) return "Beginner";
  if (percentage <= 45) return "Elementary";
  if (percentage <= 60) return "Intermediate";
  if (percentage <= 78) return "Intermediate Plus";
  if (percentage <= 91) return "Advanced";
  return "Very Advanced";
}

function gradeQuiz() {
  isTestActive = false; // پایان تست (غیرفعال‌سازی ضدتقلب و قبل از خروج)
  clearInterval(timerInterval);

  // پاک کردن ذخیره‌ساز پاسخ‌ها در مرورگر پس از سابمیت موفقیت‌آمیز
  localStorage.removeItem("test_saved_answers");
  localStorage.removeItem("test_remaining_seconds");

  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  document.querySelectorAll(".question").forEach(question => {
    const questionNumber = question.dataset.question;
    const selected = question.querySelector("input[type='radio']:checked");
    const labels = question.querySelectorAll("label");

    labels.forEach(label => {
      label.classList.remove("correct-answer", "wrong-answer");
    });

    if (!selected) {
      unanswered++;
      labels.forEach(label => {
        const input = label.querySelector("input");
        if (input.value === answerKey[questionNumber]) {
          label.classList.add("correct-answer");
        }
      });
      return;
    }

    if (selected.value === answerKey[questionNumber]) {
      correct++;
      selected.closest("label").classList.add("correct-answer");
    } else {
      wrong++;
      selected.closest("label").classList.add("wrong-answer");
      labels.forEach(label => {
        const input = label.querySelector("input");
        if (input.value === answerKey[questionNumber]) {
          label.classList.add("correct-answer");
        }
      });
    }
  });

  const percentage = Math.round((correct / TOTAL_QUESTIONS) * 100);
  const level = getLevel(percentage);

  scoreSpan.textContent = `${correct} / ${TOTAL_QUESTIONS}`;

  feedbackDiv.innerHTML = `
    <p><strong>Correct:</strong> ${correct}</p>
    <p><strong>Wrong:</strong> ${wrong}</p>
    <p><strong>Unanswered:</strong> ${unanswered}</p>
    <p><strong>Percentage:</strong> ${percentage}%</p>
    <p><strong>Estimated Level:</strong> <span style="color: var(--primary-color); font-weight: bold;">${level}</span></p>
  `;

  resultSection.hidden = false;
  resultSection.scrollIntoView({
    behavior: "smooth"
  });
}

// ثبت خودکار تغییرات در فرم
form.addEventListener("change", () => {
  saveProgress();
  updateGridStatus();
});

form.addEventListener("submit", function(event) {
  event.preventDefault();
  gradeQuiz();
});

function startTimer() {
  timerInterval = setInterval(() => {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, "0")}`;

    // ذخیره مداوم تایمر در لکال استوریج به صورت ثانیه‌ای
    if (isTestActive) {
      localStorage.setItem("test_remaining_seconds", totalSeconds);
    }

    if (totalSeconds <= 0) {
      clearInterval(timerInterval);
      alert("Time is up!");
      gradeQuiz();
    }
    totalSeconds--;
  }, 1000);
}

// اجرای سناریوهای شروع بازی به ترتیب صحیح
loadSavedProgress();   // اول داده‌های ذخیره شده قبلی لود می‌شوند
buildQuestionsGrid();  // ساخت گرید
startTimer();          // استارت تایمر
setupScrollTracker();  // شروع ردیاب اسکرول
updateUnseenCount();   // بروزرسانی اولیه هدر
updateGridStatus();    // بروزرسانی وضعیت رنگ گرید براساس داده‌های لود شده

function setTheme(theme) {
  if (theme === "dark") {
    document.body.classList.add("dark");
    toggleButton.textContent = "🌖";
  } else {
    document.body.classList.remove("dark");
    toggleButton.textContent = "🌔";
  }
  localStorage.setItem("theme", theme);
}

function detectTheme() {
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme) {
    setTheme(savedTheme);
  } else {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    if (prefersDark) {
      setTheme("dark");
    } else {
      setTheme("light");
    }
  }
}

toggleButton.addEventListener("click", () => {
  if (document.body.classList.contains("dark")) {
    setTheme("light");
  } else {
    setTheme("dark");
  }
});

detectTheme();

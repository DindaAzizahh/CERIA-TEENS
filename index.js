/* ==========================================================================
   CERIA-Teens CORE APP LOGIC & INTERACTIVITY
   ========================================================================== */

// ==========================================
// 1. SYNTHESIZED SOUND ENGINE (Web Audio API)
// ==========================================
const AudioEngine = {
  ctx: null,
  
  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  playNotification() {
    this.init();
    const now = this.ctx.currentTime;
    
    // Low-mid beep followed by high beep
    this.playTone(587.33, 0.1, now, 'sine'); // D5
    this.playTone(880.00, 0.15, now + 0.12, 'sine'); // A5
  },

  playCoin() {
    this.init();
    const now = this.ctx.currentTime;
    
    // Retro retro-game coin sound (B5 -> E6)
    this.playTone(987.77, 0.08, now, 'sine');
    this.playTone(1318.51, 0.25, now + 0.08, 'sine');
  },

  playSuccess() {
    this.init();
    const now = this.ctx.currentTime;
    
    // Major arpeggio (C5 -> E5 -> G5 -> C6)
    this.playTone(523.25, 0.1, now, 'triangle');
    this.playTone(659.25, 0.1, now + 0.1, 'triangle');
    this.playTone(783.99, 0.1, now + 0.2, 'triangle');
    this.playTone(1046.50, 0.3, now + 0.3, 'triangle');
  },

  playError() {
    this.init();
    const now = this.ctx.currentTime;
    
    // Sad buzz tone
    this.playTone(150, 0.3, now, 'sawtooth');
  },

  playTone(freq, duration, startTime, type = 'sine') {
    try {
      const osc = this.ctx.createOscillator();
      const gainNode = this.ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);
      
      gainNode.gain.setValueAtTime(0.15, startTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      
      osc.connect(gainNode);
      gainNode.connect(this.ctx.destination);
      
      osc.start(startTime);
      osc.stop(startTime + duration);
    } catch (e) {
      console.warn("Audio Context blocked or failed:", e);
    }
  }
};

// ==========================================
// 2. CORE APP STATE
// ==========================================
const AppState = {
  user: {
    name: "Sarah",
    age: 16,
    school: "SMA Negeri 1",
    grade: "XI - MIPA 2",
    dob: "2010-04-12",
    height: 158,
    weight: 49,
    lastPeriod: "2026-06-25",
    cycleLength: 28,
    reminderTime: "16:00"
  },
  coins: 4800, // Preloaded at 4800 to make testing the 5000 catalog easy!
  adherence: 75,
  streak: 5,
  menstruating: false,
  todayTaken: false,
  
  // Weekly default: Wednesday
  weeklyScheduledDay: 3, // 3 = Wednesday
  
  // Time Slots
  reminderSlots: [
    { time: "09:00", label: "Pagi", status: "upcoming" },
    { time: "13:00", label: "Siang", status: "upcoming" },
    { time: "16:00", label: "Sore", status: "upcoming" },
    { time: "19:00", label: "Malam", status: "upcoming" }
  ],
  activeSlotIndex: 2, // Default Sore (16:00) is currently pending

  vouchers: [],
  hbHistory: [
    { date: "15 Apr 26", value: 10.4, risk: "Anemia Sedang", source: "Puskesmas" },
    { date: "20 Mei 26", value: 11.2, risk: "Anemia Ringan", source: "Sekolah" },
    { date: "1 Jul 26", value: 11.8, risk: "Anemia Ringan", source: "Puskesmas" }
  ],
  
  // School leaderboard data
  schoolLeaderboard: [
    { name: "SMA Negeri 1", adherence: 88.5, isMySchool: true },
    { name: "SMK Negeri 2", adherence: 84.2, isMySchool: false },
    { name: "SMA Negeri 3", adherence: 79.0, isMySchool: false },
    { name: "SMA Swasta Kartika", adherence: 72.6, isMySchool: false }
  ],
  
  // UI Routing History Stack
  navHistory: []
};

// Quiz questions
const QUIZ_QUESTIONS = [
  {
    q: "Seberapa sering remaja putri harus meminum Tablet Tambah Darah (TTD) di luar masa menstruasi?",
    options: [
      { text: "1 tablet setiap hari", correct: false },
      { text: "1 tablet setiap minggu", correct: true },
      { text: "1 tablet setiap bulan", correct: false },
      { text: "Hanya saat merasa pusing", correct: false }
    ],
    feedback: "Benar! Di luar masa menstruasi, TTD diminum secara teratur sebanyak 1 tablet setiap minggu untuk menjaga cadangan zat besi tubuh."
  },
  {
    q: "Saat masa menstruasi, seberapa sering TTD sebaiknya dikonsumsi?",
    options: [
      { text: "Cukup 1 tablet seminggu sekali", correct: false },
      { text: "1 tablet setiap hari selama masa haid", correct: true },
      { text: "Tidak perlu minum sama sekali", correct: false },
      { text: "3 tablet sehari", correct: false }
    ],
    feedback: "Tepat sekali! Selama menstruasi, tubuh kehilangan banyak darah, sehingga direkomendasikan mengonsumsi 1 tablet setiap hari."
  },
  {
    q: "Zat gizi apa yang dapat meningkatkan penyerapan zat besi dari TTD di dalam tubuh?",
    options: [
      { text: "Kalsium (Susu)", correct: false },
      { text: "Vitamin C (Buah jeruk, mangga)", correct: true },
      { text: "Kafein (Teh atau kopi)", correct: false },
      { text: "Karbohidrat (Nasi)", correct: false }
    ],
    feedback: "Betul! Vitamin C sangat membantu penyerapan zat besi. Sebaliknya, hindari minum TTD bersama susu, teh, atau kopi karena menghambat penyerapan."
  },
  {
    q: "Manakah di bawah ini yang merupakan salah satu efek samping umum yang normal saat awal minum TTD?",
    options: [
      { text: "Mual ringan atau feses berwarna kehitaman", correct: true },
      { text: "Rambut rontok parah", correct: false },
      { text: "Nyeri sendi hebat", correct: false },
      { text: "Gatal-gatal di seluruh tubuh", correct: false }
    ],
    feedback: "Benar! Mual ringan dan feses berwarna gelap adalah efek samping wajar dan tidak berbahaya. Hal ini menunjukkan tubuh sedang menyerap zat besi."
  },
  {
    q: "Apa nama penyakit yang disebabkan oleh kekurangan sel darah merah atau kadar hemoglobin rendah?",
    options: [
      { text: "Diabetes", correct: false },
      { text: "Hipertensi", correct: false },
      { text: "Anemia", correct: true },
      { text: "Asma", correct: false }
    ],
    feedback: "Luar biasa! Anemia adalah kondisi di mana kadar hemoglobin (Hb) rendah, yang menyebabkan pasokan oksigen ke seluruh tubuh berkurang."
  }
];

// ==========================================
// 3. DOCUMENT ELEMENTS & EVENT LISTENERS
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  initClock();
  setupOnboarding();
  setupNavigation();
  setupReminderLogic();
  setupQuiz();
  setupAIRequest();
  setupHbScreening();
  setupRewardsCatalog();
  setupSimulatorControls();
  
  // Start Splash Timeout
  setTimeout(() => {
    fadeOutSplash();
  }, 2200);
});

// ==========================================
// 4. CLOCK & OS STATUS BAR TIME
// ==========================================
function initClock() {
  const updateTimes = () => {
    const d = new Date();
    // Force year 2026 as per simulator context if desired, or use current system time formatted
    let hours = d.getHours().toString().padStart(2, '0');
    let minutes = d.getMinutes().toString().padStart(2, '0');
    const timeStr = `${hours}:${minutes}`;
    
    document.getElementById("statusClock").textContent = timeStr;
    
    const widgetClock = document.getElementById("widgetClock");
    if (widgetClock) widgetClock.textContent = timeStr;
    
    // Format Date: Kamis, 9 Juli 2026 (matching system date metadata)
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const dateStr = d.toLocaleDateString('id-ID', options);
    const widgetDate = document.getElementById("widgetDate");
    if (widgetDate) widgetDate.textContent = dateStr;
  };
  
  updateTimes();
  setInterval(updateTimes, 30000);
}

// ==========================================
// 5. SPLASH SCREEN TO ONBOARDING/MAIN
// ==========================================
function fadeOutSplash() {
  const splash = document.getElementById("screenSplash");
  splash.style.transition = "opacity 0.6s ease";
  splash.style.opacity = 0;
  
  setTimeout(() => {
    splash.classList.remove("active");
    // Switch to onboarding or login. Since it's a first run, show onboarding.
    switchScreen("screenOnboarding");
    // Change status bar text color for onboarding background
    document.getElementById("statusBar").classList.remove("white-text");
  }, 600);
}

// ==========================================
// 6. USER ONBOARDING IMPLEMENTATION
// ==========================================
function setupOnboarding() {
  // Step navigation buttons
  document.querySelectorAll(".onboarding-next-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const nextStep = btn.getAttribute("data-next");
      showOnboardingStep(nextStep);
    });
  });

  document.querySelectorAll(".onboarding-prev-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const prevStep = btn.getAttribute("data-prev");
      showOnboardingStep(prevStep);
    });
  });

  // Finish onboarding
  document.getElementById("btnFinishOnboarding").addEventListener("click", () => {
    // Collect onboarding values
    AppState.user.name = document.getElementById("inputName").value || "Sarah";
    AppState.user.age = parseInt(document.getElementById("inputAge").value) || 16;
    AppState.user.dob = document.getElementById("inputDOB").value;
    AppState.user.school = document.getElementById("inputSchool").value || "SMA Negeri 1";
    AppState.user.grade = document.getElementById("inputGrade").value || "XI - MIPA 2";
    AppState.user.height = parseInt(document.getElementById("inputHeight").value) || 158;
    AppState.user.weight = parseInt(document.getElementById("inputWeight").value) || 49;
    AppState.user.lastPeriod = document.getElementById("inputLastPeriod").value || "2026-06-25";
    AppState.user.cycleLength = parseInt(document.getElementById("inputCycleLength").value) || 28;
    AppState.user.reminderTime = document.getElementById("inputReminderTime").value || "16:00";

    // Update username placeholders
    document.querySelectorAll(".username-placeholder").forEach(el => {
      el.textContent = AppState.user.name;
    });

    // Update tracker fields
    document.getElementById("trackerLastPeriodDate").textContent = formatDateIndo(AppState.user.lastPeriod);
    document.getElementById("trackerCycleLengthText").textContent = AppState.user.cycleLength + " Hari";
    
    // Show Main app
    switchScreen("screenMainApp");
    document.getElementById("statusBar").classList.remove("white-text");
    
    // Show bottom navigation & activate default Home Tab
    switchTab("tabHome");
    
    // Play sound
    AudioEngine.playSuccess();
    showToast(`Profil ${AppState.user.name} berhasil dibuat!`);
  });
}

function showOnboardingStep(stepNum) {
  document.querySelectorAll(".onboarding-step").forEach(step => {
    step.classList.remove("active");
  });
  document.getElementById(`onboardingStep${stepNum}`).classList.add("active");

  // Update step dots
  document.querySelectorAll(".onboarding-steps-header .step-dot").forEach((dot, idx) => {
    if (idx < stepNum) {
      dot.classList.add("active");
    } else {
      dot.classList.remove("active");
    }
  });
}

// ==========================================
// 7. APP NAVIGATION & ROUTING
// ==========================================
function setupNavigation() {
  // Bottom tab switcher
  document.querySelectorAll(".app-bottom-nav .nav-item").forEach(item => {
    item.addEventListener("click", () => {
      const tabId = item.getAttribute("data-tab");
      switchTab(tabId);
    });
  });

  // Launcher App Icon click
  document.getElementById("launchCeriaLink").addEventListener("click", () => {
    switchScreen("screenSplash");
    document.getElementById("screenSplash").classList.add("active");
    document.getElementById("statusBar").classList.add("white-text");
    setTimeout(() => {
      fadeOutSplash();
    }, 1500);
  });

  document.getElementById("launchCeriaLinkDock").addEventListener("click", () => {
    switchScreen("screenSplash");
    document.getElementById("screenSplash").classList.add("active");
    document.getElementById("statusBar").classList.add("white-text");
    setTimeout(() => {
      fadeOutSplash();
    }, 1500);
  });

  // Dashboard quick actions mapping
  document.getElementById("actionQuiz").addEventListener("click", () => {
    navigateToSubScreen("tabQuiz", "Kuis Edukasi");
  });
  document.getElementById("viewAllQuizBtn").addEventListener("click", (e) => {
    e.preventDefault();
    navigateToSubScreen("tabQuiz", "Kuis Edukasi");
  });
  document.getElementById("actionHbScreen").addEventListener("click", () => {
    switchTab("tabReport");
  });
  document.getElementById("actionAiConsult").addEventListener("click", () => {
    switchTab("tabConsultation");
  });
  document.getElementById("actionRedeem").addEventListener("click", () => {
    switchTab("tabRewards");
  });
  
  // Rewards sub screens
  document.getElementById("btnViewVouchersList").addEventListener("click", () => {
    navigateToSubScreen("tabVouchersList", "Daftar Voucher");
  });

  // Softkey Back Button
  document.getElementById("keyBack").addEventListener("click", () => {
    handleHardwareBack();
  });
  document.getElementById("btnHeaderBack").addEventListener("click", () => {
    handleHardwareBack();
  });

  // Softkey Home Button (returns to Android OS Launcher)
  document.getElementById("keyHome").addEventListener("click", () => {
    AppState.navHistory = [];
    switchScreen("screenLauncher");
    document.getElementById("statusBar").classList.remove("white-text");
  });

  // Softkey Recents Button (simple response)
  document.getElementById("keyRecents").addEventListener("click", () => {
    showToast("Android Multitasking - CERIA-Teens sedang berjalan.");
  });

  // Dialog Close Button
  document.getElementById("btnDialogClose").addEventListener("click", () => {
    document.getElementById("dialogOverlay").classList.remove("active");
  });
}

function switchScreen(screenId) {
  document.querySelectorAll(".device-screen > .screen").forEach(scr => {
    scr.classList.remove("active");
  });
  document.getElementById(screenId).classList.add("active");
  
  // Launcher doesn't show status bar white background
  if (screenId === "screenLauncher") {
    document.getElementById("statusBar").classList.add("white-text");
  } else {
    document.getElementById("statusBar").classList.remove("white-text");
  }
}

function switchTab(tabId) {
  // Clear any subscreen history stack when clicking primary bottom nav tabs
  AppState.navHistory = [];
  document.getElementById("btnHeaderBack").style.display = "none";
  document.getElementById("headerLogoBrand").style.display = "flex";
  
  // Activate bottom navigation tab active class
  document.querySelectorAll(".app-bottom-nav .nav-item").forEach(item => {
    if (item.getAttribute("data-tab") === tabId) {
      item.classList.add("active");
    } else {
      item.classList.remove("active");
    }
  });

  // Activate tab content view
  document.querySelectorAll(".tab-content").forEach(content => {
    content.classList.remove("active");
  });
  
  let targetTab = tabId;
  // If routing to rewards, ensure we go to rewards catalog, not voucher subscreen
  if (tabId === "tabRewards") {
    targetTab = "tabRewards";
  }
  
  document.getElementById(targetTab).classList.add("active");
  switchScreen("screenMainApp");
  
  // Set header title
  const titleMap = {
    "tabHome": "CERIA-Teens",
    "tabTracker": "Siklus Menstruasi",
    "tabConsultation": "Asisten AI",
    "tabReport": "Laporan Hemoglobin",
    "tabRewards": "Tukar Hadiah"
  };
  document.getElementById("headerTitle").textContent = titleMap[tabId] || "CERIA-Teens";

  // Trigger calendar update if tracker tab is opened
  if (tabId === "tabTracker") {
    renderCalendar();
  }
}

function navigateToSubScreen(subTabId, titleText) {
  // Push current active subscreen or active tab to stack
  const currentActive = document.querySelector(".tab-content.active");
  if (currentActive) {
    AppState.navHistory.push({
      tabId: currentActive.id,
      title: document.getElementById("headerTitle").textContent
    });
  }

  // Deactivate all
  document.querySelectorAll(".tab-content").forEach(content => {
    content.classList.remove("active");
  });

  // Activate sub screen
  document.getElementById(subTabId).classList.add("active");
  document.getElementById("headerTitle").textContent = titleText;
  
  // Show header back button, hide brand logo
  document.getElementById("btnHeaderBack").style.display = "flex";
  document.getElementById("headerLogoBrand").style.display = "none";
}

function handleHardwareBack() {
  if (AppState.navHistory.length > 0) {
    const prev = AppState.navHistory.pop();
    
    document.querySelectorAll(".tab-content").forEach(content => {
      content.classList.remove("active");
    });
    
    document.getElementById(prev.tabId).classList.add("active");
    document.getElementById("headerTitle").textContent = prev.title;
    
    if (AppState.navHistory.length === 0) {
      document.getElementById("btnHeaderBack").style.display = "none";
      document.getElementById("headerLogoBrand").style.display = "flex";
    }
  } else {
    // If on main screen, back button returns to OS launcher
    switchScreen("screenLauncher");
  }
}

// ==========================================
// 8. ADAPTIVE REMINDER SCHEDULE ENGINE
// ==========================================
function setupReminderLogic() {
  // Manual confirmation drinking button on dashboard
  document.getElementById("btnConfirmTTDManual").addEventListener("click", () => {
    confirmTTDIntake();
  });

  // Overlay Notification action buttons
  document.getElementById("btnNotificationDrink").addEventListener("click", () => {
    confirmTTDIntake();
    hideNotificationOverlay();
  });

  document.getElementById("btnNotificationLater").addEventListener("click", () => {
    postponeTTD();
    hideNotificationOverlay();
  });

  // Populate initial schedule trackers
  updateReminderUI();
}

function updateReminderUI() {
  const container = document.getElementById("reminderScheduleTrack");
  const banner = document.getElementById("menstrualStatusBanner");
  const dashboardCard = document.getElementById("deviceScreen");
  const focusCardTitle = document.getElementById("reminderTargetTime");
  const badgeStatus = document.getElementById("reminderBadgeStatus");
  const confirmBtn = document.getElementById("btnConfirmTTDManual");

  container.innerHTML = "";

  if (AppState.menstruating) {
    // Menstruation mode: Daily remind slots
    dashboardCard.classList.add("menstrual-active-mode");
    banner.className = "menstrual-status-alert alert-pink";
    banner.querySelector(".alert-body").innerHTML = `
      <strong>Mode Pengingat: Harian (Menstruasi)</strong>
      <p>Kamu sedang menstruasi. Pengingat TTD aktif setiap hari 4 kali sehari agar kondisi tubuh terjaga.</p>
    `;

    // Render slots
    AppState.reminderSlots.forEach((slot, idx) => {
      const isSlotActive = (idx === AppState.activeSlotIndex);
      let statusClass = "";
      let icon = '<i class="fa-regular fa-clock"></i>';

      if (slot.status === "taken") {
        statusClass = "taken";
        icon = '<i class="fa-solid fa-check-circle"></i>';
      } else if (slot.status === "later") {
        statusClass = "later";
        icon = '<i class="fa-solid fa-hourglass-half"></i>';
      } else if (isSlotActive && !AppState.todayTaken) {
        statusClass = "active";
        icon = '<i class="fa-solid fa-bell-ring fa-bounce"></i>';
      }

      const slotEl = document.createElement("div");
      slotEl.className = `schedule-slot ${statusClass}`;
      slotEl.innerHTML = `
        ${icon}
        <span class="schedule-time">${slot.time}</span>
      `;
      container.appendChild(slotEl);
    });

    if (AppState.todayTaken) {
      focusCardTitle.textContent = "Hebat! Semua jadwal minum TTD hari ini telah selesai.";
      badgeStatus.textContent = "Sudah Minum";
      badgeStatus.className = "reminder-badge taken";
      confirmBtn.disabled = true;
    } else {
      const activeSlot = AppState.reminderSlots[AppState.activeSlotIndex];
      focusCardTitle.textContent = `Jadwal minum aktif: Pukul ${activeSlot.time} WIB (${activeSlot.label})`;
      badgeStatus.textContent = "Belum Minum";
      badgeStatus.className = "reminder-badge pending";
      confirmBtn.disabled = false;
    }

  } else {
    // Outside menstruation mode: Weekly scheduled day reminders
    dashboardCard.classList.remove("menstrual-active-mode");
    banner.className = "menstrual-status-alert alert-purple";
    banner.querySelector(".alert-body").innerHTML = `
      <strong>Mode Pengingat: Mingguan</strong>
      <p>Di luar haid, kamu cukup meminum TTD sekali seminggu (Setiap Rabu).</p>
    `;

    // Create a simplified weekly schedule layout
    const days = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
    days.forEach((day, idx) => {
      const isScheduled = (idx === AppState.weeklyScheduledDay);
      let statusClass = "";
      let icon = '<i class="fa-regular fa-calendar"></i>';
      
      if (isScheduled) {
        if (AppState.todayTaken) {
          statusClass = "taken";
          icon = '<i class="fa-solid fa-circle-check"></i>';
        } else {
          statusClass = "active";
          icon = '<i class="fa-solid fa-bell"></i>';
        }
      }

      const slotEl = document.createElement("div");
      slotEl.className = `schedule-slot ${statusClass}`;
      slotEl.innerHTML = `
        ${icon}
        <span class="schedule-time">${day}</span>
      `;
      container.appendChild(slotEl);
    });

    if (AppState.todayTaken) {
      focusCardTitle.textContent = "Hebat! Kamu telah memenuhi kuota TTD mingguan kamu.";
      badgeStatus.textContent = "Sudah Minum";
      badgeStatus.className = "reminder-badge taken";
      confirmBtn.disabled = true;
    } else {
      focusCardTitle.textContent = "Hari minum TTD berikutnya: Rabu (Pukul 16:00 WIB)";
      badgeStatus.textContent = "Belum Minum";
      badgeStatus.className = "reminder-badge pending";
      confirmBtn.disabled = false;
    }
  }

  // Sync real-time elements on Home
  document.getElementById("valCoins").textContent = formatCoins(AppState.coins);
  document.getElementById("valAdherence").textContent = AppState.adherence + "%";
  document.getElementById("valStreak").textContent = AppState.streak + " Hari";
  document.getElementById("rewardsCoinVal").textContent = formatCoins(AppState.coins);

  // Render leaderboard list dynamically
  renderSchoolLeaderboard();
}

function renderSchoolLeaderboard() {
  const listContainer = document.getElementById("schoolLeaderboardList");
  if (!listContainer) return;
  
  listContainer.innerHTML = "";
  
  // Dynamically adjust SMA Negeri 1 (Sarah's school) adherence based on her compliance state
  const mySchoolIndex = AppState.schoolLeaderboard.findIndex(s => s.isMySchool);
  if (mySchoolIndex !== -1) {
    AppState.schoolLeaderboard[mySchoolIndex].adherence = parseFloat((82.5 + (AppState.adherence * 0.08)).toFixed(1));
  }

  // Sort leaderboard by adherence desc
  const sorted = [...AppState.schoolLeaderboard].sort((a, b) => b.adherence - a.adherence);
  
  sorted.forEach((school, index) => {
    const rank = index + 1;
    let rankClass = "";
    if (rank === 1) rankClass = "rank-1";
    else if (rank === 2) rankClass = "rank-2";
    else if (rank === 3) rankClass = "rank-3";
    
    const row = document.createElement("div");
    row.className = `leaderboard-row ${school.isMySchool ? 'my-school' : ''}`;
    row.innerHTML = `
      <div class="leaderboard-school-info">
        <div class="leaderboard-rank ${rankClass}">${rank}</div>
        <span class="leaderboard-school-name">${school.name} ${school.isMySchool ? '(Sekolah Anda)' : ''}</span>
      </div>
      <div class="leaderboard-score-wrap">
        <div class="leaderboard-bar-bg">
          <div class="leaderboard-bar-fill" style="width: ${school.adherence}%;"></div>
        </div>
        <span class="leaderboard-score">${school.adherence}%</span>
      </div>
    `;
    listContainer.appendChild(row);
  });
}

function confirmTTDIntake() {
  if (AppState.todayTaken) return; // Prevent double reward duplicate triggers

  AppState.todayTaken = true;
  AppState.coins += 100;
  AppState.streak += 1;
  AppState.adherence = Math.min(100, AppState.adherence + 4);
  
  // If menstruation: mark current active slot as taken. Cancel all remaining reminders.
  if (AppState.menstruating) {
    AppState.reminderSlots[AppState.activeSlotIndex].status = "taken";
  }

  updateBadgeProgression();
  updateReminderUI();
  updateRewardsCatalogState();
  
  // Trigger animations
  spawnConfetti();
  triggerFloatingCoins(100);
  AudioEngine.playSuccess();
  
  showSuccessDialog(
    "🎉 TTD Tercatat!", 
    "Hebat! Satu tablet zat besi telah masuk ke tubuhmu. Kamu berhak atas <strong>+100 CERIA Coins</strong> dan streak minum bertambah!"
  );
}

function postponeTTD() {
  if (AppState.todayTaken) return;

  if (AppState.menstruating) {
    // Mark current active slot as postponed / later
    AppState.reminderSlots[AppState.activeSlotIndex].status = "later";
    
    // Shift index to next available slot
    if (AppState.activeSlotIndex < AppState.reminderSlots.length - 1) {
      AppState.activeSlotIndex++;
      showToast("Reminders ditunda ke waktu berikutnya hari ini.");
    } else {
      showToast("Semua jadwal hari ini telah dilewati. Sampai jumpa besok!");
    }
  } else {
    // Outside period
    showToast("Pengingat ditunda. Jadwal TTD mingguan dialihkan ke waktu berikutnya.");
  }
  
  updateReminderUI();
}

function updateBadgeProgression() {
  const badgeIcon = document.getElementById("dashboardBadgeIcon");
  const badgeName = document.getElementById("dashboardBadgeName");
  let badge = "🌱 Langkah Awal";
  let icon = "🌱";

  const p = AppState.adherence;
  if (p < 20) {
    badge = "Langkah Awal";
    icon = "🌱";
  } else if (p < 50) {
    badge = "Pejuang TTD";
    icon = "🥉";
  } else if (p < 70) {
    badge = "Sahabat CERIA";
    icon = "🥈";
  } else if (p < 90) {
    badge = "Duta Bebas Anemia";
    icon = "🥇";
  } else {
    badge = "CERIA Champion";
    icon = "👑";
  }

  badgeIcon.textContent = icon;
  badgeName.textContent = badge;
}

// ==========================================
// 9. MENSTRUAL TRACKER LOGIC
// ==========================================
function renderCalendar() {
  const calendarDaysRow = document.getElementById("calendarDaysRow");
  calendarDaysRow.innerHTML = "";

  const startDay = 1;
  const endDay = 7;
  // Render a simulated calendar row (July 2026 - e.g. 5 to 11)
  const dates = [5, 6, 7, 8, 9, 10, 11];
  const dayNames = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

  dates.forEach((date, index) => {
    const isToday = (date === 9); // Thursday, 9 July 2026
    let isPeriodDate = false;

    // Simulate menstruation period highlights
    if (AppState.menstruating) {
      isPeriodDate = (date >= 9); // starts from Thursday 9th July
    }

    const dayEl = document.createElement("div");
    dayEl.className = `cal-day ${isToday ? 'active' : ''} ${isPeriodDate ? 'period' : ''}`;
    dayEl.innerHTML = `
      <span>${dayNames[index]}</span>
      <div class="cal-date">${date}</div>
    `;
    
    dayEl.addEventListener("click", () => {
      document.querySelectorAll(".cal-day").forEach(d => d.classList.remove("active"));
      dayEl.classList.add("active");
      showToast(`Melihat catatan kesehatan tanggal ${date} Juli 2026`);
    });

    calendarDaysRow.appendChild(dayEl);
  });
}

function setupReminderScheduleForMenstruation(isActive) {
  AppState.menstruating = isActive;
  AppState.todayTaken = false; // Reset drinking confirmation for today's new schedule simulation

  if (isActive) {
    // Reset all slots to upcoming status
    AppState.reminderSlots.forEach(slot => {
      slot.status = "upcoming";
    });
    AppState.activeSlotIndex = 0; // Starts from morning 09:00
    document.getElementById("periodToggleLabel").textContent = "Hentikan Menstruasi (Haid Selesai)";
    document.getElementById("trackerDayCounter").textContent = "Hari Ke-1 (Menstruasi)";
    document.getElementById("ringDayVal").textContent = "1";
    document.getElementById("trackerPrediction").textContent = "Siklus menstruasi aktif sedang terpantau.";
    
    // Progress ring calculation (Dash offset: Day 1 of 28 -> roughly full circle)
    document.getElementById("cycleProgressCircle").style.strokeDashoffset = "0";

    showToast("Menstruasi Dimulai! Mode pengingat diset ke Harian.");
  } else {
    // Revert back to weekly
    document.getElementById("periodToggleLabel").textContent = "Mulai Menstruasi (Hari 1)";
    document.getElementById("trackerDayCounter").textContent = "Hari Ke-15";
    document.getElementById("ringDayVal").textContent = "15";
    document.getElementById("trackerPrediction").textContent = "Menstruasi berikutnya diprediksi: 23 Juli (14 hari lagi)";
    
    // Reset progress circle
    document.getElementById("cycleProgressCircle").style.strokeDashoffset = "125";
    showToast("Menstruasi Selesai. Mode pengingat diset ke Mingguan (Rabu).");
  }

  renderCalendar();
  updateReminderUI();
}

// Log symptoms and notes
document.getElementById("btnLogPeriodToggle").addEventListener("click", () => {
  setupReminderScheduleForMenstruation(!AppState.menstruating);
});

// Chips selections
setupChipsGroup("groupSymptoms");
setupChipsGroup("groupFlow");

// Mood selection
document.querySelectorAll("#groupMoods .mood-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#groupMoods .mood-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

// Pain slider update label
document.getElementById("sliderPain").addEventListener("input", (e) => {
  document.getElementById("labelPainLevel").textContent = e.target.value + " / 10";
});

// Save Symptoms
document.getElementById("btnSaveSymptoms").addEventListener("click", () => {
  AudioEngine.playSuccess();
  showToast("Catatan gejala harian berhasil disimpan!");
});

function setupChipsGroup(groupId) {
  document.querySelectorAll(`#${groupId} .chip`).forEach(chip => {
    chip.addEventListener("click", () => {
      // Allow multiple selection for symptoms, single for flow
      if (groupId === "groupSymptoms") {
        if (chip.getAttribute("data-val") === "sehat") {
          // If clean, deselect all other chips
          document.querySelectorAll(`#${groupId} .chip`).forEach(c => c.classList.remove("active"));
          chip.classList.add("active");
        } else {
          document.querySelector(`#${groupId} [data-val="sehat"]`).classList.remove("active");
          chip.classList.toggle("active");
        }
      } else {
        document.querySelectorAll(`#${groupId} .chip`).forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
      }
    });
  });
}

// ==========================================
// 10. EDUCATIONAL HEALTH QUIZ ENGINE
// ==========================================
let currentQuizIdx = 0;
let quizScore = 0;

function setupQuiz() {
  document.getElementById("btnQuizNext").addEventListener("click", () => {
    currentQuizIdx++;
    if (currentQuizIdx < QUIZ_QUESTIONS.length) {
      renderQuizQuestion();
    } else {
      finishQuiz();
    }
  });
}

function renderQuizQuestion() {
  const q = QUIZ_QUESTIONS[currentQuizIdx];
  document.getElementById("quizProgressFill").style.width = ((currentQuizIdx + 1) / QUIZ_QUESTIONS.length) * 100 + "%";
  document.getElementById("quizQuestionNumber").textContent = `Pertanyaan ${currentQuizIdx + 1} dari 5`;
  document.getElementById("quizQuestionText").textContent = q.q;

  const optContainer = document.getElementById("quizOptionsList");
  optContainer.innerHTML = "";

  document.getElementById("quizFeedbackBox").style.display = "none";
  document.getElementById("btnQuizNext").style.display = "none";

  q.options.forEach((opt, idx) => {
    const optEl = document.createElement("div");
    optEl.className = "quiz-opt";
    optEl.textContent = opt.text;
    
    optEl.addEventListener("click", () => {
      // Block multiple clicks
      if (document.querySelector(".quiz-opt.correct") || document.querySelector(".quiz-opt.wrong")) return;

      if (opt.correct) {
        optEl.classList.add("correct");
        triggerFloatingCoins(10);
        AppState.coins += 10;
        quizScore += 10;
        AudioEngine.playCoin();
        showQuizFeedback(true, q.feedback);
      } else {
        optEl.classList.add("wrong");
        AudioEngine.playError();
        // Highlight correct one
        const correctIdx = q.options.findIndex(o => o.correct);
        optContainer.children[correctIdx].classList.add("correct");
        showQuizFeedback(false, q.feedback);
      }
      
      // Update Real-time displays
      document.getElementById("valCoins").textContent = formatCoins(AppState.coins);
      document.getElementById("rewardsCoinVal").textContent = formatCoins(AppState.coins);
      updateReminderUI();
      updateRewardsCatalogState();
      
      document.getElementById("btnQuizNext").style.display = "block";
    });

    optContainer.appendChild(optEl);
  });
}

function showQuizFeedback(isCorrect, text) {
  const box = document.getElementById("quizFeedbackBox");
  const icon = document.getElementById("quizFeedbackIcon");
  const msg = document.getElementById("quizFeedbackText");

  box.style.display = "flex";
  if (isCorrect) {
    box.style.background = "var(--success-light)";
    box.style.color = "var(--success-color)";
    icon.innerHTML = "✨";
    msg.textContent = "Jawaban Benar! " + text;
  } else {
    box.style.background = "#FFEBEE";
    box.style.color = "#C62828";
    icon.innerHTML = "❌";
    msg.textContent = "Jawaban Salah. " + text;
  }
}

function finishQuiz() {
  AudioEngine.playSuccess();
  spawnConfetti();
  
  showSuccessDialog(
    "🏆 Kuis Selesai!",
    `Selamat! Kamu menyelesaikan kuis edukasi zat besi & anemia. Kamu berhasil mendapatkan <strong>+${quizScore} CERIA Coins</strong>.`
  );
  
  // Reset quiz index
  currentQuizIdx = 0;
  quizScore = 0;
  handleHardwareBack(); // Route back
}

// ==========================================
// 11. AI HEALTH CONSULTATION SIMULATOR
// ==========================================
function setupAIRequest() {
  const sendBtn = document.getElementById("chatBtnSend");
  const chatInput = document.getElementById("chatInputMessage");
  
  sendBtn.addEventListener("click", () => {
    sendUserChatMessage(chatInput.value);
  });

  chatInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
      sendUserChatMessage(chatInput.value);
    }
  });

  // Prompt suggestions
  document.querySelectorAll(".prompt-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      sendUserChatMessage(chip.textContent);
    });
  });

  // Attach Image Simulation
  document.getElementById("chatAttachImage").addEventListener("change", (e) => {
    if (e.target.files && e.target.files[0]) {
      const filename = e.target.files[0].name;
      showToast(`File ${filename} berhasil dilampirkan.`);
      sendUserChatMessage(`[Mengirimkan Gambar: ${filename}]`);
    }
  });

  // Voice Input Simulation
  const voiceBtn = document.getElementById("chatVoiceInput");
  voiceBtn.addEventListener("click", () => {
    voiceBtn.style.color = "red";
    voiceBtn.classList.add("fa-beat");
    showToast("Mendengarkan suara...");
    
    setTimeout(() => {
      voiceBtn.style.color = "";
      voiceBtn.classList.remove("fa-beat");
      sendUserChatMessage("Mengapa hemoglobin rendah bisa menyebabkan pusing?");
    }, 2500);
  });
}

function sendUserChatMessage(text) {
  if (!text || text.trim() === "") return;

  const chatHistory = document.getElementById("chatHistory");
  const chatInput = document.getElementById("chatInputMessage");

  // User Message node
  const userMsg = document.createElement("div");
  userMsg.className = "chat-message user";
  userMsg.innerHTML = `
    <div class="chat-avatar">
      <img src="assets/sarah_profile.jpg" alt="Sarah Profile">
    </div>
    <div class="message-bubble-wrapper">
      <div class="message-bubble">${text}</div>
      <span class="message-time">${getCurrentTimeStr()}</span>
    </div>
  `;
  chatHistory.appendChild(userMsg);
  chatInput.value = "";
  chatHistory.scrollTop = chatHistory.scrollHeight;

  // Simulate AI Typing
  const aiTyping = document.createElement("div");
  aiTyping.className = "chat-message assistant temp-typing";
  aiTyping.innerHTML = `
    <div class="chat-avatar">
      <img src="assets/app_logo.jpg" alt="CERIA-Teens Logo" class="chat-assistant-logo">
    </div>
    <div class="message-bubble-wrapper">
      <div class="message-bubble">
        <div class="typing-dots">
          <span></span><span></span><span></span>
        </div>
      </div>
    </div>
  `;
  
  setTimeout(() => {
    chatHistory.appendChild(aiTyping);
    chatHistory.scrollTop = chatHistory.scrollHeight;
  }, 400);

  // Generate automated reply
  setTimeout(() => {
    // Remove typing loader
    const tempNode = document.querySelector(".temp-typing");
    if (tempNode) tempNode.remove();

    const response = getAiResponseText(text);
    
    const aiMsg = document.createElement("div");
    aiMsg.className = "chat-message assistant";
    aiMsg.innerHTML = `
      <div class="chat-avatar">
        <img src="assets/app_logo.jpg" alt="CERIA-Teens Logo" class="chat-assistant-logo">
      </div>
      <div class="message-bubble-wrapper">
        <div class="message-bubble">${response}</div>
        <span class="message-time">${getCurrentTimeStr()}</span>
      </div>
    `;
    
    chatHistory.appendChild(aiMsg);
    chatHistory.scrollTop = chatHistory.scrollHeight;
    AudioEngine.playNotification();
  }, 1800);
}

function getAiResponseText(query) {
  const lower = query.toLowerCase();
  
  if (lower.includes("mual") || lower.includes("memicu mual")) {
    return "Mual ringan terjadi karena lambung menyesuaikan zat besi pekat dari TTD. Kiat mencegahnya: <strong>minumlah TTD sesudah makan malam</strong> atau menjelang tidur dengan air putih hangat, serta perbanyak buah kaya Vitamin C. Hindari minum TTD dalam keadaan perut kosong.";
  }
  if (lower.includes("makanan") || lower.includes("zat besi")) {
    return "Makanan kaya zat besi meliputi protein hewani seperti <strong>hati ayam, daging sapi, ikan, dan telur</strong>. Sumber nabati meliputi bayam, brokoli, dan tempe. Konsumsi juga buah segar kaya Vitamin C (jeruk, stroberi) untuk memaksimalkan penyerapan zat besi.";
  }
  if (lower.includes("kram perut") || lower.includes("haid") || lower.includes("kram")) {
    return "Kram perut saat awal haid disebabkan kontraksi rahim karena hormon prostaglandin. Kondisi ini <strong>normal terjadi</strong>. Untuk meredakannya, kompres perut bawah dengan botol air hangat, lakukan peregangan ringan, dan konsumsi sayuran hijau serta air hangat.";
  }
  if (lower.includes("rembang") || lower.includes("anemia") || lower.includes("rentan")) {
    return "Remaja putri rentan anemia karena mengalami <strong>menstruasi bulanan</strong> yang membuang darah zat besi, ditambah pertumbuhan fisik cepat (growth spurt) yang meningkatkan kebutuhan zat besi, serta pola makan remaja yang kadang tidak seimbang.";
  }
  if (lower.includes("pusing") || lower.includes("hemoglobin")) {
    return "Hemoglobin adalah protein pengikat oksigen dalam darah. Ketika kadar Hb rendah, pasokan oksigen ke otak berkurang, yang secara langsung menyebabkan <strong>pusing, cepat lelah, dan sulit berkonsentrasi</strong>.";
  }
  if (lower.includes("gambar")) {
    return "Terima kasih atas lampirannya. Gambar hasil laboratorium/resep telah saya terima. Tetap jaga kepatuhan minum TTD ya!";
  }

  return "Terima kasih atas pertanyaannya. Sebagai informasi, sangat penting bagi remaja putri untuk menjaga kadar Hb di atas 12 g/dL dengan cara rutin mengonsumsi TTD 1 tablet seminggu (atau setiap hari saat haid). Apakah ada keluhan spesifik yang sedang kamu rasakan? 💜";
}

// ==========================================
// 12. HB SCREENING REPORT LOGIC
// ==========================================
function setupHbScreening() {
  document.getElementById("btnSubmitHb").addEventListener("click", () => {
    const hbInput = document.getElementById("inputHbLevel");
    const hbVal = parseFloat(hbInput.value);

    if (isNaN(hbVal) || hbVal < 5 || hbVal > 25) {
      AudioEngine.playError();
      showToast("Harap masukkan kadar Hb yang valid (antara 5 - 25 g/dL)!");
      return;
    }

    // Process new screening
    let risk = "Normal";
    if (hbVal < 12.0) {
      risk = "Anemia Ringan";
      if (hbVal < 11.0) risk = "Anemia Sedang";
      if (hbVal < 8.0) risk = "Anemia Berat";
    }

    const todayStr = "9 Jul"; // Mock formatted date matching simulator context
    const source = document.getElementById("inputHbSource").value;

    // Add to history
    AppState.hbHistory.push({
      date: todayStr,
      value: hbVal,
      risk: risk,
      source: source
    });

    // Update Overview Values
    document.getElementById("reportHbValue").textContent = hbVal.toFixed(1);
    document.getElementById("reportHbDate").textContent = `Diperiksa pada: 9 Juli 2026`;
    
    const riskBadge = document.getElementById("reportHbRiskBadge");
    riskBadge.textContent = risk;
    
    if (risk === "Normal") {
      riskBadge.className = "risk-badge risk-normal";
      document.getElementById("hbRecommendationText").textContent = "Kadar hemoglobin kamu normal. Pertahankan dengan menjaga gizi seimbang dan patuh mengonsumsi TTD sesuai jadwal mingguan.";
    } else {
      riskBadge.className = "risk-badge risk-warning";
      document.getElementById("hbRecommendationText").textContent = `Kadar hemoglobin kamu (${hbVal} g/dL) masih di bawah batas normal (12.0). Direkomendasikan untuk patuh mengonsumsi TTD secara teratur dan melengkapi pola makan kaya zat besi.`;
    }

    // Redraw Hb Graph Bars
    renderHbGraph();

    // Award rewards
    AppState.coins += 50;
    document.getElementById("valCoins").textContent = formatCoins(AppState.coins);
    document.getElementById("rewardsCoinVal").textContent = formatCoins(AppState.coins);
    updateReminderUI();
    updateRewardsCatalogState();
    
    triggerFloatingCoins(50);
    AudioEngine.playSuccess();

    // Clear input
    hbInput.value = "";
    
    showSuccessDialog(
      "🩸 Hasil Skrining Terkirim!",
      `Terima kasih telah melakukan skrining Hb. <strong>+50 CERIA Coins</strong> berhasil ditambahkan ke saldo akunmu.`
    );
  });
}

function renderHbGraph() {
  const graphBars = document.getElementById("hbGraphBars");
  graphBars.innerHTML = "";

  AppState.hbHistory.forEach(item => {
    // Map values of 8.0 - 14.0 to height percentage (e.g. 30% - 90%)
    let heightPercent = ((item.value - 7) / 7) * 100;
    heightPercent = Math.max(20, Math.min(95, heightPercent));

    let colorClass = "";
    if (item.value >= 12.0) {
      colorClass = "normal";
    } else {
      colorClass = "warning";
    }

    const barEl = document.createElement("div");
    barEl.className = "graph-bar-item";
    barEl.innerHTML = `
      <div class="bar-value ${colorClass}" style="height: ${heightPercent}%;">
        <span class="bar-val-label">${item.value.toFixed(1)}</span>
      </div>
      <span class="bar-date">${item.date}</span>
    `;

    graphBars.appendChild(barEl);
  });
}

// ==========================================
// 13. REWARDS CATALOG & QR CODE ENGINE
// ==========================================
function setupRewardsCatalog() {
  updateRewardsCatalogState();

  // Click handler for redeem buttons
  document.querySelectorAll(".btn-redeem").forEach(btn => {
    btn.addEventListener("click", () => {
      const packageId = btn.getAttribute("data-pkg");
      redeemSupplementPackage(packageId);
    });
  });

  // Simulator scan
  document.getElementById("btnScanVoucherSimulator").addEventListener("click", () => {
    simulatePuskesmasScan();
  });
}

function updateRewardsCatalogState() {
  const hasEnoughCoins = (AppState.coins >= 5000);
  const redeemButtons = document.querySelectorAll(".btn-redeem");
  const alertBox = document.getElementById("coinReqMessage");

  redeemButtons.forEach(btn => {
    if (hasEnoughCoins) {
      btn.removeAttribute("disabled");
    } else {
      btn.setAttribute("disabled", "true");
    }
  });

  if (hasEnoughCoins) {
    alertBox.style.display = "none";
  } else {
    alertBox.style.display = "block";
    alertBox.innerHTML = `<i class="fa-solid fa-lock"></i> Kumpulkan minimal 5.000 CERIA Coins untuk menukarkan paket suplemen.`;
  }

  // Update badge count
  document.getElementById("voucherCount").textContent = AppState.vouchers.filter(v => v.status === "Active").length;
}

function redeemSupplementPackage(pkgId) {
  if (AppState.coins < 5000) {
    AudioEngine.playError();
    showToast("Koin tidak cukup!");
    return;
  }

  // Deduct coins
  AppState.coins -= 5000;
  
  // Generate Voucher details
  const redemptionId = "CR-" + Math.floor(100000 + Math.random() * 900000);
  const pkgName = (pkgId === "1") ? "Vitamin C + Sangobion Gummy" : "Vitamin C + Sakatonik Activ";
  const todayStr = getTodayFormatted();
  const expiryStr = getExpiryFormatted(7); // 7 Days active limit

  const voucher = {
    id: redemptionId,
    packageName: pkgName,
    issueDate: todayStr,
    expiryDate: expiryStr,
    status: "Active",
    pkgId: pkgId
  };

  AppState.vouchers.push(voucher);

  // Update interface states
  document.getElementById("valCoins").textContent = formatCoins(AppState.coins);
  document.getElementById("rewardsCoinVal").textContent = formatCoins(AppState.coins);
  updateReminderUI();
  updateRewardsCatalogState();
  
  // Generate dynamic SVG QR Code and details
  renderVoucherDetails(voucher);
  
  // Navigate to Voucher page
  navigateToSubScreen("tabVoucherDetails", "Detail Voucher");
  AudioEngine.playSuccess();
  spawnConfetti();

  showSuccessDialog(
    "🎁 Penukaran Berhasil!",
    `Kamu berhasil menukarkan 5.000 koin untuk <strong>${pkgName}</strong>. Voucher QR Code aktif berlaku selama 7 hari.`
  );
}

function renderVoucherDetails(v) {
  document.getElementById("voucherStatus").textContent = v.status;
  document.getElementById("voucherStatus").className = `ticket-status-badge ${v.status === "Active" ? "" : "redeemed"}`;
  document.getElementById("voucherPackageName").textContent = v.packageName;
  document.getElementById("voucherId").textContent = v.id;
  document.getElementById("voucherIssueDate").textContent = v.issueDate;
  document.getElementById("voucherExpiryDate").textContent = v.expiryDate;

  // Make QR Code SVG
  const qrContainer = document.getElementById("voucherQrCode");
  qrContainer.innerHTML = generateMockQRCodeSVG(v.id);

  // Enable or disable scan simulator button
  const scanBtn = document.getElementById("btnScanVoucherSimulator");
  if (v.status === "Active") {
    scanBtn.removeAttribute("disabled");
  } else {
    scanBtn.setAttribute("disabled", "true");
  }
}

function generateMockQRCodeSVG(payload) {
  // We draw a structured, pixelated QR Matrix using SVG rects
  const size = 120;
  const grid = 21; // 21x21 grid (QR version 1)
  const cellSize = size / grid;
  
  let rects = "";

  // Helper seed random to generate a consistent pattern per voucher ID
  let seed = 0;
  for (let i = 0; i < payload.length; i++) {
    seed += payload.charCodeAt(i);
  }
  const randomBit = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return (seed / 233280) > 0.45;
  };

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      // Draw standard QR Finder Patterns (outer corners)
      const isFinder = (r < 7 && c < 7) || (r < 7 && c >= grid - 7) || (r >= grid - 7 && c < 7);
      if (isFinder) {
        // Inner finder centers
        const isBlack = (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4)) && 
                        (r < 7 && c < 7 || r < 7 && c >= grid - 7 || r >= grid - 7 && c < 7);
        if (isBlack) {
          rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#000"/>`;
        }
      } else {
        // Draw randomized noise blocks
        if (randomBit()) {
          rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#000"/>`;
        }
      }
    }
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
      <rect width="${size}" height="${size}" fill="#FFF"/>
      ${rects}
    </svg>
  `;
}

function simulatePuskesmasScan() {
  // Find current active voucher
  const activeId = document.getElementById("voucherId").textContent;
  const vIndex = AppState.vouchers.findIndex(v => v.id === activeId);

  if (vIndex !== -1 && AppState.vouchers[vIndex].status === "Active") {
    AppState.vouchers[vIndex].status = "Redeemed";
    
    // Refresh views
    renderVoucherDetails(AppState.vouchers[vIndex]);
    updateRewardsCatalogState();
    
    AudioEngine.playSuccess();
    spawnConfetti();

    showSuccessDialog(
      "🏪 Suplemen Diambil!",
      "Selamat! Voucher berhasil discan oleh petugas Puskesmas. Paket suplemen fisik Vitamin C + Sangobion/Sakatonik telah diserahkan kepadamu. 💜"
    );
  }
}

// Generate the vouchers lists tab
function renderVouchersList() {
  const container = document.getElementById("vouchersListContainer");
  
  if (AppState.vouchers.length === 0) {
    container.innerHTML = `
      <p class="text-muted text-center" style="padding: 40px 0;">Kamu belum memiliki voucher penukaran aktif. Tukarkan 5000 Coins kamu di Tab Hadiah.</p>
    `;
    return;
  }

  container.innerHTML = "";
  AppState.vouchers.forEach(v => {
    const statusClass = v.status === "Active" ? "active" : "redeemed";
    const statusText = v.status === "Active" ? "Aktif" : "Sudah Diambil";

    const item = document.createElement("div");
    item.className = "voucher-list-item ripple";
    item.innerHTML = `
      <div class="voucher-list-info">
        <h4>${v.packageName}</h4>
        <span>Berlaku hingga: ${v.expiryDate}</span>
      </div>
      <div class="voucher-list-status ${statusClass}">${statusText}</div>
    `;

    item.addEventListener("click", () => {
      renderVoucherDetails(v);
      navigateToSubScreen("tabVoucherDetails", "Detail Voucher");
    });

    container.appendChild(item);
  });
}

// Intercept sub-tab switches to build items
document.getElementById("btnViewVouchersList").addEventListener("click", () => {
  renderVouchersList();
});

// ==========================================
// 14. FLOATING COINS & CONFETTI ANIMATIONS
// ==========================================
function triggerFloatingCoins(amount) {
  const container = document.getElementById("floatingCoinsContainer");
  const coinsCount = Math.min(10, Math.ceil(amount / 10));

  for (let i = 0; i < coinsCount; i++) {
    setTimeout(() => {
      const coin = document.createElement("div");
      coin.className = "floating-coin";
      coin.innerHTML = '<i class="fa-solid fa-coins"></i>';
      
      // Random layout spawning
      const randomX = 100 + Math.random() * 190;
      const randomY = 400 + Math.random() * 200;
      coin.style.left = randomX + "px";
      coin.style.top = randomY + "px";
      
      container.appendChild(coin);
      
      // Remove after animation finish
      setTimeout(() => {
        coin.remove();
      }, 1200);
    }, i * 100);
  }
}

function spawnConfetti() {
  const container = document.getElementById("deviceScreen");
  const colors = ["#FF4081", "#6C4CE3", "#4CAF50", "#FF9800", "#2196F3"];
  const shapes = ["circle", "rect"];

  for (let i = 0; i < 50; i++) {
    const particle = document.createElement("div");
    particle.className = "confetti";
    
    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const randomShape = shapes[Math.floor(Math.random() * shapes.length)];
    
    particle.style.background = randomColor;
    if (randomShape === "circle") {
      particle.style.borderRadius = "50%";
    }
    
    // Spawn at top
    particle.style.left = Math.random() * 100 + "%";
    particle.style.top = "0px";
    
    // Variated speed/delay
    particle.style.animationDelay = Math.random() * 0.5 + "s";
    particle.style.animationDuration = 1.5 + Math.random() * 1.5 + "s";
    
    container.appendChild(particle);

    setTimeout(() => {
      particle.remove();
    }, 3000);
  }
}

// ==========================================
// 15. DIALOGS & TOAST ALERTS
// ==========================================
function showSuccessDialog(title, text, illustration = "🎉") {
  document.getElementById("dialogTitle").textContent = title;
  document.getElementById("dialogText").innerHTML = text;
  document.getElementById("dialogIllustration").textContent = illustration;
  document.getElementById("dialogOverlay").classList.add("active");
}

function showToast(message) {
  // Build dynamic Android Toast element
  const toast = document.createElement("div");
  toast.style.position = "absolute";
  toast.style.bottom = "80px";
  toast.style.left = "50%";
  toast.style.transform = "translateX(-50%)";
  toast.style.background = "rgba(40, 40, 43, 0.9)";
  toast.style.color = "#FFF";
  toast.style.fontSize = "11px";
  toast.style.padding = "10px 18px";
  toast.style.borderRadius = "20px";
  toast.style.zIndex = "10005";
  toast.style.fontFamily = "var(--font-body)";
  toast.style.textAlign = "center";
  toast.style.width = "80%";
  toast.style.boxShadow = "var(--shadow-2)";
  toast.style.opacity = "0";
  toast.style.transition = "opacity 0.3s";
  toast.textContent = message;

  document.getElementById("deviceScreen").appendChild(toast);
  
  // Fade in
  setTimeout(() => {
    toast.style.opacity = "1";
  }, 50);

  // Fade out and remove
  setTimeout(() => {
    toast.style.opacity = "0";
    setTimeout(() => {
      toast.remove();
    }, 300);
  }, 2500);
}

// ==========================================
// 16. SIMULATOR PANEL CONTROLS
// ==========================================
function setupSimulatorControls() {
  const panel = document.getElementById("simulationControls");
  const toggleBtn = document.getElementById("toggleControlsBtn");
  
  toggleBtn.addEventListener("click", () => {
    panel.classList.toggle("collapsed");
  });

  // Action: Trigger Notification
  document.getElementById("btnSimulateNotification").addEventListener("click", () => {
    triggerAndroidNotification();
  });

  // Action: Toggle Menstrual Mode
  document.getElementById("btnTogglePeriodState").addEventListener("click", () => {
    const isNowPeriod = !AppState.menstruating;
    setupReminderScheduleForMenstruation(isNowPeriod);
    
    const controlPeriodBtn = document.getElementById("btnTogglePeriodState");
    if (isNowPeriod) {
      controlPeriodBtn.innerHTML = '<i class="fa-solid fa-droplet"></i> Force Weekly Mode';
      controlPeriodBtn.classList.remove("accent-btn");
      controlPeriodBtn.style.background = "#555";
      controlPeriodBtn.style.color = "#FFF";
    } else {
      controlPeriodBtn.innerHTML = '<i class="fa-solid fa-droplet"></i> Force Menstruation Mode';
      controlPeriodBtn.classList.add("accent-btn");
      controlPeriodBtn.style.background = "";
      controlPeriodBtn.style.color = "";
    }
  });

  // Add Coins
  document.getElementById("btnAddCoins").addEventListener("click", () => {
    AppState.coins += 500;
    document.getElementById("valCoins").textContent = formatCoins(AppState.coins);
    document.getElementById("rewardsCoinVal").textContent = formatCoins(AppState.coins);
    updateReminderUI();
    updateRewardsCatalogState();
    triggerFloatingCoins(500);
    AudioEngine.playCoin();
    showToast("+500 CERIA Coins ditambahkan.");
  });

  // Reset Coins
  document.getElementById("btnResetCoins").addEventListener("click", () => {
    AppState.coins = 4800;
    document.getElementById("valCoins").textContent = formatCoins(AppState.coins);
    document.getElementById("rewardsCoinVal").textContent = formatCoins(AppState.coins);
    updateReminderUI();
    updateRewardsCatalogState();
    AudioEngine.playCoin();
    showToast("Koin direset ke 4.800.");
  });

  // Time Jump simulation
  document.getElementById("btnTimeMorning").addEventListener("click", () => {
    AppState.activeSlotIndex = 0; // Morning (09:00)
    updateReminderUI();
    showToast("Waktu pengingat disimulasikan: 09:00 WIB (Pagi)");
  });
  document.getElementById("btnTimeAfternoon").addEventListener("click", () => {
    AppState.activeSlotIndex = 1; // Afternoon (13:00)
    updateReminderUI();
    showToast("Waktu pengingat disimulasikan: 13:00 WIB (Siang)");
  });
  document.getElementById("btnTimeNight").addEventListener("click", () => {
    AppState.activeSlotIndex = 3; // Night (19:00)
    updateReminderUI();
    showToast("Waktu pengingat disimulasikan: 19:00 WIB (Malam)");
  });
}

function triggerAndroidNotification() {
  const overlay = document.getElementById("notificationOverlay");
  overlay.classList.add("visible");
  
  // Add shake notification
  overlay.querySelector(".notification-card").classList.add("shake-notification");
  
  // Play alert synthesized beep
  AudioEngine.playNotification();

  // Reset shake class
  setTimeout(() => {
    overlay.querySelector(".notification-card").classList.remove("shake-notification");
  }, 600);
  
  // Show notification badge icon on status bar
  document.getElementById("statusNotificationBadge").style.display = "inline-block";
}

function hideNotificationOverlay() {
  const overlay = document.getElementById("notificationOverlay");
  overlay.classList.remove("visible");
  
  // Hide status bar icon after read/interacted
  document.getElementById("statusNotificationBadge").style.display = "none";
}

// ==========================================
// 17. HELPER UTILITIES
// ==========================================
function formatCoins(val) {
  return new Intl.NumberFormat('id-ID').format(val);
}

function getCurrentTimeStr() {
  const d = new Date();
  return d.getHours().toString().padStart(2, '0') + ":" + d.getMinutes().toString().padStart(2, '0');
}

function getTodayFormatted() {
  const d = new Date();
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
}

function getExpiryFormatted(daysLimit) {
  const d = new Date();
  d.setDate(d.getDate() + daysLimit);
  return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
}

function formatDateIndo(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  const options = { year: 'numeric', month: 'long', day: 'numeric' };
  return d.toLocaleDateString('id-ID', options);
}

// ==========================================
// 18. INITIAL HEALTH QUIZ LOADER
// ==========================================
function setupQuiz() {
  // Bind Quiz Page load
  document.getElementById("actionQuiz").addEventListener("click", () => {
    currentQuizIdx = 0;
    quizScore = 0;
    renderQuizQuestion();
    navigateToSubScreen("tabQuiz", "Kuis Edukasi");
  });
  
  document.getElementById("viewAllQuizBtn").addEventListener("click", (e) => {
    e.preventDefault();
    currentQuizIdx = 0;
    quizScore = 0;
    renderQuizQuestion();
    navigateToSubScreen("tabQuiz", "Kuis Edukasi");
  });

  document.getElementById("btnQuizNext").addEventListener("click", () => {
    currentQuizIdx++;
    if (currentQuizIdx < QUIZ_QUESTIONS.length) {
      renderQuizQuestion();
    } else {
      finishQuiz();
    }
  });
}

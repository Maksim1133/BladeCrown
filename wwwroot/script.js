const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));
function isAdmin() {
  const user = JSON.parse(localStorage.getItem("user"));
  console.log("Поточний користувач у script.js:", user);
  return user && user.role === "Admin";
}

function updateAuthUI() {
  const user = JSON.parse(localStorage.getItem("user"));
  const loginBtns = document.querySelectorAll(".auth-login");
  const profileBtns = document.querySelectorAll(".auth-profile");
  const logoutBtns = document.querySelectorAll(".auth-logout");

  if (user) {
    loginBtns.forEach(btn => btn.style.display = "none");
    logoutBtns.forEach(btn => btn.style.display = "");

    profileBtns.forEach(btn => {
      btn.style.display = "";

      if (user.role === "Admin") {
        btn.href = "admin.html";
        btn.textContent = "Адмін-панель";
        btn.style.color = "#d9534f"; 
      } else if (user.role === "Master") {
        btn.href = "barber.html";
        btn.textContent = "Кабінет майстра";
        btn.style.color = "#f5c451"; 
      } else {
        btn.href = "profile.html";
        btn.textContent = "Мій профіль";
        btn.style.color = ""; 
      }
    });
  } else {
    loginBtns.forEach(btn => btn.style.display = "");
    profileBtns.forEach(btn => btn.style.display = "none");
    logoutBtns.forEach(btn => btn.style.display = "none");
  }
}

const services = {
  "Стрижка під насадку": { duration: 40 },
  "Подовжена стрижка": { duration: 60 },
  "Стрижка": { duration: 40 },
  "Комбо": { duration: 60 },
  "Дитяча стрижка": { duration: 40 },
  "Стрижка бороди": { duration: 30 },
  "Гоління": { duration: 20 }
};

let barberData = {}; 

async function fetchBarbers() {
  try {
    const res = await fetch('/api/barbers');
    if (!res.ok) return;
    const barbers = await res.json();

    console.log("Отримані майстри:", barbers);

    const select = document.getElementById("Master");

    barbers.forEach(b => {
      barberData[b.name] = {
        photo: b.photoUrl || "фото/default.png",
        experience: b.experience || "Досвід не вказано",
        specialty: b.specialty || "Барбер"
      };

      if (select) {
        const opt = document.createElement("option");
        opt.value = b.name;
        opt.textContent = b.name;
        select.appendChild(opt);
      }
    });
  } catch (e) {
    console.error("Помилка завантаження майстрів з бази:", e);
  }
}

async function readBookings() {
  try {
    const response = await fetch('/api/appointments', {
      cache: 'no-store',
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache'
      }
    });
    if (!response.ok) throw new Error('Помилка завантаження записів');
    return await response.json();
  } catch (error) {
    console.error("Помилка читання з сервера:", error);
    return [];
  }
}

async function createBookingOnServer(bookingData) {
  const response = await fetch('/api/appointments', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(bookingData)
  });
  if (!response.ok) throw new Error('Помилка сервера при створенні запису');
  return await response.json();
}

function updateBarberInfo() {
  const barber = document.getElementById("Master")?.value;
  const container = document.getElementById("barberInfo");
  if (!container) return;

  if (!barber || barber === "auto") {
    container.innerHTML = "";
    return;
  }

  const data = barberData[barber];
  if (!data) return;

  container.innerHTML = `
    <img src="${data.photo}" alt="${barber}">
    <div>
      <h3>${barber}</h3>
      <p>💼 ${data.experience}</p>
      <p>✂️ ${data.specialty}</p>
    </div>
  `;
}

async function updateAvailableTimes() {
  const barber = document.getElementById("Master")?.value;
  const date = document.getElementById("date")?.value;
  const service = document.getElementById("service")?.value;
  const timeSelect = document.getElementById("time");

  if (!timeSelect) return;
  timeSelect.innerHTML = `<option value="">Оберіть час</option>`;
  if (!barber || !date || !service) return;

  const bookings = await readBookings();
  const duration = services[service]?.duration ?? 40;
  const barberList = barber === "auto" ? Object.keys(barberData) : [barber];

  const startHour = 10;
  const endHour = 20;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const selectedDate = new Date(date);
  const maxDate = new Date();
  maxDate.setDate(maxDate.getDate() + 30);

  if (selectedDate > maxDate) {
    timeSelect.innerHTML = `<option value="">Запис доступний лише на 30 днів вперед</option>`;
    return;
  }

  if (selectedDate.getDay() === 0) {
    timeSelect.innerHTML = `<option value="">Неділя — вихідний</option>`;
    return;
  }

  for (let hour = startHour; hour < endHour; hour++) {
    for (let minute of [0, 30]) {
      const currentStart = hour * 60 + minute;
      if (date === today && currentStart < currentMinutes + 60) continue;

      const currentEnd = currentStart + duration;
      if (currentEnd > 20 * 60) continue;

      const time = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
      let available = false;

      for (const currentBarber of barberList) {
        const conflict = bookings.some(item => {
          if (item.barber !== currentBarber || item.date !== date || item.status === "Скасовано") return false;
          const existingDuration = services[item.service]?.duration ?? 40;
          const [h, m] = item.time.split(":").map(Number);
          const existingStart = h * 60 + m;
          const existingEnd = existingStart + existingDuration;
          return (currentStart < existingEnd && currentEnd > existingStart);
        });
        if (!conflict) {
          available = true;
          break;
        }
      }

      const option = document.createElement("option");
      option.value = time;
      if (available) {
        option.textContent = time;
      } else {
        option.textContent = `${time} - ЗАЙНЯТО`;
        option.disabled = true;
      }
      timeSelect.appendChild(option);
    }
  }
}

function getTodayISO() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function normalizePhone(value) {
  const cleaned = String(value || "").replace(/\s+/g, "").replace(/-/g, "");
  if (cleaned.startsWith("+")) return cleaned;
  if (cleaned.startsWith("0")) return "+38" + cleaned;
  if (cleaned.startsWith("38")) return "+" + cleaned;
  return cleaned;
}

function isValidPhone(value) {
  return /^\+?(\d){10,15}$/.test(normalizePhone(value));
}

function setError(id, visible) {
  const el = document.getElementById(id);
  if (el) el.style.display = visible ? "block" : "none";
}

function showStatus(success = true) {
  const successBox = document.getElementById("statusSuccess");
  const errorBox = document.getElementById("statusError");
  if (successBox) successBox.style.display = success ? "block" : "none";
  if (errorBox) errorBox.style.display = success ? "none" : "block";
}

function initHeader() {
  const button = document.getElementById("menuToggle");
  const menu = document.getElementById("mobileNav");
  if (!button || !menu) return;
  button.addEventListener("click", () => {
    menu.classList.toggle("open");
  });
}

function initSharedUI() {
  const button = document.getElementById("menuToggle");
  const menu = document.getElementById("mobileNav");
  if (button && menu) {
    // Використовуємо onclick, щоб уникнути дублювання подій
    button.onclick = () => menu.classList.toggle("open");
  }

  const path = window.location.pathname;
  const page = path.split("/").pop() || "index.html";

  document.querySelectorAll('.desktop-nav a, .mobile-nav a').forEach(link => {
    link.classList.remove('active'); 
    if (link.getAttribute('href') === page) {
      link.classList.add('active'); 
    }
  });

  const yearNode = document.getElementById("year");
  if (yearNode) {
    yearNode.textContent = new Date().getFullYear();
  }
}

function createStatBox(label, value) {
  const div = document.createElement("div");
  div.className = "stat-box";
  div.innerHTML = `<strong>${value}</strong><span>${label}</span>`;
  return div;
}

function renderQueueStats(bookings) {
  const statsNode = document.getElementById("queueStats");
  if (!statsNode || !Array.isArray(bookings)) return;

  const total = bookings.length;
  const newCount = bookings.filter(item => item.status === "Новий").length;
  const confirmed = bookings.filter(item => item.status === "Підтверджено").length;
  const finished = bookings.filter(item => item.status === "Завершено").length;

  statsNode.innerHTML = "";
  statsNode.append(
    createStatBox("Усього записів", total),
    createStatBox("Нові", newCount),
    createStatBox("Підтверджені", confirmed),
    createStatBox("Завершені", finished)
  );
}


async function initBookingPage() {
  const form = document.getElementById("bookingForm");
  if (!form) return;

  const dateInput = document.getElementById("date");
  if (dateInput) dateInput.min = getTodayISO();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showStatus(true);
    if (document.getElementById("statusSuccess")) document.getElementById("statusSuccess").style.display = "none";
    if (document.getElementById("statusError")) document.getElementById("statusError").style.display = "none";

    let barber = (document.getElementById("Master")?.value || "").trim();
    const service = (document.getElementById("service")?.value || "").trim();
    const date = (document.getElementById("date")?.value || "").trim();
    const time = (document.getElementById("time")?.value || "").trim();

    if (barber === "auto") {
      const bookings = await readBookings();
      const duration = services[service]?.duration || 40;
      const allBarbers = Object.keys(barberData);

      for (const currentBarber of allBarbers) {
        const currentStart = Number(time.split(":")[0]) * 60 + Number(time.split(":")[1]);
        const currentEnd = currentStart + duration;
        const hasConflict = bookings.some(item => {
          if (item.barber !== currentBarber || item.date !== date || item.status === "Скасовано") return false;
          const existingDuration = services[item.service]?.duration || 40;
          const [h, m] = item.time.split(":").map(Number);
          const existingStart = h * 60 + m;
          const existingEnd = existingStart + existingDuration;
          return (currentStart < existingEnd && currentEnd > existingStart);
        });
        if (!hasConflict) {
          barber = currentBarber;
          break;
        }
      }
    }

    const ticketNumber = Math.floor(100000 + Math.random() * 900000).toString();
    const user = JSON.parse(localStorage.getItem("user"));

    const booking = {
      ticketNumber: ticketNumber,
      name: (document.getElementById("name")?.value || "").trim(),
      phone: normalizePhone(document.getElementById("phone")?.value || ""),
      service: (document.getElementById("service")?.value || "").trim(),
      barber: barber,
      date: (document.getElementById("date")?.value || "").trim(),
      time: (document.getElementById("time")?.value || "").trim(),
      note: (document.getElementById("note")?.value || "").trim(),
      status: "Новий",
      createdAt: new Date().toISOString(),
      userId: user ? user.id : null
    };

    const hasNameError = booking.name.length < 2;
    const hasPhoneError = !isValidPhone(booking.phone);
    const hasServiceError = !booking.service;
    const hasBarberError = !booking.barber;
    const hasDateError = !booking.date || booking.date < getTodayISO();
    const hasTimeError = !booking.time;

    setError("errName", hasNameError);
    setError("errPhone", hasPhoneError);
    setError("errService", hasServiceError);
    setError("errBarber", hasBarberError);
    setError("errDate", hasDateError);
    setError("errTime", hasTimeError);

    const isValid = !hasNameError && !hasPhoneError && !hasServiceError && !hasBarberError && !hasDateError && !hasTimeError;
    if (!isValid) return;

    try {
      const bookings = await readBookings();
      const duration = services[booking.service]?.duration || 40;
      const [newHour, newMinute] = booking.time.split(":").map(Number);
      const newStart = newHour * 60 + newMinute;
      const newEnd = newStart + duration;

      const barberBusy = bookings.some(item => {
        if (item.barber !== booking.barber || item.date !== booking.date || item.status === "Скасовано") return false;
        const existingDuration = services[item.service]?.duration || 40;
        const [h, m] = item.time.split(":").map(Number);
        const existingStart = h * 60 + m;
        const existingEnd = existingStart + existingDuration;
        return (newStart < existingEnd && newEnd > existingStart);
      });

      if (barberBusy) {
        alert("Цей барбер вже зайнятий на вибраний час!");
        return;
      }

      const submitButton = document.getElementById("submitBtn");
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.textContent = "Збереження...";
      }

      await createBookingOnServer(booking);

      const modal = document.getElementById("bookingModal");
      const bookingInfo = document.getElementById("bookingInfo");

      if (bookingInfo) {
        bookingInfo.innerHTML = `
          <p><strong>🎫 Номер квитка:</strong></p>
          <h3 style="margin-bottom:20px; color:#f5c451;">${booking.ticketNumber}</h3>
          <p><strong>👤 Ім’я:</strong> ${booking.name}</p>
          <p><strong>💈 Барбер:</strong> ${booking.barber}</p>
          <p><strong>✂️ Послуга:</strong> ${booking.service}</p>
          <p><strong>📅 Дата:</strong> ${booking.date}</p>
          <p><strong>⏰ Час:</strong> ${booking.time}</p>
        `;
      }

      if (modal) {
        modal.style.display = "flex";
        document.getElementById("closeModal").onclick = () => {
          modal.style.display = "none";
        };
      }

      form.reset();
      if (dateInput) dateInput.min = getTodayISO();
      showStatus(true);

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Зберегти запис";
      }
    } catch (error) {
      console.error(error);
      alert(error.message);
      showStatus(false);
      const submitButton = document.getElementById("submitBtn");
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Зберегти запис";
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  updateAuthUI();
  initSharedUI();
  await fetchBarbers();
  await initBookingPage();
  await initProfilePage();

  const barber = document.getElementById("Master");
  const date = document.getElementById("date");
  const service = document.getElementById("service");

  barber?.addEventListener("change", () => { updateAvailableTimes(); updateBarberInfo(); });
  date?.addEventListener("change", updateAvailableTimes);
  service?.addEventListener("change", updateAvailableTimes);

  await updateAvailableTimes();

  document.querySelectorAll(".auth-logout").forEach(btn => {
    btn.addEventListener("click", () => {
      if (confirm("Вийти з акаунту?")) {
        localStorage.removeItem("user");
        location.href = "index.html";
      }
    });
  });

  const authModal = document.getElementById("authModal");
  const authTitle = document.getElementById("authTitle");
  const authSubmit = document.getElementById("authSubmit");
  const toggleAuth = document.getElementById("toggleAuth");
  const closeAuth = document.getElementById("closeAuth");

  document.querySelectorAll(".auth-login").forEach(btn => {
    btn.addEventListener("click", () => {
      isRegisterMode = false;
      if (authTitle) authTitle.textContent = "Вхід";
      if (authSubmit) authSubmit.textContent = "Увійти";
      if (toggleAuth) toggleAuth.textContent = "Немає акаунту? Реєстрація";
      if (authModal) authModal.style.display = "flex";
    });
  });

  closeAuth?.addEventListener("click", () => {
    if (authModal) authModal.style.display = "none";
  });
});


const queueList = document.getElementById("queueList");
if (queueList) {
  const queueDate = document.getElementById("queueDate");
  const searchInput = document.getElementById("searchInput");
  const statusFilter = document.getElementById("statusFilter");
  const sortSelect = document.getElementById("sortSelect");

  const callModal = document.getElementById("callModal");
  const callTicket = document.getElementById("callTicket");
  const callText = document.getElementById("callText");
  const closeCallModal = document.getElementById("closeCallModal");

  closeCallModal?.addEventListener("click", () => {
    callModal.classList.remove("active");
  });

  window.callClient = (ticket, barber, clientName) => {
    callTicket.textContent = ticket;
    callText.innerHTML = `Клієнт <b>${clientName}</b><br>підійдіть до барбера<br><span style="color:#f3c553">${barber}</span>`;
    callModal.classList.add("active");
  };

  const today = new Date().toISOString().split("T")[0];
  if (queueDate) { queueDate.value = today; }

  async function renderQueue() {
    let bookings = await readBookings();

    if (queueDate) {
      bookings = bookings.filter(item => item.date === queueDate.value);
    }

    const search = searchInput?.value.toLowerCase();
    if (search) {
      bookings = bookings.filter(item => item.name?.toLowerCase().includes(search) || item.phone?.includes(search));
    }

    if (statusFilter && statusFilter.value !== "all") {
      bookings = bookings.filter(item => item.status === statusFilter.value);
    }

    if (sortSelect) {
      bookings.sort((a, b) => sortSelect.value === "desc" ? b.time.localeCompare(a.time) : a.time.localeCompare(b.time));
    }

    renderQueueStats(bookings);

    const activeBookings = bookings.filter(item => item.status !== "Завершено" && item.status !== "Скасовано");
    if (document.getElementById("clientsToday")) document.getElementById("clientsToday").textContent = bookings.length;
    if (document.getElementById("bookingsCount")) document.getElementById("bookingsCount").textContent = activeBookings.length;

    const activeNow = bookings.filter(item => item.status === "Обслуговується");
    if (document.getElementById("activeNow")) document.getElementById("activeNow").textContent = activeNow.length;

    const maxActive = bookings.find(item => item.barber === "Макс" && item.status === "Обслуговується");
    const artemActive = bookings.find(item => item.barber === "Артем" && item.status === "Обслуговується");
    const danyaActive = bookings.find(item => item.barber === "Даня" && item.status === "Обслуговується");

    const barberWaits = document.getElementById("barberWaits");
    if (barberWaits) {
      barberWaits.innerHTML = `
        Макс — ${maxActive ? `#${maxActive.ticketNumber} • ${maxActive.time} • ${maxActive.service}` : "вільний"}<br>
        Артем — ${artemActive ? `#${artemActive.ticketNumber} • ${artemActive.time} • ${artemActive.service}` : "вільний"}<br>
        Даня — ${danyaActive ? `#${danyaActive.ticketNumber} • ${danyaActive.time} • ${danyaActive.service}` : "вільний"}
      `;
    }

    const grouped = { "Макс": [], "Артем": [], "Даня": [] };
    bookings.forEach(item => {
      if (grouped[item.barber]) { grouped[item.barber].push(item); }
    });

    queueList.innerHTML = `
    <div class="barber-columns">
      ${Object.entries(grouped).map(([barber, list]) => `
        <div class="barber-column">
          <div class="barber-column-header">
            <div>
              <h2>${barber}</h2>
              <p>Очікування: ~${list.length * 40} хв</p>
            </div>
            <span class="barber-count">${list.length}</span>
          </div>
          <div class="barber-queue-list">
            ${list.length > 0 ? list.map((item, index) => `
              <div class="queue-card">
                <div class="queue-card-top">
                  <strong class="ticket-number">${item.ticketNumber}</strong>
                  <span class="queue-time">${item.time}</span>
                </div>
                <div class="queue-client">${item.name}</div>
                
                ${isAdmin() ? `<div class="queue-phone">${item.phone}</div>` : ""}
                
                <div class="queue-service">✂️ ${item.service}</div>
                <div class="queue-barber">👤 ${item.barber}</div>
                <div class="queue-wait">⏳ ~${(index + 1) * 40} хв</div>
                <div class="queue-booking-time">📅 ${item.date} • ${item.time}</div>
                
                <div class="queue-status-badge" data-status="${item.status}">${item.status}</div>
                
                ${isAdmin() ? `
                  <select class="queue-status-select" data-id="${item.id}">
                    <option value="Новий" ${item.status === "Новий" ? "selected" : ""}>Новий</option>
                    <option value="Підтверджено" ${item.status === "Підтверджено" ? "selected" : ""}>Підтверджено</option>
                    <option value="Обслуговується" ${item.status === "Обслуговується" ? "selected" : ""}>Обслуговується</option>
                    <option value="Завершено" ${item.status === "Завершено" ? "selected" : ""}>Завершено</option>
                    <option value="Скасовано" ${item.status === "Скасовано" ? "selected" : ""}>Скасовано</option>
                  </select>
                  <button class="queue-delete-btn" data-id="${item.id}">Видалити</button>
                  <button class="queue-call-btn" onclick="callClient('${item.ticketNumber}', '${item.barber}', '${item.name}')">Виклик</button>
                ` : ""}
              </div>
            `).join("") : `<div class="empty-state">Немає записів</div>`}
          </div>
        </div>
      `).join("")}
    </div>`;

    document.querySelectorAll(".queue-status-select").forEach(select => {
      select.addEventListener("change", async e => {
        const id = e.target.dataset.id;
        const value = e.target.value;
        console.log("Змінюю статус для ID", id, "на", value);
        const allBookings = await readBookings();
        const bookingToUpdate = allBookings.find(item => item.id == id);
        if (bookingToUpdate) {
          bookingToUpdate.status = value;
          await fetch(`/api/appointments/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bookingToUpdate)
          });
          await renderQueue();
        }
      });
    });

    document.querySelectorAll(".queue-delete-btn").forEach(button => {
      button.addEventListener("click", async e => {
        if (!confirm("Видалити запис?")) return;
        const id = e.target.dataset.id;
        await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
        await renderQueue();
      });
    });
  }

  renderQueue();
  queueDate?.addEventListener("change", renderQueue);
  searchInput?.addEventListener("input", renderQueue);
  statusFilter?.addEventListener("change", renderQueue);
  sortSelect?.addEventListener("change", renderQueue);

  setInterval(renderQueue, 5000);

}

let isRegisterMode = false;
const authSubmitBtn = document.getElementById("authSubmit");
const toggleAuthBtn = document.getElementById("toggleAuth");

authSubmitBtn?.addEventListener("click", async () => {
  const phoneInput = document.getElementById("authPhone")?.value;
  const password = document.getElementById("authPass")?.value;
  const nameInput = document.getElementById("authName")?.value || "Користувач"; 

  if (!phoneInput || !password) {
    alert("Введіть номер телефону та пароль!");
    return;
  }

  if (isRegisterMode && document.getElementById("authName")?.value.trim() === "") {
    alert("Будь ласка, введіть своє ім'я!");
    return;
  }

  const phone = normalizePhone(phoneInput);
  const endpoint = isRegisterMode ? '/api/auth/register' : '/api/auth/login';

  const payload = isRegisterMode
    ? { phone: phone, password: password, name: nameInput }
    : { phone: phone, password: password };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      if (!isRegisterMode) {
        const user = await response.json();
        localStorage.setItem("user", JSON.stringify(user));

        if (user.role === "Admin") {
          location.href = "admin.html"; 
        } else if (user.role === "Master") {
          location.href = "barber.html"; 
        } else {
          location.reload(); 
        }
      } else {
        alert("Реєстрація успішна, тепер увійдіть!");
        isRegisterMode = false;
        document.getElementById("authTitle").textContent = "Вхід";
        authSubmitBtn.textContent = "Увійти";
        toggleAuthBtn.textContent = "Немає акаунту? Реєстрація";
      }
    } else {
      const errorText = await response.text();
      alert(`Помилка: ${errorText || "Невірні дані"}`);
    }
  } catch (err) {
    console.error("Помилка з'єднання:", err);
    alert("Помилка з'єднання з сервером.");
  }
});

toggleAuthBtn?.addEventListener("click", () => {
  isRegisterMode = !isRegisterMode;
  if (authTitle) authTitle.textContent = isRegisterMode ? "Реєстрація" : "Вхід";
  if (authSubmitBtn) authSubmitBtn.textContent = isRegisterMode ? "Зареєструватися" : "Увійти";
  if (toggleAuthBtn) toggleAuthBtn.textContent = isRegisterMode ? "Вже є акаунт? Увійти" : "Немає акаунту? Реєстрація";

  const authNameInput = document.getElementById("authName");
  if (authNameInput) {
    authNameInput.style.display = isRegisterMode ? "block" : "none";
  }
});

document.querySelectorAll(".auth-login").forEach(btn => {
  btn.addEventListener("click", () => {
    isRegisterMode = false;
    if (authTitle) authTitle.textContent = "Вхід";
    if (authSubmitBtn) authSubmitBtn.textContent = "Увійти";
    if (toggleAuthBtn) toggleAuthBtn.textContent = "Немає акаунту? Реєстрація";

    const authNameInput = document.getElementById("authName");
    if (authNameInput) authNameInput.style.display = "none"; // Ховаємо

    const authModal = document.getElementById("authModal");
    if (authModal) authModal.style.display = "flex";
  });
});

async function initProfilePage() {
  const profileContainer = document.getElementById("profileBookings");
  if (!profileContainer) return; 

  const user = JSON.parse(localStorage.getItem("user"));
  if (!user) {
    profileContainer.innerHTML = "<p>Будь ласка, увійдіть в акаунт, щоб побачити свої записи.</p>";
    return;
  }

  const phoneElem = document.getElementById("profilePhone");
  if (phoneElem) {
    phoneElem.textContent = user.phone || "Невідомо";
  }

  const nameElem = document.getElementById("profileName");
  if (nameElem) {
    nameElem.textContent = user.name || "Користувач";
  }

  try {
    const response = await fetch(`/api/appointments/my/${user.id}`);
    if (!response.ok) throw new Error("Помилка завантаження");
    const myBookings = await response.json();

    if (myBookings.length === 0) {
      profileContainer.innerHTML = "<p style='color:#ccc;'>У вас поки немає записів.</p>";
      return;
    }

    profileContainer.innerHTML = myBookings.map(item => `
            <div class="profile-card" style="border: 1px solid #333; padding: 20px; border-radius: 12px; margin-bottom: 15px; background: #1a1a1a;">
                <h3 style="color: #f5c451; margin-top: 0;">Квиток #${item.ticketNumber}</h3>
                <p style="margin: 5px 0;"><strong>✂️ Послуга:</strong> ${item.service}</p>
                <p style="margin: 5px 0;"><strong>👤 Барбер:</strong> ${item.barber}</p>
                <p style="margin: 5px 0;"><strong>📅 Коли:</strong> ${item.date} о ${item.time}</p>
                <p style="margin: 5px 0;"><strong>📌 Статус:</strong> ${item.status}</p>
                
                <button class="nav-button" style="margin-top: 15px; background: #d9534f; color: white; border: none; padding: 8px 15px; cursor: pointer;" onclick="deleteMyBooking(${item.id})">Скасувати запис</button>
            </div>
        `).join("");

  } catch (error) {
    profileContainer.innerHTML = "<p style='color:red;'>Сталася помилка при завантаженні записів.</p>";
  }
}

window.deleteMyBooking = async (id) => {
  if (!confirm("Ви впевнені, що хочете скасувати цей запис?")) return;
  try {
    await fetch(`/api/appointments/${id}`, { method: 'DELETE' });
    location.reload(); 
  } catch (e) {
    alert("Помилка при скасуванні запису");
  }
};
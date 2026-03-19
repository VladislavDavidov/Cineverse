// Base API URL
const API_URL = 'http://localhost:3001/api';

// ==========================================
// ГЛОБАЛНА ЛОГИКА ЗА ВХОД И РОЛИ
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    // 1. Взимаме данните за потребителя от паметта на браузъра
    const userJson = localStorage.getItem('user');
    const navActions = document.querySelector('.nav-actions'); // Контейнерът с бутоните горе вдясно
    const navMenu = document.querySelector('header nav ul'); // Главното меню

    // Взимаме името на текущата страница (напр. "admin.html")
    const currentPage = window.location.pathname.split('/').pop();

    if (userJson) {
        // --- АКО ИМА ВЛЯЗЪЛ ПОТРЕБИТЕЛ ---
        const user = JSON.parse(userJson);

        // Заменяме бутоните Регистрация/Вход с Иконка + Име + Изход
        if (navActions) {
            navActions.innerHTML = `
                <div class="user-profile">
                    <i class="fa-solid fa-circle-user"></i>
                    <span>${user.username}</span>
                    <button onclick="logout()" class="btn-logout">Изход</button>
                </div>
            `;
        }

        // Ако потребителят НЕ Е админ, но се опитва да отвори admin.html -> Връщаме го в началото!
        if (currentPage === 'admin.html' && user.role !== 'admin') {
            window.location.href = 'index.html';
        }

        // Ако е админ, добавяме линк към Админ панела в менюто (ако вече го няма)
        if (user.role === 'admin' && navMenu && !document.getElementById('adminLink')) {
            const adminLi = document.createElement('li');
            adminLi.id = 'adminLink';
            adminLi.innerHTML = `<a href="admin.html" style="color: #ffd700; font-weight: bold;">Админ Панел</a>`;
            navMenu.appendChild(adminLi);
        }

    } else {
        // --- АКО НЯМА ВЛЯЗЪЛ ПОТРЕБИТЕЛ (ГОСТ) ---

        // Ако гост се опита да отвори admin.html -> Пращаме го да се логне
        if (currentPage === 'admin.html') {
            window.location.href = 'login.html';
        }
    }
});

// Функция за Изход (Logout)
window.logout = function () {
    localStorage.removeItem('user'); // Изтриваме данните от браузъра
    window.location.href = 'index.html'; // Връщаме го на началната страница
};

// ==========================================
// REGISTRATION LOGIC
// ==========================================
const registerForm = document.getElementById('registerForm');
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('username').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const confirm = document.getElementById('confirmPassword').value;
        const msg = document.getElementById('regMessage');

        if (password !== confirm) {
            msg.innerText = "Паролите не съвпадат!";
            return;
        }

        try {
            const response = await fetch(`${API_URL}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, email, password })
            });
            const data = await response.json();

            if (response.ok) {
                msg.style.color = "lime";
                msg.innerText = "Регистрацията е успешна! Моля, влезте.";
                registerForm.reset();
            } else {
                msg.style.color = "red";
                msg.innerText = data.error;
            }
        } catch (err) {
            console.error(err);
        }
    });
}

// ==========================================
// BOOKING & SEAT LOGIC
// ==========================================
const seatGrid = document.getElementById('seatGrid');
if (seatGrid) {
    const rows = ['A', 'B', 'C', 'D', 'E'];
    const cols = 11;
    const pricePerSeat = 12.00; // Standard price from Figma
    let selectedSeats = [];
    const showtimeId = 1; // Hardcoded for demo purposes

    // 1. Generate Seat Grid
    function renderSeats(bookedSeats) {
        seatGrid.innerHTML = '';
        rows.forEach(row => {
            for (let i = 1; i <= cols; i++) {
                const seatId = `${row}${i}`;
                const seatEl = document.createElement('div');
                seatEl.classList.add('seat');
                seatEl.innerText = seatId;

                if (bookedSeats.includes(seatId)) {
                    seatEl.classList.add('taken');
                } else {
                    seatEl.addEventListener('click', () => toggleSeat(seatEl, seatId));
                }
                seatGrid.appendChild(seatEl);
            }
        });
    }

    // 2. Fetch already booked seats
    async function loadBookedSeats() {
        try {
            const res = await fetch(`${API_URL}/bookings/${showtimeId}`);
            const booked = await res.json();
            renderSeats(booked);
            // Example data based on the figma if DB is empty:
            if (booked.length === 0) renderSeats(['A8', 'A10', 'A11', 'B4', 'C3', 'C8', 'C9', 'C10', 'D4', 'D5', 'E10']);
        } catch (e) {
            renderSeats([]);
        }
    }

    // 3. Handle Seat Selection
    function toggleSeat(seatEl, seatId) {
        if (seatEl.classList.contains('selected')) {
            seatEl.classList.remove('selected');
            selectedSeats = selectedSeats.filter(s => s !== seatId);
        } else {
            seatEl.classList.add('selected');
            selectedSeats.push(seatId);
        }
        updateBookingInfo();
    }

    // 4. Update UI Totals
    function updateBookingInfo() {
        document.getElementById('selectedSeatsList').value = selectedSeats.length > 0 ? selectedSeats.join(', ') : 'Няма';
        document.getElementById('totalPrice').innerText = (selectedSeats.length * pricePerSeat).toFixed(2) + ' €';
    }

    // 5. Submit Booking
    document.getElementById('bookBtn').addEventListener('click', async () => {
        if (selectedSeats.length === 0) return alert('Моля, изберете места!');

        try {
            const response = await fetch(`${API_URL}/bookings`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    showtimeId: showtimeId,
                    userId: 1, // Static for demo without auth token setup
                    seats: selectedSeats,
                    totalPrice: selectedSeats.length * pricePerSeat
                })
            });

            if (response.ok) {
                document.getElementById('bookingMsg').innerText = "Успешна резервация!";
                document.getElementById('bookingMsg').style.color = "lime";
                setTimeout(() => location.reload(), 1500); // Reload to show taken seats
            }
        } catch (e) {
            console.error(e);
        }
    });

    // Init
    loadBookedSeats();
}
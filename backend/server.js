const express = require('express');
const cors = require('cors');
const db = require('./database/db'); // Вмъкваме връзката с базата данни

const app = express();
const PORT = 3000;

// Middleware (Настройки)
app.use(cors()); // Позволява на фронтенда да си говори с бекенда
app.use(express.json()); // Позволява ни да четем данни във формат JSON

// ==========================================
// ТЕСТОВ ПЪТ (За проверка на връзката)
// ==========================================
app.get('/api/test-db', async (req, res) => {
    try {
        // Опитваме се да вземем филмите, които добавихме в SQL скрипта
        const [rows] = await db.query('SELECT * FROM movies');
        res.json({
            success: true,
            message: 'Връзката с базата данни е УСПЕШНА! 🚀',
            movies: rows
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ 
            success: false, 
            message: 'Грешка при свързване с базата данни.',
            error: error.message 
        });
    }
});

// ==========================================
// ВХОД НА ПОТРЕБИТЕЛ
// ==========================================
app.post('/api/login', async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Моля, попълнете всички полета.' });
    }

    try {
        // Търсим потребителя по имейл
        const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Грешен имейл или парола.' });
        }

        const user = rows[0];

        // Проверяваме паролата
        if (user.password !== password) {
            return res.status(401).json({ error: 'Грешен имейл или парола.' });
        }

        // Успех! Връщаме данните на потребителя
        res.status(200).json({
            message: 'Успешен вход!',
            user: { id: user.id, username: user.username, role: user.role }
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Сървърна грешка.' });
    }
});

// ==========================================
// 1. ПРОДАЖБА НА БИЛЕТИ (Резервиране на места)
// Изискване: "продажба на билети/заемане на места"
// ==========================================
app.post('/api/bookings', async (req, res) => {
    // Взимаме данните, които фронтендът ни изпраща (напр. от booking.html)
    const { userId, showtimeId, seats, totalPrice } = req.body;

    if (!userId || !showtimeId || !seats || seats.length === 0) {
        return res.status(400).json({ error: 'Липсват данни за резервацията.' });
    }

    try {
        // Изчисляваме цената за 1 място
        const pricePerSeat = (totalPrice / seats.length).toFixed(2);

        // Записваме всяко избрано място като отделен билет в базата данни
        for (let seat of seats) {
            await db.query(
                'INSERT INTO bookings (user_id, showtime_id, seat_number, total_price) VALUES (?, ?, ?, ?)',
                [userId, showtimeId, seat, pricePerSeat]
            );
        }

        res.status(201).json({ success: true, message: 'Успешна резервация!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Грешка при запис на резервацията.' });
    }
});

// ==========================================
// 2. СПРАВКА ЗА ЗАЕТИ МЕСТА
// Изискване: "справка за всички заети места за дадено излъчване"
// ==========================================
app.get('/api/bookings/:showtimeId', async (req, res) => {
    try {
        // Търсим всички билети за конкретна прожекция (showtimeId)
        const [rows] = await db.query(
            'SELECT seat_number FROM bookings WHERE showtime_id = ?',
            [req.params.showtimeId]
        );

        // Превръщаме резултата в прост масив (напр. ["A5", "C10", "D4"])
        const bookedSeats = rows.map(row => row.seat_number);

        res.json(bookedSeats);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Грешка при зареждане на местата.' });
    }
});

// ==========================================
// 3. СПРАВКА ЗА НАЙ-ГЛЕДАНИ ФИЛМИ
// Изискване: "справка за най-гледаните филми"
// ==========================================
app.get('/api/reports/most-watched', async (req, res) => {
    try {
        // SQL заявка, която обединява Филми -> Прожекции -> Резервации 
        // и брои колко билета има за всеки филм, след което ги подрежда в намаляващ ред.
        const query = `
            SELECT m.title AS movie_title, COUNT(b.id) AS tickets_sold
            FROM movies m
            LEFT JOIN showtimes s ON m.id = s.movie_id
            LEFT JOIN bookings b ON s.id = b.showtime_id
            GROUP BY m.id, m.title
            ORDER BY tickets_sold DESC
        `;

        const [rows] = await db.query(query);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Грешка при генериране на справката.' });
    }
});

app.listen(PORT, () => {
    console.log(`Сървърът работи успешно на http://localhost:${PORT}`);
});


document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('bookingForm');
    const submitBtn = document.getElementById('submitBtn');
    const messageDiv = document.getElementById('message');

    // GANTI INI dengan URL Web App dari Google Apps Script Anda
    const SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbxyZySK7dAfFEP9z_aRWUkYz96fVfHOSy-8TJtyW7eNOdYXbmpPJ8ErkPz6B3QloOI7/exec'; 

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        showMessage('Sedang memproses...', 'info');

        const formData = new FormData(form);
        const data = Object.fromEntries(formData.entries());

        // Validasi waktu
        if (new Date(data.jamSelesai) <= new Date(data.jamMulai)) {
            showMessage('Jam selesai harus lebih besar dari jam mulai!', 'error');
            return;
        }
        
        // Cek ketersediaan ruang sebelum mengirim
        const isAvailable = await checkRoomAvailability(data.ruang, data.jamMulai, data.jamSelesai);
        
        if (!isAvailable) {
            showMessage(`Maaf, Ruang ${data.ruang} sudah terbooking pada waktu tersebut. Silakan pilih waktu lain.`, 'error');
            return;
        }

        // Jika tersedia, kirim data
        try {
            const response = await fetch(SCRIPT_URL, {
                method: 'POST',
                body: formData
            });

            const result = await response.json();

            if (result.status === 'success') {
                showMessage(result.message, 'success');
                form.reset();
            } else {
                showMessage('Terjadi kesalahan: ' + result.message, 'error');
            }
        } catch (error) {
            showMessage('Gagal terhubung ke server. ' + error.message, 'error');
        }
    });

    async function checkRoomAvailability(roomToBook, startTimeToBook, endTimeToBook) {
        try {
            // URL untuk membaca data (menggunakan doGet)
            const readUrl = SCRIPT_URL; // URL yang sama, Apps Script akan membedakan GET/POST
            
            const response = await fetch(readUrl);
            const result = await response.json();

            if (result.status !== 'success') {
                console.error("Gagal membaca data booking:", result.message);
                return true; // Asumsikan tersedia jika gagal baca data, agar tidak blokir user
            }

            const bookings = result.data;
            const startBooked = new Date(startTimeToBook);
            const endBooked = new Date(endTimeToBook);

            for (const booking of bookings) {
                // booking[4] adalah kolom 'Ruang', booking[2] adalah 'Jam Mulai', booking[3] adalah 'Jam Selesai'
                if (booking[4] === roomToBook) {
                    const existingStart = new Date(booking[2]);
                    const existingEnd = new Date(booking[3]);

                    // Logika pengecekan tumpang tindih waktu
                    if ((startBooked < existingEnd) && (endBooked > existingStart)) {
                        return false; // Ada bentrok, ruang tidak tersedia
                    }
                }
            }

            return true; // Tidak ada bentrok, ruang tersedia
        } catch (error) {
            console.error("Error saat mengecek ketersediaan:", error);
            return true; // Asumsikan tersedia jika terjadi error
        }
    }

    function showMessage(msg, type) {
        messageDiv.textContent = msg;
        messageDiv.className = ''; // Reset class
        if (type === 'success') {
            messageDiv.classList.add('success');
        } else if (type === 'error') {
            messageDiv.classList.add('error');
        } else {
             messageDiv.style.background = '#e2e3e5';
             messageDiv.style.color = '#383d41';
        }
        messageDiv.style.display = 'block';
    }
});
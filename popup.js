// Logika JavaScript

// --- Fungsi Utilitas ---
const messageDisplay = document.getElementById('statusMessage');

function handleError(button, msg) {
    // Pastikan messageDisplay ada sebelum mencoba mengakses propertinya
    if (messageDisplay) {
        messageDisplay.textContent = "Gagal: " + msg;
        messageDisplay.classList.remove('bg-white', 'text-gray-700');
        // Gunakan kelas CSS error-message yang sudah didefinisikan di popup.html
        messageDisplay.classList.add('error-message'); 
    }
    
    if (button) {
        button.disabled = false;
        button.classList.remove('bg-gray-400');
        button.classList.add(button.getAttribute('data-initial-bg')); // Mengembalikan warna awal
    }
}

function handleSuccess(msg) {
    if (messageDisplay) {
        messageDisplay.textContent = msg;
        messageDisplay.classList.remove('error-message');
        messageDisplay.classList.add('bg-white', 'text-gray-700');
    }
}

// --- Definisi Handler Tombol ---

function handleActionButtonClick(button) {
    handleSuccess("Mengirim pesan...");
    
    button.disabled = true;
    // Menggunakan data-initial-bg untuk menghapus warna
    button.classList.remove(button.getAttribute('data-initial-bg')); 
    button.classList.add('bg-gray-400'); 

    if (typeof chrome.tabs === 'undefined' || typeof chrome.tabs.query === 'undefined') {
        handleError(button, "Chrome Tabs API tidak ditemukan.");
        return;
    }

    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
        button.disabled = false;
        button.classList.remove('bg-gray-400');
        // Mengembalikan warna awal
        button.classList.add(button.getAttribute('data-initial-bg')); 

        if (tabs.length === 0) {
            handleError(button, "Tidak ada tab aktif ditemukan.");
            return;
        }

        const activeTabId = tabs[0].id;

        chrome.tabs.sendMessage(activeTabId, { action: "highlight_text" }, (response) => {
            if (chrome.runtime.lastError) {
                handleError(null, button.dataset.errorMsg + " (Error: " + chrome.runtime.lastError.message + ")");
                return;
            }
            handleSuccess(button.dataset.successMsg);
        });
    });
}

function handleGeminiButtonClick(button) {
    const targetUrl = button.dataset.url; // Menggunakan nama variabel yang lebih umum
    
    try {
        if (typeof chrome.windows !== 'undefined' && chrome.windows.create) {
            chrome.windows.create({ url: targetUrl }, (window) => {
                if (chrome.runtime.lastError) {
                    handleError(null, "Gagal membuka jendela: " + chrome.runtime.lastError.message);
                } else {
                    handleSuccess(button.dataset.successMsg);
                }
            });
        } else if (typeof chrome.tabs !== 'undefined' && chrome.tabs.create) {
            chrome.tabs.create({ url: targetUrl }, () => {
                if (chrome.runtime.lastError) {
                    handleError(null, "Gagal membuka tab (Fallback): " + chrome.runtime.lastError.message);
                } else {
                    handleSuccess(button.dataset.successMsg + " (Fallback Tab)");
                }
            });
        } else {
            handleError(null, button.dataset.errorMsg);
        }
    } catch (e) {
        handleError(null, "Terjadi kesalahan tak terduga saat membuka URL: " + e.message);
    }
}


// --- INISIALISASI UTAMA (Setelah DOM dimuat) ---
document.addEventListener('DOMContentLoaded', () => {
    const buttonsContainer = document.getElementById('buttons-container');

    // 1. Ambil file JSON konfigurasi secara asynchronous
    fetch(chrome.runtime.getURL('buttons.json'))
        .then(response => {
            if (!response.ok) {
                throw new Error('Gagal memuat buttons.json: ' + response.statusText);
            }
            return response.json();
        })
        .then(buttonsConfig => {
            
            // 2. Loop dan BUAT ELEMEN TOMBOL SECARA DINAMIS
            buttonsConfig.forEach(config => {
                const buttonElement = document.createElement('button');
                buttonElement.id = config.id;
                buttonElement.className = 'btn'; // Menggunakan kelas CSS dasar

                // Ambil teks tombol, menggunakan label jika ada
                buttonElement.textContent = config.label || config.id;
                
                // Tentukan warna latar belakang dan handler
                let initialBgClass;
                let handlerFunction;
                
                if (config.id === 'actionButton') {
                    initialBgClass = 'bg-indigo-500';
                    handlerFunction = handleActionButtonClick;
                } else if (config.id === 'geminiButton') {
                    initialBgClass = 'bg-emerald-500';
                    handlerFunction = handleGeminiButtonClick;
                } else {
                    // Warna default untuk tombol baru
                    initialBgClass = 'bg-gray-700'; 
                    // Tombol default diasumsikan link eksternal jika ada URL
                    handlerFunction = config.url ? handleGeminiButtonClick : handleActionButtonClick; 
                }

                // Tambahkan kelas background dan data attribute
                buttonElement.classList.add(initialBgClass);
                buttonElement.setAttribute('data-initial-bg', initialBgClass);
                
                // Simpan data konfigurasi di elemen DOM
                buttonElement.dataset.successMsg = config.successMsg;
                buttonElement.dataset.errorMsg = config.errorMsg;
                if (config.url) {
                    buttonElement.dataset.url = config.url;
                }
                
                // Tambahkan event listener dengan handler yang sesuai
                if (handlerFunction) {
                    buttonElement.addEventListener('click', () => {
                        handlerFunction(buttonElement);
                    });
                }
                
                // Tambahkan tombol ke wadah di HTML
                if (buttonsContainer) {
                    buttonsContainer.appendChild(buttonElement);
                } else {
                    console.error("Wadah tombol (#buttons-container) tidak ditemukan.");
                }
            });
            
            handleSuccess("Ekstensi siap digunakan! (Tombol dinamis dimuat dari JSON)");

        })
        .catch(error => {
            console.error('Error saat memproses konfigurasi tombol:', error);
            handleError(null, 'Gagal memuat konfigurasi. Cek Konsol browser Anda.');
        });
});
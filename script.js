//Penyimpanan
let students = [];        
let currentView = [];     
let isEditing = false;
let editingNim = null;
let sortDirection = {};   
let currentPage = 1; 

// Elemen 
const form = document.getElementById('student-form');
const studentList = document.getElementById('student-list');
const searchInput = document.getElementById('search-input');
const searchBySelect = document.getElementById('search-by');
const downloadPdfBtn = document.getElementById('download-pdf-btn');
const tableHeaders = document.querySelectorAll('#student-table th[data-sort]');
const fileUpload = document.getElementById('file-upload'); 
const triggerUploadBtn = document.getElementById('trigger-upload');
const uploadArea = document.getElementById('upload-area');
const resetButton = document.getElementById('reset-form');
const submitBtn = document.querySelector('.submit-btn');

// Elemen Baru
const gambarUpload = document.getElementById('gambar-upload');
const fileStatus = document.getElementById('file-status');
const catatanTextarea = document.getElementById('catatan');
const ipkInput = document.getElementById('ipk');
const selectAllCheckbox = document.getElementById('select-all');
const deleteSelectedBtn = document.getElementById('delete-selected-btn');
const dataLimitSelect = document.getElementById('data-limit'); 
const summaryContent = document.getElementById('summary-content');
const imagePreview = document.getElementById('image-preview'); 

// Elemen Export Baru
const exportJsonBtn = document.getElementById('export-json-btn');
const exportCsvBtn = document.getElementById('export-csv-btn');
const printDataBtn = document.getElementById('print-data-btn'); 

//Utility
const normalizeNim = (nim) => (nim || '').toString().trim();
const nimEquals = (a, b) => normalizeNim(a).toLowerCase() === normalizeNim(b).toLowerCase();

const saveStudents = () => {
    localStorage.setItem('students', JSON.stringify(students));
};

const loadStudents = () => {
    const stored = localStorage.getItem('students');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            if (Array.isArray(parsed)) {
                students = parsed.map(s => ({
                    nama: s.nama || '',
                    nim: (s.nim || '').toString(),
                    prodi: s.prodi || '',
                    angkatan: (s.angkatan || '').toString(),
                    email: s.email || '',
                    ipk: s.ipk || '', 
                    skripsi: s.skripsi || '', 
                    catatan: s.catatan || '',
                    // Gambar sekarang menyimpan Data URL (Base64)
                    gambar: s.gambar || '' 
                }));
            }
        } catch (e) {
            console.warn('Gagal parse localStorage students, mereset.', e);
            students = [];
            localStorage.removeItem('students');
        }
    }
    currentView = [...students];
    renderTable();
    renderSummary(); 
};

// Fungsi untuk konversi File menjadi Data URL (Base64)
const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
        if (!file) return resolve('');
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
};

// Summary
const renderSummary = () => {
    const totalData = students.length;
    let totalIpk = 0;
    
    const prodiCount = {};
    const angkatanCount = {};
    let withCatatan = 0;
    let withGambar = 0;

    students.forEach(s => {
        // IPK
        const ipk = parseFloat(s.ipk);
        if (!isNaN(ipk) && ipk >= 0 && ipk <= 4) {
            totalIpk += ipk;
        }

        // Prodi
        const prodi = s.prodi || 'Tidak Diketahui';
        prodiCount[prodi] = (prodiCount[prodi] || 0) + 1;

        // Angkatan
        const angkatan = s.angkatan || 'Tidak Diketahui';
        angkatanCount[angkatan] = (angkatanCount[angkatan] || 0) + 1;

        // Catatan
        if (s.catatan && s.catatan.trim() !== '') {
            withCatatan++;
        }

        // Gambar (jika bukan string kosong/null)
        if (s.gambar && s.gambar.trim() !== '') {
            withGambar++;
        }
    });

    const averageIpk = totalData > 0 ? (totalIpk / totalData).toFixed(2) : '0.00';

    let html = '';

    // Statistik Utama
    html += `
        <div class="summary-item" style="grid-column: span 1 / auto;">
            <strong>${totalData}</strong>
            <small>Total Mahasiswa</small>
        </div>
        <div class="summary-item" style="grid-column: span 1 / auto;">
            <strong>${averageIpk}</strong>
            <small>Rata-rata IPK</small>
        </div>
    `;

    // Statistik Kategori Umum
    html += `
        <div class="summary-item">
            <strong>${withGambar}</strong>
            <small>Dengan Foto</small>
        </div>
        <div class="summary-item">
            <strong>${withCatatan}</strong>
            <small>Dengan Catatan</small>
        </div>
    `;

    // Statistik Detail Per Kategori
    
    // Prodi
    html += '<div style="grid-column: 1 / -1; margin-top: 15px; font-weight: 600; color: #4a4a4a;">Berdasarkan Program Studi:</div>';
    const sortedProdi = Object.entries(prodiCount).sort(([, a], [, b]) => b - a);
    sortedProdi.forEach(([prodi, count]) => {
        html += `
            <div class="summary-item">
                <strong>${count}</strong>
                <small>${prodi}</small>
            </div>
        `;
    });

    // Angkatan
    html += '<div style="grid-column: 1 / -1; margin-top: 15px; font-weight: 600; color: #4a4a4a;">Berdasarkan Angkatan:</div>';
    const sortedAngkatan = Object.entries(angkatanCount).sort((a, b) => b[0].localeCompare(a[0]));
    sortedAngkatan.forEach(([angkatan, count]) => {
        html += `
            <div class="summary-item">
                <strong>${count}</strong>
                <small>Angkatan ${angkatan}</small>
            </div>
        `;
    });

    summaryContent.innerHTML = html;
};

// Foto Placeholder/Render Base64 di Tabel
const renderImageInTable = (imageDataUrl) => {
    // Menggunakan Data URL (Base64) langsung sebagai sumber gambar
    const imgSrc = imageDataUrl && imageDataUrl !== '' ? 
        imageDataUrl : 
        'https://via.placeholder.com/40/CCCCCC/808080?text=NF'; // NF = No Foto
    
    return `<img src="${imgSrc}" alt="Foto Unggahan" class="profile-img">`;
};


//Render Tabel
const renderTable = (data = currentView) => {
    studentList.innerHTML = '';
    
    const limit = parseInt(dataLimitSelect.value);
    
    let displayData = data;
    if (limit > 0) {
        const startIndex = (currentPage - 1) * limit;
        displayData = data.slice(startIndex, startIndex + limit);
    }
    
    // Colspan = 11
    if (!displayData || displayData.length === 0) {
        studentList.innerHTML = `
            <tr>
                <td colspan="11" style="text-align:center; padding:15px; color:#888;">
                    Tidak ada data yang ditemukan.
                </td>
            </tr>
        `;
        deleteSelectedBtn.style.display = 'none';
        selectAllCheckbox.checked = false;
        return;
    }

    displayData.forEach((student) => {
        const tr = document.createElement('tr');
        const nimAttr = encodeAttr(student.nim);

        // Urutan TD sesuai dengan TH di HTML
        tr.innerHTML = `
            <td><input type="checkbox" class="row-select" data-nim="${nimAttr}"></td>
            <td>${escapeHtml(student.nama)}</td>
            <td>${escapeHtml(student.nim)}</td>
            <td>${escapeHtml(student.prodi)}</td>
            <td>${escapeHtml(student.angkatan)}</td>
            <td>${escapeHtml(student.email)}</td>
            <td>${escapeHtml(student.ipk)}</td>
            <td>${escapeHtml(student.skripsi)}</td> 
            <td>${escapeHtml(student.catatan)}</td> 
            <td>${renderImageInTable(student.gambar)}</td>
            <td>
                <div class="action-buttons">
                    <button class="edit-btn" data-action="edit" data-nim="${nimAttr}">Edit</button>
                    <button class="delete-btn" data-action="delete" data-nim="${nimAttr}">Hapus</button>
                </div>
            </td>
        `;
        studentList.appendChild(tr);
    });
    
    selectAllCheckbox.checked = false;
    toggleDeleteSelectedButton();
};

// Utilitas HTML/XSS
function escapeHtml(str) {
    if (!str && str !== 0) return '';
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
function encodeAttr(s) {
    return String(s).replace(/"/g, '&quot;');
}

//Form Reset & Data Collection
const resetFileState = () => {
    gambarUpload.value = null; 
    fileStatus.textContent = '';
    fileStatus.style.color = '#555'; 
    imagePreview.innerHTML = ''; // Bersihkan pratinjau
};

const resetFormState = () => {
    form.reset();
    resetFileState();
    isEditing = false;
    editingNim = null;
    submitBtn.textContent = 'Simpan';
    document.getElementById('nama').focus();
    
    document.getElementById('prodi').value = ""; 
};

// ASYNC: Mengumpulkan data termasuk Base64
const collectForm = async () => ({
    nama: document.getElementById('nama').value.trim(),
    nim: document.getElementById('nim').value.trim(),
    prodi: document.getElementById('prodi').value.trim(),
    angkatan: document.getElementById('angkatan-input').value.trim(),
    email: document.getElementById('email').value.trim(),
    ipk: ipkInput.value.trim(),
    skripsi: document.getElementById('skripsi').value.trim(),
    catatan: catatanTextarea.value.trim(), 
    gambarFile: gambarUpload.files[0] || null, 
    gambarDataUrl: await fileToBase64(gambarUpload.files[0]), 
});

const validateUniqueNim = (nim, ignoreNim = null) => {
    return !students.some(s => nimEquals(s.nim, nim) && !(ignoreNim && nimEquals(ignoreNim, s.nim)));
};

const onSubmit = async (e) => { 
    e.preventDefault();
    const data = await collectForm();

    // 1. Validasi Required Field
    if (!data.nama || !data.nim || !data.prodi || !data.angkatan || !data.email || !data.ipk || !data.skripsi) {
        alert('Semua field (kecuali Catatan dan Gambar) wajib diisi.');
        return;
    }

    // 2. Validasi Format NIM
    if (!/^[A-Z]\d{9}$/.test(data.nim)) {
        alert('Format NIM tidak sesuai. Harus diawali 1 huruf kapital diikuti 9 angka.');
        return;
    }

    // 3. Validasi Format Email
    if (!data.email.includes('@')) {
        alert('Format Email tidak valid. Harus mengandung karakter "@".');
        return;
    }

    // 4. Validasi Angkatan
    const angkatanNum = parseInt(data.angkatan);
    if (isNaN(angkatanNum) || angkatanNum < 2000 || angkatanNum > 2099) {
        alert('Nilai Angkatan tidak valid. Harus berupa tahun antara 2000-2099.');
        return;
    }

    // 5. Validasi IPK
    const ipkFloat = parseFloat(data.ipk);
    if (isNaN(ipkFloat) || ipkFloat < 0.00 || ipkFloat > 4.00) {
        alert('Nilai IPK tidak valid. Harus berupa desimal antara 0.00 hingga 4.00.');
        return;
    }

    // 6. Penyimpanan Gambar (Data URL)
    let finalGambar = data.gambarDataUrl; 
    if (data.gambarFile) {
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
        if (!allowedTypes.includes(data.gambarFile.type)) {
            alert('Tipe file gambar tidak didukung. Gunakan JPG, JPEG, atau PNG.');
            return;
        }
    } else if (isEditing) {
        const student = students.find(s => nimEquals(s.nim, editingNim));
        if (student) finalGambar = student.gambar;
    }


    const newData = {
        nama: data.nama,
        nim: data.nim,
        prodi: data.prodi,
        angkatan: data.angkatan,
        email: data.email,
        ipk: data.ipk, 
        skripsi: data.skripsi,
        catatan: data.catatan,
        gambar: finalGambar // Menyimpan Data URL (Base64)
    };

    if (isEditing) {
        if (!validateUniqueNim(data.nim, editingNim)) {
            alert('❗ NIM sudah terdaftar. Pilih NIM lain.');
            return;
        }
        const idx = students.findIndex(s => nimEquals(s.nim, editingNim));
        if (idx === -1) {
            alert('Data yang ingin diupdate tidak ditemukan.');
            resetFormState();
            return;
        }
        students[idx] = newData;
        saveStudents();
        applyFiltersAndSort();
        renderSummary(); 
        submitBtn.textContent = 'Simpan';
        alert('✅ Data berhasil diperbarui.');
        resetFormState();
    } else {
        if (!validateUniqueNim(data.nim)) {
            alert('❗ NIM sudah terdaftar. Silakan gunakan NIM lain.');
            return;
        }
        students.push(newData);
        saveStudents();
        applyFiltersAndSort();
        renderSummary(); 
        alert(
            `✅ Data Mahasiswa Berhasil Ditambahkan:\n\n` +
            `📌 Nama : ${data.nama}\n` +
            `🆔 NIM : ${data.nim}\n` +
            `🏫 Prodi : ${data.prodi}\n` +
            `⚖️ IPK : ${data.ipk}`
        );
        resetFormState();
    }
};

resetButton.addEventListener('click', () => {
    resetFormState();
});
form.addEventListener('submit', onSubmit);

// Pratinjau Gambar
gambarUpload.addEventListener('change', async () => {
    imagePreview.innerHTML = ''; 
    fileStatus.textContent = '';

    if (gambarUpload.files.length > 0) {
        const file = gambarUpload.files[0];
        const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];

        if (!allowedTypes.includes(file.type)) {
             fileStatus.textContent = '❌ Tipe file salah! Gunakan JPG, JPEG, atau PNG.';
             fileStatus.style.color = 'red';
             gambarUpload.value = null;
             return;
        }
        
        fileStatus.textContent = `File terpilih: ${file.name} (${(file.size / 1024 / 1024).toFixed(2)} MB)`;
        fileStatus.style.color = 'green';
        
        const base64Url = await fileToBase64(file);
        imagePreview.innerHTML = `<img src="${base64Url}" alt="Pratinjau Gambar" style="max-width: 100%; max-height: 150px; border-radius: 8px;">`;

    } else {
        fileStatus.textContent = '';
    }
});


// Edit & Delete (Single Row)
studentList.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const action = btn.dataset.action;
    const nim = btn.dataset.nim;
    if (!action || !nim) return;

    if (action === 'edit') {
        const student = students.find(s => nimEquals(s.nim, nim));
        if (!student) {
            alert('Data tidak ditemukan.');
            return;
        }
        
        // Isi form field
        document.getElementById('nama').value = student.nama;
        document.getElementById('nim').value = student.nim;
        document.getElementById('prodi').value = student.prodi; 
        document.getElementById('angkatan-input').value = student.angkatan; 
        document.getElementById('email').value = student.email; 
        ipkInput.value = student.ipk;
        document.getElementById('skripsi').value = student.skripsi;
        catatanTextarea.value = student.catatan; 
        
        // Atur status file gambar (menggunakan Data URL)
        resetFileState(); 
        if (student.gambar) {
             fileStatus.textContent = `Gambar tersimpan. (Untuk diganti, pilih file baru)`;
             fileStatus.style.color = '#555';
             imagePreview.innerHTML = `<img src="${student.gambar}" alt="Pratinjau Tersimpan" style="max-width: 100%; max-height: 150px; border-radius: 8px;">`;
        }

        isEditing = true;
        editingNim = student.nim;
        submitBtn.textContent = 'Update'; 
        document.getElementById('nama').focus();
    } else if (action === 'delete') {
        if (confirm(`Yakin ingin menghapus data dengan NIM ${nim}?`)) {
            students = students.filter(s => !nimEquals(s.nim, nim));
            saveStudents();
            applyFiltersAndSort();
            renderSummary(); 
            alert('Data dihapus.');
            if (isEditing && nimEquals(editingNim, nim)) resetFormState();
        }
    }
});

// Checkbox dan Hapus Massal
const toggleDeleteSelectedButton = () => {
    const selected = document.querySelectorAll('.row-select:checked');
    const visibleRows = document.querySelectorAll('.row-select');

    if (visibleRows.length > 0 && selected.length > 0) {
        deleteSelectedBtn.style.display = 'inline-block';
        deleteSelectedBtn.textContent = `Hapus ${selected.length} Data Terpilih`;
    } else {
        deleteSelectedBtn.style.display = 'none';
    }
    
    selectAllCheckbox.checked = visibleRows.length > 0 && selected.length === visibleRows.length;
};

// Event listeners untuk Checkbox
studentList.addEventListener('change', (e) => {
    if (e.target.classList.contains('row-select')) {
        toggleDeleteSelectedButton();
    }
});
selectAllCheckbox.addEventListener('change', (e) => {
    const isChecked = e.target.checked;
    document.querySelectorAll('.row-select').forEach(checkbox => {
        checkbox.checked = isChecked;
    });
    toggleDeleteSelectedButton();
});
deleteSelectedBtn.addEventListener('click', () => {
    const selectedNims = Array.from(document.querySelectorAll('.row-select:checked'))
                            .map(cb => cb.dataset.nim);

    if (selectedNims.length === 0) return;

    if (confirm(`Yakin ingin menghapus ${selectedNims.length} data mahasiswa terpilih?`)) {
        students = students.filter(s => 
            !selectedNims.some(nim => nimEquals(s.nim, nim))
        );
        saveStudents();
        applyFiltersAndSort();
        renderSummary(); 
        alert(`${selectedNims.length} data berhasil dihapus.`);
        resetFormState();
    }
});

// Search, Filter, Sort, dan Paginasi
const applyFiltersAndSort = () => {
    const query = searchInput.value.trim().toLowerCase();
    const searchBy = searchBySelect.value;
    
    // 1. Filter Data
    let filtered = students.filter(student => {
        if (!query) return true;
        const field = (student[searchBy] || '').toString().toLowerCase();
        return field.includes(query);
    });

    // 2. Sortir Data
    if (window.lastSortKey) {
        const key = window.lastSortKey;
        const dir = sortDirection[key] === 'asc' ? 1 : -1;
        filtered = filtered.slice().sort((a, b) => {
            if (key === 'ipk' || key === 'angkatan') {
                const na = parseFloat(a[key]);
                const nb = parseFloat(b[key]);
                if (na < nb) return -1 * dir;
                if (na > nb) return 1 * dir;
                return 0;
            }
            
            const va = (a[key] || '').toString().toLowerCase();
            const vb = (b[key] || '').toString().toLowerCase();
            if (va < vb) return -1 * dir;
            if (va > vb) return 1 * dir;
            return 0;
        });
    }

    currentView = filtered;
    currentPage = 1; 
    renderTable(currentView); 
};

searchInput.addEventListener('input', applyFiltersAndSort);
searchBySelect.addEventListener('change', applyFiltersAndSort);
dataLimitSelect.addEventListener('change', applyFiltersAndSort);

tableHeaders.forEach(header => {
    header.addEventListener('click', () => {
        const key = header.getAttribute('data-sort');
        sortDirection[key] = sortDirection[key] === 'asc' ? 'desc' : 'asc';
        window.lastSortKey = key;
        applyFiltersAndSort();
    });
});


// === LOGIKA EXPORT DAN PRINT FINAL ===

const downloadFile = (data, filename, type) => {
    const file = new Blob([data], { type: type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
};

// Fungsi untuk mendapatkan data yang perlu diekspor/cetak (Current View)
const getDataToExport = () => {
    const limit = parseInt(dataLimitSelect.value);
    return limit > 0 ? currentView.slice(0, limit) : currentView; 
};

// 1. Export JSON (Hanya mengekspor Current View)
const exportJSON = () => {
    const dataToExport = getDataToExport(); 
    if (dataToExport.length === 0) {
        alert('Tidak ada data untuk diekspor.');
        return;
    }
    // Mengekspor Data URL (Base64)
    const jsonString = JSON.stringify(dataToExport, null, 2);
    downloadFile(jsonString, 'data_mahasiswa.json', 'application/json');
};
exportJsonBtn.addEventListener('click', exportJSON);


// 2. Export CSV (Memperbaiki Export Base64)
const exportCSV = () => {
    const dataToExport = getDataToExport();
    if (dataToExport.length === 0) {
        alert('Tidak ada data untuk diekspor.');
        return;
    }
    
    // Header CSV
    const headers = ["NAMA", "NIM", "PRODI", "ANGKATAN", "EMAIL", "IPK", "JUDUL SKRIPSI", "CATATAN", "GAMBAR_BASE64"];
    
    // Konversi objek ke baris CSV
    const csvRows = dataToExport.map(row => {
        const values = [
            row.nama,
            row.nim,
            row.prodi,
            row.angkatan,
            row.email,
            row.ipk,
            row.skripsi,
            row.catatan,
            row.gambar // Data URL
        ].map(value => {
            // Perbaikan: Pastikan Data URL (value) yang panjang dan mengandung koma 
            // dilindungi oleh tanda kutip ganda
            value = String(value || '').replace(/"/g, '""');
            if (value.includes(',') || value.includes('\n') || value.includes('base64')) { 
                value = `"${value}"`; 
            }
            return value;
        });
        return values.join(',');
    });

    const csvString = [headers.join(','), ...csvRows].join('\n');
    downloadFile(csvString, 'data_mahasiswa.csv', 'text/csv;charset=utf-8;');
};
exportCsvBtn.addEventListener('click', exportCSV);


// 4. Print (Langsung Cetak PDF Current View)
const printData = () => {
    downloadPDF(true); // Memanggil fungsi downloadPDF dengan flag cetak
};
printDataBtn.addEventListener('click', printData);


// Export PDF (Final: Menyematkan Gambar Base64 ke dalam PDF)
const downloadPDF = (isPrint = false) => {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF('landscape'); 
    
    const dataToExport = getDataToExport(); 

    if (dataToExport.length === 0) {
        alert('Tidak ada data untuk dicetak/diekspor.');
        return;
    }

    doc.text('Data Mahasiswa', 14, 15);

    // Header untuk Export PDF (menambahkan kolom Foto/Gambar)
    const head = [['No.', 'Nama', 'NIM', 'Prodi', 'Angkatan', 'Email', 'IPK', 'Judul Skripsi', 'Catatan', 'Foto']]; 
    
    // Konversi data: menyertakan Data URL untuk penyematan gambar
    const body = dataToExport.map((s, i) => [
        (i + 1).toString(),
        s.nama,
        s.nim,
        s.prodi,
        s.angkatan,
        s.email,
        s.ipk, 
        s.skripsi,
        s.catatan,
        s.gambar // Mengirim Data URL (Base64) ke body
    ]);

    doc.autoTable({
        head: head,
        body: body,
        startY: 22,
        styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
        headStyles: { fillColor: [230, 230, 230], fontStyle: 'bold' },
        columnStyles: {
            0: { cellWidth: 8 },  // No
            1: { cellWidth: 25 }, // Nama
            2: { cellWidth: 15 }, // NIM
            3: { cellWidth: 20 }, // Prodi
            4: { cellWidth: 12 }, // Angkatan
            5: { cellWidth: 30 }, // Email
            6: { cellWidth: 10 }, // IPK
            7: { cellWidth: 45 }, // Judul Skripsi
            8: { cellWidth: 25 }, // Catatan
            // *** PERHATIAN: Diperlukan cellHeight agar gambar bisa disematkan ***
            9: { cellWidth: 15, cellHeight: 15 } 
        },
        // Hook untuk menambahkan gambar Base64 ke dalam sel
        didDrawCell: (data) => {
            if (data.section === 'body' && data.column.index === 9) {
                // Kolom ke-9 (index 9) adalah kolom foto
                const imgData = data.cell.raw;
                
                // Pastikan kita memiliki data Base64
                if (typeof imgData === 'string' && imgData.startsWith('data:image')) {
                    const finalWidth = 12; // Ukuran gambar yang diinginkan dalam PDF (mm)
                    const finalHeight = 12; 
                    
                    doc.addImage(imgData, 'JPEG', 
                        data.cell.x + (data.cell.width - finalWidth) / 2, // Tengah horizontal
                        data.cell.y + (data.cell.height - finalHeight) / 2, // Tengah vertikal
                        finalWidth, 
                        finalHeight
                    );
                }
                
                // Hapus Data URL string dari teks sel agar tidak tercetak (Ini adalah perbaikan utama)
                // Memastikan teks sel dikosongkan setelah mencoba menyematkan gambar
                data.cell.text = []; 
            }
        },
        // Hook ini diperlukan untuk memastikan tinggi baris benar untuk gambar
        didParseCell: (data) => {
            if (data.section === 'body' && data.column.index === 9 && data.cell.raw && data.cell.raw.startsWith('data:image')) {
                 // Ganti konten teks sel menjadi kosong agar tidak tercetak panjang
                data.cell.text = []; 
            }
        }
    });

    if (isPrint) {
        doc.autoPrint();
        // Menggunakan output bloburl lebih disarankan untuk cetak otomatis di browser
        window.open(doc.output('bloburl'), '_blank'); 
    } else {
        doc.save('data-mahasiswa.pdf');
    }
};

downloadPdfBtn.addEventListener('click', () => downloadPDF(false));


//upload file (Excel/CSV) - Hanya dapat mengimpor field teks lainnya
const allowedExt = ['.csv', '.xlsx', '.xls'];
const isAllowedFile = (file) => {
    const name = file.name.toLowerCase();
    return allowedExt.some(ext => name.endsWith(ext));
};

const handleFileUpload = (event) => {
    const file = event.target.files ? event.target.files[0] : event.dataTransfer && event.dataTransfer.files[0];
    if (!file) return;
    if (!isAllowedFile(file)) {
        alert('Tipe file tidak didukung. Gunakan .csv, .xls, atau .xlsx.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            // Memastikan library XLSX tersedia
            if (typeof XLSX === 'undefined') {
                alert('Library XLSX tidak dimuat. Pastikan Anda terhubung ke internet.');
                return;
            }

            const data = new Uint8Array(e.target.result);
            const workbook = XLSX.read(data, { type: 'array' });

            const firstSheet = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheet];
            const raw = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

            if (!raw || raw.length < 2) {
                alert('File kosong atau tidak memiliki data.');
                return;
            }

            const headersRow = raw[0].map(h => (h || '').toString().trim().toLowerCase());
            const getHeaderIndex = (keywords) => {
                for (let keyword of keywords) {
                    const idx = headersRow.findIndex(h => h.includes(keyword));
                    if (idx !== -1) return idx;
                }
                return -1;
            };

            // Indeks Header
            const idxNama = getHeaderIndex(['nama', 'name']);
            const idxNim = getHeaderIndex(['nim']);
            const idxProdi = getHeaderIndex(['prodi', 'program studi', 'major']);
            const idxAngkatan = getHeaderIndex(['angkatan', 'tahun']);
            const idxEmail = getHeaderIndex(['email', 'surel']);
            const idxIpk = getHeaderIndex(['ipk', 'gpa']); 
            const idxJudul = getHeaderIndex(['judul', 'skripsi', 'title']);
            const idxCatatan = getHeaderIndex(['catatan', 'notes']);

            if (idxNama === -1 || idxNim === -1 || idxProdi === -1 || idxAngkatan === -1) {
                alert('Header yang dibutuhkan (Nama, NIM, Prodi, Angkatan) tidak ditemukan. Pastikan header sesuai.');
                return;
            }

            const rows = raw.slice(1);
            let added = 0;
            rows.forEach(row => {
                if (!row || row.length === 0) return;
                
                // Pastikan NIM adalah string yang valid
                const nim = (row[idxNim] || '').toString().trim();
                if (!nim) return;

                const newStudent = {
                    nama: (row[idxNama] || '').toString().trim(),
                    nim: nim,
                    prodi: (row[idxProdi] || '').toString().trim(),
                    angkatan: (row[idxAngkatan] || '').toString().trim(),
                    email: idxEmail !== -1 ? (row[idxEmail] || '').toString().trim() : '',
                    ipk: idxIpk !== -1 ? (row[idxIpk] || '').toString().trim() : '', 
                    skripsi: idxJudul !== -1 ? (row[idxJudul] || '').toString().trim() : '',
                    catatan: idxCatatan !== -1 ? (row[idxCatatan] || '').toString().trim() : '',
                    gambar: '' // Gambar TIDAK diimpor dari Excel/CSV
                };
                
                // Validasi saat import (minimal)
                if (newStudent.email && !newStudent.email.includes('@')) {
                     newStudent.email = '';
                }
                const importedIpk = parseFloat(newStudent.ipk);
                if (newStudent.ipk && (isNaN(importedIpk) || importedIpk < 0 || importedIpk > 4)) {
                    newStudent.ipk = '';
                }

                if (validateUniqueNim(newStudent.nim)) {
                    students.push(newStudent);
                    added++;
                }
            });

            if (added > 0) {
                saveStudents();
                applyFiltersAndSort();
                renderSummary(); // Update summary
                alert(`Data berhasil diunggah. Ditambahkan ${added} baris baru. (Gambar harus diunggah manual)`);
            } else {
                alert('Tidak ada data baru yang berhasil ditambahkan (kemungkinan NIM sudah ada atau data tidak lengkap).');
            }
        } catch (err) {
            console.error(err);
            alert('Terjadi kesalahan saat membaca file. Pastikan format file benar.');
        }
    };

    reader.onerror = () => {
        alert('Gagal membaca file.');
    };

    reader.readAsArrayBuffer(file);
};

fileUpload.addEventListener('change', handleFileUpload);
triggerUploadBtn.addEventListener('click', () => fileUpload.click());

// Drag & Drop event listener untuk Excel/CSV upload
uploadArea.addEventListener('click', () => fileUpload.click());
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('dragover');
});
uploadArea.addEventListener('dragleave', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
});
uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (!file) return;
    if (!isAllowedFile(file)) {
        alert('Tipe file tidak didukung.');
        return;
    }
    fileUpload.files = e.dataTransfer.files;
    handleFileUpload({ target: fileUpload, dataTransfer: e.dataTransfer });
});

document.addEventListener('DOMContentLoaded', () => {
    loadStudents();
    dataLimitSelect.value = '10'; 
    document.getElementById('nama').focus();
});
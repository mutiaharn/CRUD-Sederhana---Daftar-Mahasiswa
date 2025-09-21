// Kita simpan data mahasiswa dalam array global
let students = [];
let sortDirection = {};

// Ambil elemen-elemen penting dari DOM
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

// Fungsi untuk menyimpan data ke Local Storage
const saveStudents = () => {
    localStorage.setItem('students', JSON.stringify(students));
};

// Fungsi untuk mengambil data dari Local Storage saat halaman dimuat
const loadStudents = () => {
    const storedStudents = localStorage.getItem('students');
    if (storedStudents) {
        students = JSON.parse(storedStudents);
        renderTable();
    }
};

// Fungsi untuk menampilkan data di tabel
const renderTable = (data = students) => {
    // Kosongkan tabel sebelum diisi ulang
    studentList.innerHTML = '';
    
    // Looping data mahasiswa dan buat baris tabel
    data.forEach((student, index) => {
        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${index + 1}</td>
            <td>${student.nama}</td>
            <td>${student.nim}</td>
            <td>${student.skripsi}</td>
            <td>
                <div class="action-buttons">
                    <button class="edit-btn" onclick="editStudent(${student.nim})">Edit</button>
                    <button class="delete-btn" onclick="deleteStudent(${student.nim})">Hapus</button>
                </div>
            </td>
        `;
        studentList.appendChild(row);
    });
};

// Fungsi untuk menambahkan data baru dari form
const addStudent = (event) => {
    // Cegah form dari reload halaman
    event.preventDefault();

    const newStudent = {
        nama: document.getElementById('nama').value.trim(),
        nim: document.getElementById('nim').value.trim(),
        skripsi: document.getElementById('skripsi').value.trim(),
    };

    // Cek apakah NIM sudah ada
    const existingStudent = students.find(s => s.nim === newStudent.nim);
    if (existingStudent) {
        alert('NIM sudah terdaftar. Silakan gunakan NIM lain.');
        return;
    }

    students.push(newStudent);
    saveStudents();
    renderTable();
    form.reset();
};

// Fungsi untuk mengedit data mahasiswa
const editStudent = (nim) => {
    const studentToEdit = students.find(s => s.nim === nim);
    if (studentToEdit) {
        // Isi form dengan data yang mau diedit
        document.getElementById('nama').value = studentToEdit.nama;
        document.getElementById('nim').value = studentToEdit.nim;
        document.getElementById('skripsi').value = studentToEdit.skripsi;

        // Ganti tombol submit jadi update
        const submitBtn = document.querySelector('.submit-btn');
        submitBtn.textContent = 'Update';
        
        form.onsubmit = (event) => {
            event.preventDefault();
            // Update data di array
            studentToEdit.nama = document.getElementById('nama').value.trim();
            studentToEdit.nim = document.getElementById('nim').value.trim();
            studentToEdit.skripsi = document.getElementById('skripsi').value.trim();
            
            saveStudents();
            renderTable();
            
            // Kembalikan form ke kondisi awal
            form.reset();
            submitBtn.textContent = 'Submit';
            form.onsubmit = addStudent;
        };
    }
};

// Fungsi untuk menghapus data mahasiswa
const deleteStudent = (nim) => {
    if (confirm('Yakin ingin menghapus data ini?')) {
        students = students.filter(s => s.nim !== nim);
        saveStudents();
        renderTable();
    }
};

// Fungsi untuk mencari data
const searchData = () => {
    const query = searchInput.value.toLowerCase();
    const searchBy = searchBySelect.value;

    const filteredStudents = students.filter(student => {
        // Cek apakah data mahasiswa sesuai dengan kriteria pencarian
        if (searchBy === 'nama') {
            return student.nama.toLowerCase().includes(query);
        } else if (searchBy === 'nim') {
            return student.nim.toLowerCase().includes(query);
        } else if (searchBy === 'skripsi') {
            return student.skripsi.toLowerCase().includes(query);
        }
        return false;
    });
    renderTable(filteredStudents);
};

// Fungsi untuk mengurutkan data
const sortData = (key) => {
    // Balik arah pengurutan setiap kali diklik
    sortDirection[key] = sortDirection[key] === 'asc' ? 'desc' : 'asc';

    // Mengurutkan array students
    students.sort((a, b) => {
        const valA = a[key].toLowerCase();
        const valB = b[key].toLowerCase();

        if (valA < valB) {
            return sortDirection[key] === 'asc' ? -1 : 1;
        }
        if (valA > valB) {
            return sortDirection[key] === 'asc' ? 1 : -1;
        }
        return 0;
    });

    renderTable();
};

// Fungsi untuk mengunduh tabel sebagai PDF
const downloadPDF = () => {
    // Menggunakan library jsPDF
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    doc.text('Data Mahasiswa', 14, 15);

    // Ambil data dari tabel yang sedang ditampilkan (sudah difilter/sort)
    const tableData = document.getElementById('student-list');
    const rows = tableData.querySelectorAll('tr');
    
    let filteredStudents = [];
    rows.forEach(row => {
        const cells = row.querySelectorAll('td');
        if (cells.length > 0) {
            filteredStudents.push([
                cells[0].textContent, // No.
                cells[1].textContent, // Nama
                cells[2].textContent, // NIM
                cells[3].textContent  // Judul Skripsi
            ]);
        }
    });

    // Menggunakan plugin autoTable untuk membuat tabel di PDF
    doc.autoTable({
        head: [['No.', 'Nama', 'NIM', 'Judul Skripsi']],
        body: filteredStudents,
    });

    doc.save('data-mahasiswa.pdf');
};

// Fungsi untuk mengunggah dan membaca file Excel/CSV
const handleFileUpload = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();

    reader.onload = (e) => {
        const data = e.target.result;
        const workbook = XLSX.read(data, { type: 'binary' });
        
        // Ambil data dari sheet pertama
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Konversi data sheet ke format JSON
        const rawData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
        
        // Asumsi baris pertama adalah header, dan baris selanjutnya adalah data
        const headers = rawData[0];
        const newData = rawData.slice(1).map(row => {
            return {
                nama: row[headers.indexOf('Nama')],
                nim: row[headers.indexOf('NIM')],
                skripsi: row[headers.indexOf('Judul Skripsi')]
            };
        });

        // Gabungkan data baru ke data yang sudah ada, hindari duplikasi NIM
        newData.forEach(newStudent => {
            if (newStudent.nim && !students.some(s => s.nim === newStudent.nim)) {
                students.push(newStudent);
            }
        });
        
        saveStudents();
        renderTable();
        alert('Data berhasil diunggah!');
    };

    reader.readAsBinaryString(file);
};

// Listener untuk event-event
document.addEventListener('DOMContentLoaded', loadStudents);
form.addEventListener('submit', addStudent);
searchInput.addEventListener('input', searchData);
searchBySelect.addEventListener('change', searchData);
downloadPdfBtn.addEventListener('click', downloadPDF);
fileUpload.addEventListener('change', handleFileUpload);

// Listener untuk sorting tabel
tableHeaders.forEach(header => {
    header.addEventListener('click', () => {
        const sortKey = header.getAttribute('data-sort');
        sortData(sortKey);
    });
});

// Listener untuk klik pada area upload
uploadArea.addEventListener('click', () => {
    fileUpload.click();
});
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.add('dragover');
});
uploadArea.addEventListener('dragleave', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove('dragover');
});
uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    uploadArea.classList.remove('dragover');
    fileUpload.files = e.dataTransfer.files;
    handleFileUpload({ target: fileUpload });
});

// Listener untuk tombol reset form
resetButton.addEventListener('click', () => {
    form.reset();
    const submitBtn = document.querySelector('.submit-btn');
    submitBtn.textContent = 'Submit';
    form.onsubmit = addStudent;
});
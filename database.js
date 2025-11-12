const { Sequelize } = require('sequelize');

// --- KONFIGURASI DATABASE ---
// Ganti 'root' dan '' (password kosong) sesuai dengan setup XAMPP/MySQL Anda
const sequelize = new Sequelize('db_iot_uts', 'root', '', {
  host: 'localhost',
  dialect: 'mysql'
});

// Tes koneksi
async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log('Koneksi Database (MySQL + Sequelize) berhasil.');
  } catch (error) {
    console.error('Tidak dapat terhubung ke database:', error);
  }
}

testConnection();

module.exports = sequelize;
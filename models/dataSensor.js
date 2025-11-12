const { DataTypes } = require('sequelize');
const sequelize = require('../database'); // Impor koneksi

const DataSensor = sequelize.define('DataSensor', {
  // Model attributes are defined here
  id: {
    type: DataTypes.BIGINT,
    autoIncrement: true,
    primaryKey: true
  },
  suhu: {
    type: DataTypes.DOUBLE,
    allowNull: false
  },
  humidity: {
    type: DataTypes.DOUBLE,
    allowNull: false
  },
  lux: {
    type: DataTypes.INTEGER,
    allowNull: true // Bisa jadi null jika sensor gagal
  }
  // Kolom timestamp (createdAt dan updatedAt)
  // otomatis ditambahkan oleh Sequelize
}, {
  tableName: 'data_sensor', // Nama tabel di database
  timestamps: true // Menggunakan createdAt (sebagai timestamp) dan updatedAt
});

// Sinkronkan model dengan DB (membuat tabel jika belum ada)
DataSensor.sync();

module.exports = DataSensor;
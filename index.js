const express = require('express');
const http = require('http');
const { Server } = require("socket.io");
const mqtt = require('mqtt');
const { Op } = require('sequelize');

// Impor database & model
const sequelize = require('./database');
const DataSensor = require('./models/dataSensor');

// --- KONFIGURASI SERVER ---
const app = express();
const httpServer = http.createServer(app);
const io = new Server(httpServer);
const PORT = 3000; // Server akan berjalan di http://localhost:3000

// --- KONEKSI MQTT (Soal 2b) ---
const MQTT_BROKER = 'mqtt://broker.hivemq.com';
const MQTT_TOPIC_DATA = 'iot/uts/if/data';
const MQTT_TOPIC_KONTROL = 'iot/uts/if/kontrol'; // Topik kontrol

const mqttClient = mqtt.connect(MQTT_BROKER);

mqttClient.on('connect', () => {
  console.log('Terhubung ke MQTT Broker (HiveMQ).');
  // Subscribe ke topik data dari Wokwi
  mqttClient.subscribe(MQTT_TOPIC_DATA, (err) => {
    if (!err) {
      console.log(`Berhasil subscribe ke topik: ${MQTT_TOPIC_DATA}`);
    }
  });
});

// Listener saat ada pesan masuk dari Wokwi
mqttClient.on('message', async (topic, payload) => {
  if (topic === MQTT_TOPIC_DATA) {
    try {
      const data = JSON.parse(payload.toString());
      console.log('Data diterima dari Wokwi:', data);

      // 1. Simpan ke Database (untuk Soal 2a)
      const sensorBaru = await DataSensor.create({
        suhu: data.suhu,
        humidity: data.humidity,
        lux: data.lux
      });
      console.log('Data disimpan ke DB:', sensorBaru.toJSON());

      // 2. Siarkan ke Frontend via WebSocket (untuk Soal 2b)
      io.emit('sensor', data); // 'sensor' adalah nama event

    } catch (e) {
      console.error('Gagal memproses/menyimpan data:', e.message);
    }
  }
});

// --- KONEKSI WEBSOCKET (Soal 2b) ---
io.on('connection', (socket) => {
  console.log('Frontend terhubung via WebSocket.');

  // Terima perintah kontrol lampu dari frontend
  socket.on('kontrol-lampu', (msg) => { 
    console.log(`Perintah Lampu diterima dari Web: ${msg}`);
    // Kirim perintah ke Wokwi via MQTT
    mqttClient.publish(MQTT_TOPIC_KONTROL, msg); 
  });
});

// --- API & STATIC SERVER ---
app.use(express.static('public')); // Menyajikan file dari folder 'public'

// API Endpoint untuk SOAL 2a
app.get('/api/stats', async (req, res) => {
  try {
    // 1. Ambil data agregat
    const suhumax = await DataSensor.max('suhu');
    const suhumin = await DataSensor.min('suhu');
    const sumSuhu = await DataSensor.sum('suhu');
    const countSuhu = await DataSensor.count();
    const suhurata = (countSuhu > 0) ? (sumSuhu / countSuhu) : 0;

    // 2. Ambil data 'nilai_suhu_max_humid_max'
    // (Asumsi: cari data di mana suhu adalah max)
    const maxRecords = await DataSensor.findAll({
      where: {
        suhu: suhumax
      }
    });

    // 3. Format data sesuai permintaan Soal 2a [cite: 30-56]
    const response = {
      suhumax: suhumax,
      suhumin: suhumin,
      suhurata: suhurata,
      nilai_suhu_max_humid_max: maxRecords.map(record => ({
        idx: record.id,
        suhun: record.suhu,
        humid: record.humidity,
        kecerahan: record.lux,
        timestamp: record.createdAt // Gunakan createdAt dari Sequelize
      })),
      // TODO: Anda harus menambahkan kueri untuk "month_year_max"
      month_year_max: [
        { month_year: "9-2010" }, // Data contoh
        { month_year: "5-2011" }  // Data contoh
      ]
    };

    res.json(response);

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Menjalankan server
httpServer.listen(PORT, () => {
  console.log(`Server berjalan di http://localhost:${PORT}`);
  console.log('Dashboard Real-time: http://localhost:3000/dashboard.html');
  console.log('Halaman Stats JSON: http://localhost:3000/stats.html');
  console.log('API JSON mentah: http://localhost:3000/api/stats');
});
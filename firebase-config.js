/**
 * การตั้งค่า Firebase (Realtime Database)
 * ลิงก์ Database: https://math-50c44-default-rtdb.firebaseio.com/
 *
 * ค่าต่อไปนี้ต้องไป copy จาก Firebase Console:
 * 1. เปิด https://console.firebase.google.com/ → เลือกโปรเจกต์ (math-50c44)
 * 2. ไปที่ ⚙️ Project settings → ส่วน "Your apps" → ถ้ายังไม่มีเว็บ ให้กดเพิ่มแอป (</> Web)
 * 3. Copy ค่า config มาใส่ด้านล่าง (apiKey, authDomain, storageBucket, messagingSenderId, appId)
 */
window.FIREBASE_CONFIG = {
  apiKey: "ใส่_apiKey_จาก_Firebase_Console",
  authDomain: "math-50c44.firebaseapp.com",
  databaseURL: "https://math-50c44-default-rtdb.firebaseio.com",
  projectId: "math-50c44",
  storageBucket: "math-50c44.firebasestorage.app",
  messagingSenderId: "ใส่_messagingSenderId",
  appId: "ใส่_appId_จาก_Firebase_Console"
};

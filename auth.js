/**
 * ระบบล็อกอินด้วยเลขประจำตัวในโรงเรียน (เก็บใน localStorage / sessionStorage)
 * ใช้เฉพาะฝั่งเว็บ ไม่มีเซิร์ฟเวอร์ - สำหรับใช้ในโรงเรียนเท่านั้น
 */
(function() {
  const USERS_KEY = 'exchange_users';
  const CURRENT_USER_KEY = 'exchange_currentUser';

  function getUsers() {
    try {
      var raw = localStorage.getItem(USERS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function setUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function encodePassword(password) {
    return btoa(unescape(encodeURIComponent('x' + password + 'school')));
  }

  function checkPassword(inputPassword, storedEncoded) {
    return encodePassword(inputPassword) === storedEncoded;
  }

  window.Auth = {
    /** สร้างรหัส (ลงทะเบียน) ด้วยเลขประจำตัว + รหัสผ่าน */
    register: function(schoolId, password, name) {
      schoolId = String(schoolId).trim();
      if (!schoolId) return { ok: false, message: 'กรุณากรอกเลขประจำตัว' };
      if (!password || password.length < 4) return { ok: false, message: 'รหัสผ่านต้องอย่างน้อย 4 ตัว' };
      var users = getUsers();
      if (users[schoolId]) return { ok: false, message: 'เลขประจำตัวนี้มีรหัสอยู่แล้ว ให้เข้าสู่ระบบแทน' };
      users[schoolId] = { password: encodePassword(password), name: (name || '').trim() };
      setUsers(users);
      return { ok: true };
    },

    /** เข้าสู่ระบบด้วยเลขประจำตัว + รหัสผ่าน */
    login: function(schoolId, password) {
      schoolId = String(schoolId).trim();
      var users = getUsers();
      var user = users[schoolId];
      if (!user || !checkPassword(password, user.password))
        return { ok: false, message: 'เลขประจำตัวหรือรหัสผ่านไม่ถูกต้อง' };
      var current = { schoolId: schoolId, name: user.name || '' };
      sessionStorage.setItem(CURRENT_USER_KEY, JSON.stringify(current));
      return { ok: true, user: current };
    },

    /** ออกจากระบบ */
    logout: function() {
      sessionStorage.removeItem(CURRENT_USER_KEY);
    },

    /** ดึงข้อมูลผู้ใช้ที่ล็อกอินอยู่ */
    getCurrentUser: function() {
      try {
        var raw = sessionStorage.getItem(CURRENT_USER_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch (e) {
        return null;
      }
    },

    /** ตรวจว่าได้ล็อกอินแล้วหรือยัง */
    isLoggedIn: function() {
      return !!this.getCurrentUser();
    },

    /** ถ้ายังไม่ล็อกอิน ให้ redirect ไปหน้า login */
    requireLogin: function(loginUrl) {
      loginUrl = loginUrl || 'login.html';
      if (!this.isLoggedIn()) {
        window.location.href = loginUrl;
        return false;
      }
      return true;
    }
  };
})();

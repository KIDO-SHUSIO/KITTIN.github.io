/* =========================================
   ส่วนตั้งค่าและการเชื่อมต่อ Firebase
   ========================================= */

// 1. ใส่ Config ของคุณที่นี่
const firebaseConfig = {
  apiKey: "AIzaSyCmDBt1LJLWUEljGQVjYcaJ5FJRm9pcM_k",
  authDomain: "wedappis.firebaseapp.com",
  databaseURL: "https://wedappis-default-rtdb.firebaseio.com",
  projectId: "wedappis",
  storageBucket: "wedappis.firebasestorage.app",
  messagingSenderId: "838403173250",
  appId: "1:838403173250:web:1f5fc5786c6c1104c4bd9b",
  measurementId: "G-F73HSEZBBW"
};

// 2. เริ่มต้น Firebase
try {
    firebase.initializeApp(firebaseConfig);
    console.log("Firebase Connected Successfully");
} catch (e) {
    console.error("Firebase Error:", e);
}

const db = firebase.database();
const dbRef = db.ref('school_club_data'); // ชื่อโหนดหลักใน Database

const defaultConfig = {
  system_title: 'ระบบสมัครชุมนุม',
  welcome_message: 'ยินดีต้อนรับสู่',
  primary_color: '#667eea',
  secondary_color: '#764ba2',
  // ลองใช้รูปนี้เทสดูก่อนครับ (รูปไอคอนโรงเรียนฟรี)
  school_logo: 'https://cdn-icons-png.flaticon.com/512/1046/1046357.png' 
};

// สร้าง Interface เชื่อมต่อ Database ให้เหมือน SDK เดิม
window.dataSdk = {
  init: async (handler) => {
    // ฟังการเปลี่ยนแปลงข้อมูลแบบ Realtime (onValue)
    dbRef.on('value', (snapshot) => {
      const dataObj = snapshot.val();
      // แปลง Object จาก Firebase ให้เป็น Array ที่ระบบเราเข้าใจ
      const dataArray = dataObj ? Object.values(dataObj) : [];
      handler.onDataChanged(dataArray);
    });
    return { isOk: true };
  },
  create: async (item) => {
    try {
      // ใช้ item.id เป็น Key ในการเก็บข้อมูลเพื่อให้ค้นหาง่าย
      await dbRef.child(item.id).set(item);
      return { isOk: true };
    } catch (e) {
      console.error(e);
      return { isOk: false };
    }
  },
  update: async (item) => {
    try {
      await dbRef.child(item.id).update(item);
      return { isOk: true };
    } catch (e) {
      console.error(e);
      return { isOk: false };
    }
  },
  delete: async (item) => {
    try {
      await dbRef.child(item.id).remove();
      return { isOk: true };
    } catch (e) {
      console.error(e);
      return { isOk: false };
    }
  }
};

/* =========================================
   ส่วน Logic การทำงานหลัก (เหมือนเดิม)
   ========================================= */

let allData = [];
let currentUser = null;
let currentView = 'login';
let mobileMenuOpen = false;

const dataHandler = {
  onDataChanged(data) {
    allData = data;
    renderCurrentView();
  }
};

async function initApp() {
  // --- [เพิ่มส่วนนี้กลับเข้าไป] ---
  const savedUser = localStorage.getItem('school_club_user');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
  }
  // ---------------------------

  const initResult = await window.dataSdk.init(dataHandler);
  
  if (window.elementSdk) {
    window.elementSdk.init({
      defaultConfig,
      onConfigChange: async (config) => {
        applyTheme(config);
        renderCurrentView();
      }
    });
  } else {
    applyTheme(defaultConfig);
  }

  renderCurrentView();
}

function applyTheme(config) {
  document.documentElement.style.setProperty('--primary-color', config.primary_color || defaultConfig.primary_color);
  document.documentElement.style.setProperty('--secondary-color', config.secondary_color || defaultConfig.secondary_color);
  document.documentElement.style.setProperty('--background-color', config.background_color || defaultConfig.background_color);
  document.documentElement.style.setProperty('--text-color', config.text_color || defaultConfig.text_color);
  document.documentElement.style.setProperty('--accent-color', config.accent_color || defaultConfig.accent_color);
}

function getConfig() {
  return window.elementSdk ? window.elementSdk.config : defaultConfig;
}

function renderCurrentView() {
  const app = document.getElementById('app');
  if (!app) return;

  if (!currentUser) {
    if (currentView === 'login') {
      app.innerHTML = renderLogin();
    } else if (currentView === 'register') {
      app.innerHTML = renderRegister();
    }
  } else {
    if (currentUser.role === 'admin') {
      app.innerHTML = renderAdminInterface();
    } else {
      app.innerHTML = renderStudentInterface();
    }
  }
}

// --- View Functions ---

function renderLogin() {
  const config = getConfig();
  const title = config.system_title || defaultConfig.system_title;
  const message = config.welcome_message || defaultConfig.welcome_message;

  return `
    <div class="login-container">
      <div style="text-align: center; margin-bottom: 30px;">
        <img src="club-logo.png" alt="Logo" style="height: 120px; width: auto; margin-bottom: 15px; display: block; margin-left: auto; margin-right: auto;">
        <h1 style="color: #667eea; text-align: center; margin: 0 0 5px 0; font-size: 32px;">🎓 ${title}</h1>
        <p style="text-align: center; color: #666; margin: 0;">${message}</p>
      </div>
      
      <form id="loginForm" onsubmit="handleLogin(event)">
        <div class="form-group">
          <label for="loginStudentId">เลขประจำตัวนักเรียน</label>
          <input type="text" id="loginStudentId" required placeholder="กรอกเลขประจำตัวนักเรียน">
        </div>
        
        <div class="form-group">
          <label for="loginPassword">รหัสผ่าน</label>
          <input type="password" id="loginPassword" required placeholder="กรอกรหัสผ่าน">
        </div>
        
        <button type="submit" class="btn btn-primary" style="width: 100%; margin-bottom: 15px;" id="loginBtn">
          เข้าสู่ระบบ
        </button>
      </form>
      
      <button onclick="switchToRegister()" class="btn btn-secondary" style="width: 100%;">
        สมัครสมาชิก
      </button>
    </div>
  `;
}

function renderRegister() {
  return `
    <div class="register-container" style="background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); max-width: 400px; margin: 0 auto;">
      <h1 style="color: #667eea; text-align: center; margin-bottom: 30px; font-size: 28px;">📝 สมัครสมาชิก</h1>
      
      <form id="registerForm" onsubmit="handleRegister(event)">
        <div class="form-group">
          <label style="display:block; margin-bottom:5px;">ชื่อ</label>
          <input type="text" id="regFirstName" required placeholder="กรอกชื่อ" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; margin-bottom:15px;">
        </div>
        <div class="form-group">
          <label style="display:block; margin-bottom:5px;">นามสกุล</label>
          <input type="text" id="regLastName" required placeholder="กรอกนามสกุล" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; margin-bottom:15px;">
        </div>
        <div class="form-group">
          <label style="display:block; margin-bottom:5px;">เลขประจำตัวนักเรียน</label>
          <input type="text" id="regStudentId" required placeholder="กรอกเลขประจำตัว" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; margin-bottom:15px;">
        </div>
        <div class="form-group">
          <label style="display:block; margin-bottom:5px;">รหัสผ่าน</label>
          <input type="password" id="regPassword" required placeholder="ตั้งรหัสผ่าน" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; margin-bottom:15px;">
        </div>
        <div class="form-group">
          <label style="display:block; margin-bottom:5px;">ยืนยันรหัสผ่าน</label>
          <input type="password" id="regConfirmPassword" required placeholder="กรอกรหัสผ่านอีกครั้ง" style="width:100%; padding:10px; border:1px solid #ddd; border-radius:8px; margin-bottom:20px;">
        </div>
        
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 12px; border-radius: 8px; background-color: #667eea; color: white; border: none; font-size: 16px; cursor: pointer; margin-bottom: 15px;" id="registerBtn">
          สมัครสมาชิก
        </button>
      </form>
      
      <button onclick="switchToLogin()" style="width: 100%; background: none; border: none; color: #666; cursor: pointer; text-decoration: underline;">
        กลับไปเข้าสู่ระบบ
      </button>
    </div>
  `;
}
function renderStudentInterface() {
  const config = getConfig();
  const title = config.system_title || defaultConfig.system_title;

  // สร้างตัวเลือกห้อง 1-16 (คงไว้เหมือนเดิม)
  let roomOptions = '<option value="">-- เลือกห้อง --</option>';
  for (let i = 1; i <= 16; i++) {
    roomOptions += `<option value="${i}">ห้อง ${i}</option>`;
  }

  return `
    <div class="main-interface" style="max-width: 1200px; margin: 0 auto; padding: 20px;">
      
      <div class="header" style="background: white; padding: 20px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div style="display: flex; align-items: center; gap: 15px; flex: 1;">
          <img src="club-logo.png" alt="Logo" style="height: 60px; width: auto;">
          <h1 style="margin: 0; font-size: 24px; color: #667eea;">🎓 ${title}</h1>
        </div>
        
        <div class="header-actions" style="display: flex; gap: 10px; align-items: center;">
          <div class="hamburger" onclick="toggleMobileMenu()">
            <span></span><span></span><span></span>
          </div>
          
          <div class="nav-menu">
            <button class="btn btn-secondary" onclick="showClubs()">📚 ชุมนุม</button>
            <button class="btn btn-secondary" onclick="showProfile()">👤 โปรไฟล์</button>
            <button class="btn btn-danger" onclick="logout()">ออกจากระบบ</button>
          </div>

          <div class="nav-menu mobile" id="mobileMenu">
            <button class="btn btn-secondary" style="width: 100%;" onclick="showClubs(); toggleMobileMenu();">📚 ชุมนุม</button>
            <button class="btn btn-secondary" style="width: 100%;" onclick="showProfile(); toggleMobileMenu();">👤 โปรไฟล์</button>
            <button class="btn btn-danger" style="width: 100%;" onclick="logout()">ออกจากระบบ</button>
          </div>
        </div>
      </div>

      <div id="studentContent" style="background: white; padding: 30px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); min-height: 500px;">
        ${renderClubsList()}
      </div>

    </div>
    
    <div class="modal" id="clubModal">
      <div class="modal-content">
        <h2>สมัครเข้าชุมนุม</h2>
        <form id="joinClubForm" onsubmit="handleJoinClub(event)">
          <input type="hidden" id="modalClubName">
          
          <div class="form-group">
            <label for="studentGrade">ชั้นเรียน</label>
            <select id="studentGrade" required>
              <option value="">-- เลือกชั้นเรียน --</option>
              <option value="ม.1">ม.1</option>
              <option value="ม.2">ม.2</option>
              <option value="ม.3">ม.3</option>
              <option value="ม.4">ม.4</option>
              <option value="ม.5">ม.5</option>
              <option value="ม.6">ม.6</option>
            </select>
          </div>

          <div class="form-group">
            <label for="studentRoom">ห้อง</label>
            <select id="studentRoom" required>
              ${roomOptions}
            </select>
          </div>

          <div class="form-group">
            <label for="studentNumber">เลขที่</label>
            <input type="number" id="studentNumber" required placeholder="กรอกเลขที่" min="1">
          </div>
          
          <div style="display: flex; gap: 10px;">
            <button type="submit" class="btn btn-success" style="flex: 1;" id="joinClubBtn">ยืนยันการสมัคร</button>
            <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="closeModal()">ยกเลิก</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderClubsList() {
  const clubs = allData.filter(item => item.type === 'club');
  
  // ดึงชุมนุมทั้งหมดที่นักเรียนคนนี้สมัครแล้ว
  const myClubs = allData.filter(item => 
    item.type === 'registration' && 
    item.registration_student_id === currentUser.student_id
  );

  // --- ส่วน CSS ปรับแต่ง (ตัวอักษรขนาดปกติ โปรแกรมบาร์ที่สวย) ---
  const customStyle = `
    <style>
      .club-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); 
        gap: 25px;
      }
      .club-card-square {
        background: white;
        border-radius: 12px;
        overflow: hidden;
        box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        transition: transform 0.2s, box-shadow 0.2s;
        display: flex;
        flex-direction: column;
        border: 1px solid #f0f0f0;
      }
      .club-card-square:hover {
        transform: translateY(-3px);
        box-shadow: 0 8px 16px rgba(0,0,0,0.15);
      }
      .club-img-box {
        height: 140px;
        position: relative;
        overflow: hidden;
        background: #f5f5f5;
      }
      .club-img-box img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
      .club-content-box {
        padding: 15px;
        flex-grow: 1;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .club-title {
        margin: 0 0 6px 0;
        font-size: 1.05em;
        font-weight: 600;
        color: #333;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .club-desc-text {
        font-size: 0.9em;
        color: #777;
        line-height: 1.3;
        margin-bottom: 10px;
        max-height: 36px;
        overflow: hidden;
      }
      .club-stats {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 8px;
      }
      .club-count {
        font-size: 0.85em;
        color: #666;
        font-weight: 500;
      }
      .club-status {
        font-size: 0.85em;
        color: #2ecc71;
        font-weight: 600;
      }
      .progress-bar-container {
        width: 100%;
        height: 6px;
        background: #e0e0e0;
        border-radius: 3px;
        overflow: hidden;
        margin-bottom: 10px;
      }
      .progress-bar-fill {
        height: 100%;
        background: linear-gradient(90deg, #667eea, #764ba2);
        border-radius: 3px;
        transition: width 0.3s ease;
      }
      .full-badge {
        position: absolute; top:0; left:0; right:0; bottom:0;
        background: rgba(0,0,0,0.5);
        color: white;
        display: flex; align-items: center; justify-content: center;
        font-weight: bold; font-size: 1.1em;
      }
    </style>
  `;

  return `
    <div class="student-section">
      ${customStyle}

      <div style="margin-bottom: 20px;">
         <h2>ยินดีต้อนรับ, ${currentUser.first_name} 👋</h2>
         ${myClubs.length > 0 
            ? `<div style="background:#e0e7ff; color:#4338ca; padding:15px; border-radius:10px; margin-top:10px;">
                 คุณได้สมัคร <strong>${myClubs.length}</strong> ชุมนุม
               </div>`
            : `<p style="color:#666;">เลือกสมัครชุมนุมที่คุณสนใจด้านล่างนี้</p>`
         }
      </div>

      ${clubs.length === 0 
         ? '<p>ยังไม่มีชุมนุมเปิดรับสมัคร</p>' 
         : `<div class="club-grid">
              ${clubs.map(club => {
                  const currentMembers = allData.filter(item => 
                    item.type === 'registration' && 
                    item.registration_club === club.club_name
                  ).length;
                  
                  const isFull = currentMembers >= club.max_members;
                  const hasJoinedThisClub = myClubs.some(reg => reg.registration_club === club.club_name);
                  const imgUrl = club.club_image || 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?ixlib=rb-1.2.1&auto=format&fit=crop&w=500&q=60';

                  return `
                    <div class="club-card-square">
                      <div class="club-img-box">
                         <img src="${imgUrl}">
                         ${isFull ? '<div class="full-badge">เต็มแล้ว</div>' : ''}
                      </div>

                      <div class="club-content-box">
                        <div>
                            <h3 class="club-title">${club.club_name}</h3>
                            <div class="club-desc-text">${club.club_description}</div>
                        </div>

                        <div>
                          <div class="club-stats">
                             <span class="club-count">👥 ${currentMembers}/${club.max_members}</span>
                             ${hasJoinedThisClub ? '<span class="club-status">✅</span>' : ''}
                          </div>
                          
                          <div class="progress-bar-container">
                            <div class="progress-bar-fill" style="width: ${Math.min((currentMembers / club.max_members) * 100, 100)}%;"></div>
                          </div>
                          
                          ${hasJoinedThisClub 
                            ? `<button class="btn btn-success" style="width:100%; padding: 8px; font-size: 0.9em; border-radius: 6px; cursor: default;" disabled>เข้ากลุ่มแล้ว</button>`
                            : `<button class="btn btn-primary" style="width:100%; padding: 8px; font-size: 0.9em; border-radius: 6px;" 
                                 ${isFull ? 'disabled' : ''} 
                                 onclick="openJoinModal('${club.club_name}')">
                                 ${isFull ? 'เต็ม' : 'สมัคร'}
                               </button>`
                          }
                        </div>
                      </div>
                    </div>
                  `;
              }).join('')}
            </div>`
      }
    </div>
  `;
}

function renderProfile() {
  // ดึงข้อมูลการสมัครของ user คนปัจจุบัน
  const registrations = allData.filter(item => 
    item.type === 'registration' && 
    item.registration_student_id === currentUser.student_id
  );

  return `
    <div class="profile-section">
      <div class="profile-header">
        <img src="${currentUser.profile_image || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22%3E%3Ccircle cx=%2250%22 cy=%2250%22 r=%2250%22 fill=%22%23667eea%22/%3E%3Ctext x=%2250%22 y=%2260%22 font-size=%2240%22 text-anchor=%22middle%22 fill=%22white%22%3E👤%3C/text%3E%3C/svg%3E'}" 
             alt="Profile" class="profile-image" id="profileImage">
        <div class="profile-info">
          <h2>${currentUser.first_name} ${currentUser.last_name}</h2>
          <p>🆔 ${currentUser.student_id}</p>
        </div>
      </div>
      
      <div style="display: flex; gap: 10px; margin-bottom: 30px; flex-wrap: wrap;">
        <button class="btn btn-primary" onclick="changeProfileImage()">📸 เปลี่ยนรูปโปรไฟล์</button>
        <button class="btn btn-secondary" onclick="showChangePassword()">🔒 เปลี่ยนรหัสผ่าน</button>
      </div>
      
      <h3 style="color: #667eea; margin-bottom: 15px;">ชุมนุมที่สมัคร</h3>
      ${registrations.length === 0 
        ? '<p style="color: #999; text-align: center; padding: 30px;">คุณยังไม่ได้สมัครชุมนุมใดๆ</p>'
        : registrations.map(reg => `
            <div class="member-item">
              <div class="member-info">
                <strong>${reg.registration_club}</strong><br>
                <span style="color: #666;">
                  ชั้น ${reg.registration_grade} | ห้อง ${reg.registration_room || '-'} | เลขที่ ${reg.registration_number}
                </span>
              </div>
            </div>
          `).join('')
      }
    </div>
    
    <input type="file" id="profileImageInput" accept="image/*" style="display: none;" onchange="handleProfileImageChange(event)">
    <div class="modal" id="changePasswordModal">
       <div class="modal-content">
        <h2>เปลี่ยนรหัสผ่าน</h2>
        <form id="changePasswordForm" onsubmit="handleChangePassword(event)">
          <div class="form-group">
            <label for="oldPassword">รหัสผ่านเก่า</label>
            <input type="password" id="oldPassword" required placeholder="กรอกรหัสผ่านเก่า">
          </div>
          <div class="form-group">
            <label for="newPassword">รหัสผ่านใหม่</label>
            <input type="password" id="newPassword" required placeholder="กรอกรหัสผ่านใหม่">
          </div>
          <div class="form-group">
            <label for="confirmNewPassword">ยืนยันรหัสผ่านใหม่</label>
            <input type="password" id="confirmNewPassword" required placeholder="กรอกรหัสผ่านใหม่อีกครั้ง">
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="submit" class="btn btn-success" style="flex: 1;" id="changePasswordBtn">เปลี่ยนรหัสผ่าน</button>
            <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="closeChangePasswordModal()">ยกเลิก</button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderAdminInterface() {
  const config = getConfig();
  const title = config.system_title || defaultConfig.system_title;

  // สไตล์สำหรับปุ่ม (Active คือปุ่มที่ถูกเลือก)
  const activeStyle = "flex: 1; padding: 12px; border: none; border-radius: 10px; cursor: pointer; font-size: 16px; transition: 0.3s; background: #667eea; color: white; font-weight: bold; box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);";
  const inactiveStyle = "flex: 1; padding: 12px; border: none; border-radius: 10px; cursor: pointer; font-size: 16px; transition: 0.3s; background: #f3f4f6; color: #666;";

  return `
    <div class="main-interface" style="max-width: 1000px; margin: 0 auto; padding: 20px;">
      
      <div class="header" style="background: white; padding: 20px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
        <div style="display: flex; align-items: center; gap: 15px; flex: 1;">
          <img src="club-logo.png" alt="Logo" style="height: 60px; width: auto;">
          <h1 style="margin: 0; color: #333; font-size: 24px;">👨‍💼 ${title} - แอดมิน</h1>
        </div>
        <button class="btn btn-danger" onclick="logout()" style="padding: 8px 20px; white-space: nowrap;">ออกจากระบบ</button>
      </div>

      <div class="tabs-container" style="background: white; padding: 10px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.05); display: flex; gap: 15px; margin-bottom: 25px;">
        <button id="tab-members" onclick="switchAdminTab('members')" style="${activeStyle}">
            👥 จัดการสมาชิก
        </button>
        <button id="tab-clubs" onclick="switchAdminTab('clubs')" style="${inactiveStyle}">
            📚 จัดการชุมนุม
        </button>
      </div>

      <div id="adminContent" style="background: white; padding: 25px; border-radius: 15px; box-shadow: 0 4px 15px rgba(0,0,0,0.05);">
        ${renderMembersManagement()}
      </div>
    </div>
  `;
}

function renderMembersManagement() {
  const members = allData.filter(item => item.type === 'user' && item.role === 'student');
  
  return `
    <div class="admin-section">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 15px;">
        <h2>รายชื่อสมาชิกทั้งหมด (${members.length} คน)</h2>
        <button class="btn btn-success" onclick="exportMembers()">📥 Export Excel</button>
      </div>
      ${members.length === 0
        ? '<div class="empty-state"><div class="empty-state-icon">👥</div><h3>ยังไม่มีสมาชิก</h3></div>'
        : `<div class="member-list">
            ${members.map(member => `
              <div class="member-item">
                <div class="member-info">
                  <strong>${member.first_name} ${member.last_name}</strong><br>
                  <span style="color: #666;">🆔 ${member.student_id}</span> </div>
                <div class="member-actions">
                  <button class="btn btn-danger" onclick="deleteMember('${member.id}', '${member.first_name} ${member.last_name}')">🗑️ ลบ</button>
                </div>
              </div>
            `).join('')}
          </div>`
      }
    </div>
  `;
}

// ค้นหาฟังก์ชัน renderClubsManagement แล้วแก้ส่วน return ตรง loop map ให้เป็นแบบนี้ครับ
function renderClubsManagement() {
  const clubs = allData.filter(item => item.type === 'club');
  
  return `
    <div class="admin-section">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 15px;">
        <h2>จัดการชุมนุม (${clubs.length} ชุมนุม)</h2>
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
          <button class="btn btn-success" onclick="exportClubData()">📥 Export รวม</button>
          <button class="btn btn-primary" onclick="showAddClubModal()">➕ เพิ่มชุมนุม</button>
        </div>
      </div>

      ${clubs.length === 0
        ? '<div class="empty-state"><div class="empty-state-icon">📚</div><h3>ยังไม่มีชุมนุม</h3></div>'
        : `<div class="club-list">
            ${clubs.map(club => {
              const registrations = allData.filter(item => item.type === 'registration' && item.registration_club === club.club_name);
              // เช็คว่ามีรูปไหม
              const imgUrl = club.club_image || 'https://via.placeholder.com/150?text=No+Image';

              return `
                <div class="club-item" style="display: flex; gap: 15px; align-items: start;">
                  <img src="${imgUrl}" style="width: 80px; height: 80px; object-fit: cover; border-radius: 8px; flex-shrink: 0; background: #eee;">
                  <div class="club-info" style="flex-grow: 1;">
                    <strong>${club.club_name}</strong><br>
                    <span style="color: #666; font-size: 0.9em;">${club.club_description}</span><br>
                    <span style="color: #667eea;">👥 ${registrations.length}/${club.max_members} สมาชิก</span>
                  </div>
                  <div class="club-actions" style="display: flex; gap: 5px; flex-direction: column;">
                     <div style="display:flex; gap:5px;">
                        <button class="btn btn-success" onclick="exportSingleClub('${club.club_name}')" title="โหลดรายชื่อ">📥 Excel</button>
                        <button class="btn btn-secondary" onclick="viewClubMembers('${club.club_name}')">👁️ ดูรายชื่อ</button>
                     </div>
                    <button class="btn btn-danger" onclick="deleteClub('${club.id}', '${club.club_name}')">🗑️ ลบ</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>`
      }
    </div>

    <div class="modal" id="addClubModal">
      <div class="modal-content">
        <h2>เพิ่มชุมนุมใหม่</h2>
        <form id="addClubForm" onsubmit="handleAddClub(event)">
          <div class="form-group">
            <label>ชื่อชุมนุม</label>
            <input type="text" id="clubName" required placeholder="เช่น ชุมนุมหุ่นยนต์">
          </div>
          
          <div class="form-group">
            <label>รูปภาพปกชุมนุม (อัปโหลดจากเครื่อง)</label>
            <input type="file" id="clubImageFile" accept="image/*" style="padding: 10px; border: 1px dashed #ccc; width: 100%;">
            <small style="color:#999;">*แนะนำรูปแนวนอน (ระบบจะย่อรูปให้อัตโนมัติ)</small>
          </div>

          <div class="form-group">
            <label>รายละเอียด</label>
            <input type="text" id="clubDescription" required placeholder="รายละเอียดย่อๆ">
          </div>
          <div class="form-group">
            <label>รับจำนวนสูงสุด (คน)</label>
            <input type="number" id="clubMaxMembers" required min="1" placeholder="เช่น 30">
          </div>
          <div style="display: flex; gap: 10px;">
            <button type="submit" class="btn btn-primary" style="flex: 1;" id="addClubBtn">บันทึก</button>
            <button type="button" class="btn btn-secondary" style="flex: 1;" onclick="closeAddClubModal()">ยกเลิก</button>
          </div>
        </form>
      </div>
    </div>

    <div class="modal" id="viewMembersModal">
      <div class="modal-content">
        <h2 id="viewMembersTitle">รายชื่อสมาชิก</h2>
        <div id="viewMembersList" style="max-height: 400px; overflow-y: auto; margin: 15px 0;"></div>
        <button class="btn btn-secondary" style="width: 100%;" onclick="closeViewMembersModal()">ปิดหน้าต่าง</button>
      </div>
    </div>
  `;
}



async function handleAddClub(event) {
  event.preventDefault();
  const btn = document.getElementById('addClubBtn');
  const originalText = btn.innerHTML;
  btn.innerHTML = '⏳ กำลังประมวลผลรูป...'; // เปลี่ยนข้อความให้รู้ว่ากำลังทำงาน
  btn.disabled = true;

  const name = document.getElementById('clubName').value.trim();
  const description = document.getElementById('clubDescription').value.trim();
  const maxMembers = parseInt(document.getElementById('clubMaxMembers').value);
  
  // --- ส่วนจัดการรูปภาพ ---
  let imageUrl = '';
  const fileInput = document.getElementById('clubImageFile');
  
  // ถ้ามีการเลือกไฟล์
  if (fileInput.files && fileInput.files[0]) {
    try {
      // เรียกใช้ฟังก์ชันย่อรูป (compressImage) ที่เราสร้างไว้
      imageUrl = await compressImage(fileInput.files[0]);
    } catch (e) {
      console.error("Image error:", e);
      alert("เกิดข้อผิดพลาดในการอัปโหลดรูป");
    }
  }
  // ----------------------

  if (allData.some(item => item.type === 'club' && item.club_name === name)) {
    showToast('❌ ชื่อชุมนุมซ้ำ', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
    return;
  }

  const clubId = 'club_' + Date.now();
  const newClub = {
    id: clubId,
    type: 'club',
    club_name: name,
    club_description: description,
    club_image: imageUrl, // บันทึกรูป (ที่เป็น Base64 String)
    max_members: maxMembers
  };

  try {
    btn.innerHTML = '⏳ กำลังบันทึก...';
    await dbRef.child(clubId).set(newClub);
    showToast('✅ เพิ่มชุมนุมสำเร็จ', 'success');
    closeAddClubModal();
    document.getElementById('addClubForm').reset();
  } catch (error) {
    showToast('Error: ' + error.message, 'error');
  } finally {
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}
// --- Export Excel Functions ---

function exportSingleClub(clubName) {
  const registrations = allData.filter(item => 
    item.type === 'registration' && 
    item.registration_club === clubName
  );

  if (registrations.length === 0) {
    showToast(`ชุมนุม "${clubName}" ยังไม่มีสมาชิก`, 'error');
    return;
  }

  let csv = '\ufeff'; 
  csv += `ลำดับ,ชื่อ-นามสกุล,เลขประจำตัว,ชั้น,ห้อง,เลขที่\n`; // เพิ่มหัวข้อ "ห้อง"

  registrations.forEach((reg, index) => {
    const user = allData.find(item => 
      item.type === 'user' && 
      item.student_id === reg.registration_student_id
    );
    
    const name = user ? `${user.first_name} ${user.last_name}` : 'ไม่พบข้อมูล';
    // เพิ่ม reg.registration_room ลงใน CSV
    csv += `${index + 1},"${name}",${reg.registration_student_id},${reg.registration_grade},${reg.registration_room},${reg.registration_number}\n`;
  });

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `รายชื่อสมาชิก_${clubName}_${new Date().toLocaleDateString('th-TH')}.csv`;
  link.click();
  
  showToast(`โหลดรายชื่อ "${clubName}" เรียบร้อย! 📥`, 'success');
}

// --- Logic Handlers ---

async function handleLogin(event) {
  event.preventDefault();
  const btn = document.getElementById('loginBtn');
  const originalText = btn.innerHTML;
  btn.innerHTML = '<span class="loading-spinner"></span>';
  btn.disabled = true;

  // --- [แก้ไขตรงนี้] เปลี่ยนจาก 'loginId' เป็น 'loginStudentId' ---
  const username = document.getElementById('loginStudentId').value; 
  // -----------------------------------------------------------
  
  const password = document.getElementById('loginPassword').value;

  // ค้นหา user ใน allData
  const user = allData.find(item => 
    item.type === 'user' && 
    (item.student_id === username || item.username === username) && 
    item.password === password
  );

  if (user) {
    currentUser = user;
    
    // บันทึกข้อมูลคนล็อกอินลงเครื่อง (เพื่อให้รีเฟรชแล้วไม่หลุด)
    localStorage.setItem('school_club_user', JSON.stringify(user));

    showToast('เข้าสู่ระบบสำเร็จ', 'success');
    
    if (user.role === 'admin') {
      document.body.innerHTML = renderAdminInterface();
      switchAdminTab('members'); 
    } else {
      document.body.innerHTML = renderStudentInterface();
    }
  } else {
    showToast('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

async function handleRegister(event) {
  event.preventDefault(); // ป้องกันหน้าเว็บรีเฟรชเอง
  
  const btn = document.getElementById('registerBtn');
  const originalText = btn.innerHTML;
  btn.innerHTML = '⏳ กำลังบันทึก...';
  btn.disabled = true;

  // 1. ดึงค่าจากฟอร์ม
  const firstName = document.getElementById('regFirstName').value;
  const lastName = document.getElementById('regLastName').value;
  const studentId = document.getElementById('regStudentId').value;
  const password = document.getElementById('regPassword').value;
  const confirmPassword = document.getElementById('regConfirmPassword').value;

  // 2. ตรวจสอบรหัสผ่าน
  if (password !== confirmPassword) {
    showToast('❌ รหัสผ่านไม่ตรงกัน', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
    return;
  }

  // 3. ตรวจสอบว่ามีเลขประจำตัวนี้ในระบบหรือยัง
  if (allData) {
    const existingUser = allData.find(item => 
      item.type === 'user' && item.student_id === studentId
    );
    if (existingUser) {
      showToast('❌ เลขประจำตัวนี้สมัครสมาชิกไปแล้ว', 'error');
      btn.innerHTML = originalText;
      btn.disabled = false;
      return;
    }
  }

  // 4. เตรียมข้อมูลสำหรับบันทึก
  const newId = 'user_' + Date.now();
  const newUser = {
    id: newId,
    type: 'user',
    student_id: studentId,
    first_name: firstName,
    last_name: lastName,
    // email: '', // ตัดออกตามที่ขอ
    password: password,
    role: 'student',
    profile_image: ''
  };

  try {
    // 5. บันทึกลง Firebase
    await dbRef.child(newId).set(newUser);
    
    // 6. แจ้งเตือนสำเร็จและเปลี่ยนหน้าทันที
    showToast('✅ สมัครสมาชิกสำเร็จ! กำลังเข้าสู่ระบบ...', 'success');
    
    // หน่วงเวลาเล็กน้อยให้ผู้ใช้เห็นข้อความแจ้งเตือนก่อนเปลี่ยนหน้า (0.5 วินาที)
    setTimeout(() => {
       document.body.innerHTML = renderLogin();
    }, 500);

  } catch (error) {
    console.error(error);
    showToast('❌ เกิดข้อผิดพลาด: ' + error.message, 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

function switchToRegister() {
  currentView = 'register';
  renderCurrentView();
}

function switchToLogin() {
  document.body.innerHTML = renderLogin();
}

function logout() {
  currentUser = null;
  currentView = 'login';
  mobileMenuOpen = false;
  renderCurrentView();
  localStorage.removeItem('school_club_user');
  document.body.innerHTML = renderLogin();
}

function showClubs() {
  document.getElementById('studentContent').innerHTML = renderClubsList();
}

function showProfile() {
  document.getElementById('studentContent').innerHTML = renderProfile();
}

function toggleMobileMenu() {
  mobileMenuOpen = !mobileMenuOpen;
  const menu = document.getElementById('mobileMenu');
  if (mobileMenuOpen) {
    menu.classList.add('active');
  } else {
    menu.classList.remove('active');
  }
}

function openJoinModal(clubName) {
  document.getElementById('modalClubName').value = clubName;
  document.getElementById('clubModal').classList.add('active');
}

function closeModal() {
  document.getElementById('clubModal').classList.remove('active');
  document.getElementById('joinClubForm').reset();
}

async function handleJoinClub(event) {
  event.preventDefault();
  const btn = document.getElementById('joinClubBtn');
  const originalText = btn.innerHTML;
  btn.innerHTML = '<span class="loading-spinner"></span>';
  btn.disabled = true;

  const clubName = document.getElementById('modalClubName').value;
  const grade = document.getElementById('studentGrade').value;
  const room = document.getElementById('studentRoom').value; // 1. รับค่าห้อง
  const number = document.getElementById('studentNumber').value;

  const existingReg = allData.find(item => 
    item.type === 'registration' && 
    item.registration_student_id === currentUser.student_id && 
    item.registration_club === clubName
  );

  if (existingReg) {
    showToast('คุณได้สมัครชุมนุมนี้แล้ว', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
    return;
  }

  const club = allData.find(item => item.type === 'club' && item.club_name === clubName);
  const currentMembers = allData.filter(item => 
    item.type === 'registration' && 
    item.registration_club === clubName
  ).length;

  if (currentMembers >= club.max_members) {
    showToast('ชุมนุมนี้เต็มแล้ว', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
    return;
  }

  const newRegistration = {
    id: 'reg_' + Date.now(),
    type: 'registration',
    registration_club: clubName,
    registration_student_id: currentUser.student_id,
    registration_grade: grade,
    registration_room: room,     // 2. บันทึกค่าห้องลง Firebase
    registration_number: number,
    registration_timestamp: new Date().toISOString()
  };

  const result = await window.dataSdk.create(newRegistration);

  if (result.isOk) {
    closeModal();
    showToast('สมัครชุมนุมสำเร็จ! 🎉', 'success');
    confetti({ particleCount: 100, spread: 70, origin: { y: 0.6 } });
  } else {
    showToast('เกิดข้อผิดพลาดในการสมัครชุมนุม', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

function changeProfileImage() {
  document.getElementById('profileImageInput').click();
}

function handleProfileImageChange(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async function(e) {
    const imageData = e.target.result;
    
    const userRecord = allData.find(item => 
      item.type === 'user' && 
      item.student_id === currentUser.student_id
    );

    if (userRecord) {
      const updatedUser = { ...userRecord, profile_image: imageData };
      const result = await window.dataSdk.update(updatedUser);

      if (result.isOk) {
        currentUser.profile_image = imageData;
        showToast('เปลี่ยนรูปโปรไฟล์สำเร็จ! 🎉', 'success');
      } else {
        showToast('เกิดข้อผิดพลาดในการเปลี่ยนรูปโปรไฟล์', 'error');
      }
    }
  };
  reader.readAsDataURL(file);
}

function showChangePassword() {
  document.getElementById('changePasswordModal').classList.add('active');
}

function closeChangePasswordModal() {
  document.getElementById('changePasswordModal').classList.remove('active');
  document.getElementById('changePasswordForm').reset();
}

async function handleChangePassword(event) {
  event.preventDefault();
  const btn = document.getElementById('changePasswordBtn');
  const originalText = btn.innerHTML;
  btn.innerHTML = '<span class="loading-spinner"></span>';
  btn.disabled = true;

  const oldPassword = document.getElementById('oldPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmNewPassword = document.getElementById('confirmNewPassword').value;

  if (oldPassword !== currentUser.password) {
    showToast('รหัสผ่านเก่าไม่ถูกต้อง', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
    return;
  }

  if (newPassword !== confirmNewPassword) {
    showToast('รหัสผ่านใหม่ไม่ตรงกัน', 'error');
    btn.innerHTML = originalText;
    btn.disabled = false;
    return;
  }

  const userRecord = allData.find(item => 
    item.type === 'user' && 
    item.student_id === currentUser.student_id
  );

  if (userRecord) {
    const updatedUser = { ...userRecord, password: newPassword };
    const result = await window.dataSdk.update(updatedUser);

    if (result.isOk) {
      currentUser.password = newPassword;
      closeChangePasswordModal();
      showToast('เปลี่ยนรหัสผ่านสำเร็จ! 🔒', 'success');
    } else {
      showToast('เกิดข้อผิดพลาดในการเปลี่ยนรหัสผ่าน', 'error');
      btn.innerHTML = originalText;
      btn.disabled = false;
    }
  }
}

function switchAdminTab(tab) {
  // กำหนดค่าสีของปุ่ม
  const activeStyle = "flex: 1; padding: 12px; border: none; border-radius: 10px; cursor: pointer; font-size: 16px; transition: 0.3s; background: #667eea; color: white; font-weight: bold; box-shadow: 0 4px 6px rgba(102, 126, 234, 0.3);";
  const inactiveStyle = "flex: 1; padding: 12px; border: none; border-radius: 10px; cursor: pointer; font-size: 16px; transition: 0.3s; background: #f3f4f6; color: #666;";

  // ดึง Element ปุ่มมา
  const btnMembers = document.getElementById('tab-members');
  const btnClubs = document.getElementById('tab-clubs');
  const content = document.getElementById('adminContent');

  if (tab === 'members') {
    // เลือกแท็บสมาชิก
    if(btnMembers) btnMembers.style.cssText = activeStyle;
    if(btnClubs) btnClubs.style.cssText = inactiveStyle;
    content.innerHTML = renderMembersManagement();
  } else if (tab === 'clubs') {
    // เลือกแท็บชุมนุม
    if(btnMembers) btnMembers.style.cssText = inactiveStyle;
    if(btnClubs) btnClubs.style.cssText = activeStyle;
    content.innerHTML = renderClubsManagement();
  }
}

function showAddClubModal() {
  const modal = document.getElementById('addClubModal');
  if (modal) {
    modal.classList.add('active');
  }
}

function closeAddClubModal() {
  const modal = document.getElementById('addClubModal');
  if (modal) {
    modal.classList.remove('active');
  }
}

async function deleteMember(memberId, memberName) {
  const confirmDelete = document.createElement('div');
  confirmDelete.className = 'toast';
  confirmDelete.style.background = '#fff3cd';
  confirmDelete.style.borderLeft = '5px solid #ffc107';
  confirmDelete.innerHTML = `
    <div style="margin-bottom: 10px;">ต้องการลบสมาชิก "${memberName}" ใช่หรือไม่?</div>
    <div style="display: flex; gap: 10px;">
      <button class="btn btn-danger" onclick="confirmDeleteMember('${memberId}')">ยืนยัน</button>
      <button class="btn btn-secondary" onclick="this.parentElement.parentElement.remove()">ยกเลิก</button>
    </div>
  `;
  document.body.appendChild(confirmDelete);
  setTimeout(() => { if (confirmDelete.parentElement) confirmDelete.remove(); }, 5000);
}

  async function confirmDeleteMember(memberId) {
  // 1. หาข้อมูลสมาชิกคนที่จะลบ
  const member = allData.find(item => item.id === memberId);
  if (!member) return;

  // 2. หา "ประวัติการสมัครชุมนุม" ของนักเรียนคนนี้ (เพื่อลบออกด้วย)
  const userRegistrations = allData.filter(item => 
    item.type === 'registration' && 
    item.registration_student_id === member.student_id
  );

  try {
    // 3. เริ่มการลบ (เปลี่ยนปุ่มเป็นสถานะกำลังโหลด ถ้าทำได้ หรือแค่รอ)
    
    // ลบข้อมูล User ออกจาก Database
    await window.dataSdk.delete(member);
    
    // วนลูปลบ "ประวัติการสมัคร" ทั้งหมดของคนนี้ออกจาก Database
    if (userRegistrations.length > 0) {
      for (const reg of userRegistrations) {
        await window.dataSdk.delete(reg);
      }
    }

    // 4. แจ้งเตือนความสำเร็จ
    showToast(`ลบสมาชิก ${member.first_name} และข้อมูลการสมัครเรียบร้อย`, 'success');
    
    // ปิดกล่องยืนยัน (Toast)
    document.querySelectorAll('.toast').forEach(t => t.remove());

  } catch (error) {
    console.error("Error deleting member:", error);
    showToast('เกิดข้อผิดพลาดในการลบข้อมูล', 'error');
  }
}

async function deleteClub(clubId, clubName) {
  const confirmDelete = document.createElement('div');
  confirmDelete.className = 'toast';
  confirmDelete.style.background = '#fff3cd';
  confirmDelete.style.borderLeft = '5px solid #ffc107';
  confirmDelete.innerHTML = `
    <div style="margin-bottom: 10px;">ต้องการลบชุมนุม "${clubName}" ใช่หรือไม่?</div>
    <div style="display: flex; gap: 10px;">
      <button class="btn btn-danger" onclick="confirmDeleteClub('${clubId}')">ยืนยัน</button>
      <button class="btn btn-secondary" onclick="this.parentElement.parentElement.remove()">ยกเลิก</button>
    </div>
  `;
  document.body.appendChild(confirmDelete);
  setTimeout(() => { if (confirmDelete.parentElement) confirmDelete.remove(); }, 5000);
}

async function confirmDeleteClub(clubId) {
  const club = allData.find(item => item.id === clubId);
  if (!club) return;
  const result = await window.dataSdk.delete(club);
  if (result.isOk) {
    showToast('ลบชุมนุมสำเร็จ', 'success');
    document.querySelectorAll('.toast').forEach(t => t.remove());
  } else {
    showToast('เกิดข้อผิดพลาดในการลบชุมนุม', 'error');
  }
}

function viewClubMembers(clubName) {
  const registrations = allData.filter(item => 
    item.type === 'registration' && 
    item.registration_club === clubName
  );

  const members = registrations.map(reg => {
    const user = allData.find(item => 
      item.type === 'user' && 
      item.student_id === reg.registration_student_id
    );
    return { ...reg, user };
  });

  document.getElementById('viewMembersTitle').textContent = `สมาชิกชุมนุม ${clubName}`;
  
  const listHTML = members.length === 0
    ? '<p style="text-align: center; color: #999; padding: 20px;">ยังไม่มีสมาชิก</p>'
    : members.map(m => `
        <div class="member-item" style="margin-bottom: 10px;">
          <div class="member-info">
            <strong>${m.user ? m.user.first_name + ' ' + m.user.last_name : 'ไม่พบข้อมูล'}</strong><br>
            <span style="color: #666;">🆔 ${m.registration_student_id} | ชั้น ${m.registration_grade}/${m.registration_room} เลขที่ ${m.registration_number}</span>
          </div>
        </div>
      `).join('');

  document.getElementById('viewMembersList').innerHTML = listHTML;
  document.getElementById('viewMembersModal').classList.add('active');
}

function closeViewMembersModal() {
  document.getElementById('viewMembersModal').classList.remove('active');
}

function exportMembers() {
  const members = allData.filter(item => item.type === 'user' && item.role === 'student');
  if (members.length === 0) {
    showToast('ไม่มีข้อมูลสมาชิกให้ Export', 'error');
    return;
  }
  let csv = '\ufeff'; // UTF-8 BOM
  csv += 'ชื่อ,นามสกุล,เลขประจำตัวนักเรียน\n'; // ลบหัวตาราง "อีเมล" ออก
  members.forEach(member => {
    // ลบ ${member.email} ออก
    csv += `${member.first_name},${member.last_name},${member.student_id}\n`;
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `รายชื่อสมาชิก_${new Date().toLocaleDateString('th-TH')}.csv`;
  link.click();
  showToast('Export ข้อมูลสำเร็จ! 📥', 'success');
}

function exportClubData() {
  const clubs = allData.filter(item => item.type === 'club');
  if (clubs.length === 0) {
    showToast('ไม่มีข้อมูลชุมนุมให้ Export', 'error');
    return;
  }
  let csv = '\ufeff'; 
  csv += 'ชื่อชุมนุมุม,ชื่อ-นามสกุล,เลขประจำตัวนักเรียน,ชั้น,ห้อง,เลขที่\n'; // เพิ่มหัวข้อ "ห้อง"
  clubs.forEach(club => {
    const registrations = allData.filter(item => 
      item.type === 'registration' && 
      item.registration_club === club.club_name
    );
    if (registrations.length === 0) {
      csv += `${club.club_name},ยังไม่มีสมาชิก,,,,\n`;
    } else {
      registrations.forEach(reg => {
        const user = allData.find(item => 
          item.type === 'user' && 
          item.student_id === reg.registration_student_id
        );
        const name = user ? `${user.first_name} ${user.last_name}` : 'ไม่พบข้อมูล';
        // เพิ่ม reg.registration_room ลงใน CSV
        csv += `${club.club_name},${name},${reg.registration_student_id},${reg.registration_grade},${reg.registration_room},${reg.registration_number}\n`;
      });
    }
  });
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `รายชื่อตามชุมนุมุม_${new Date().toLocaleDateString('th-TH')}.csv`;
  link.click();
  showToast('Export ข้อมูลสำเร็จ! 📥', 'success');
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => { toast.remove(); }, 3000);
}


/* =========================================
   ฟังก์ชันช่วยย่อรูปภาพ (สำหรับอัปโหลด)
   ========================================= */
function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        // กำหนดความกว้างสูงสุด 600px (แค่นี้ก็ชัดพอสำหรับเว็บแล้ว)
        const maxWidth = 600; 
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        
        // แปลงเป็นข้อความ (JPEG คุณภาพ 70%)
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      };
    };
  });
}

// เริ่มต้น Application
initApp();

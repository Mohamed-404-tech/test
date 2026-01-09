// Check authentication
auth.requireAuth()

// Check if user is admin
if (!auth.hasPermission("all")) {
  alert("ليس لديك صلاحية للوصول إلى هذه الصفحة")
  window.location.href = "dashboard.html"
}

// Update user info
const user = auth.getUser()
if (user) {
  document.getElementById("userName").textContent = user.name || "مستخدم"
  const userRoleElement = document.getElementById("userRole")
  userRoleElement.textContent = user.role || "مستخدم"
  
  // إضافة class حسب الدور للتمييز البصري
  userRoleElement.className = "user-role"
  const userRole = user.role || ""
  if (userRole === "مودير" || userRole.toLowerCase() === "moderator") {
    userRoleElement.classList.add("role-moderator")
  } else if (userRole === "مدير" || userRole === "Manager" || userRole.toLowerCase() === "manager") {
    userRoleElement.classList.add("role-admin")
  }
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  auth.logout()
})

// Get users from localStorage
async function getUsers() {
  const stored = localStorage.getItem("warehouse_users")
  if (stored) {
    return JSON.parse(stored)
  }
  
  // Default users
  return [
    { 
      id: 1, 
      code: "1", 
      password: "24112006", 
      name: "Mohamed Tarek", 
      role: "مدير",
      permissions: ["all"],
      email: "hfzbt2006@gmail.com"
    },
    { 
      id: 2, 
      code: "2", 
      password: "234", 
      name: "Employee Two", 
      role: "موظف",
      permissions: ["view", "add_movement", "view_reports"],
      email: "2@gmail.com"
    },
  ]
}

// Save users to localStorage
async function saveUsers(users) {
  localStorage.setItem("warehouse_users", JSON.stringify(users))
}

// Modal management
const modal = document.getElementById("userModal")
const addUserBtn = document.getElementById("addUserBtn")
const closeModal = document.getElementById("closeModal")
const cancelBtn = document.getElementById("cancelBtn")
const userForm = document.getElementById("userForm")
const modalTitle = document.getElementById("modalTitle")
let editingUserId = null

// Open modal for adding user
addUserBtn.addEventListener("click", () => {
  modalTitle.textContent = "إضافة مستخدم جديد"
  userForm.reset()
  editingUserId = null
  document.getElementById("userCode").disabled = false
  modal.classList.add("active")
})

// Close modal
function closeUserModal() {
  modal.classList.remove("active")
  userForm.reset()
  editingUserId = null
  document.getElementById("userCode").disabled = false
}

closeModal.addEventListener("click", closeUserModal)
cancelBtn.addEventListener("click", closeUserModal)

modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    closeUserModal()
  }
})

// Form submission
userForm.addEventListener("submit", async (e) => {
  e.preventDefault()

  const users = await getUsers()
  const code = document.getElementById("userCode").value
  const name = document.getElementById("userName").value
  const password = document.getElementById("userPassword").value
  const roleSelect = document.getElementById("userRole")
  const role = roleSelect.value || roleSelect.options[roleSelect.selectedIndex]?.value || "موظف"
  const email = document.getElementById("userEmail").value || ""
  
  // التحقق من أن الدور تم اختياره
  if (!role || role === "") {
    alert("الرجاء اختيار الدور")
    return
  }

  // Check if code already exists (when adding new user)
  if (!editingUserId) {
    if (users.find(u => u.code === code)) {
      alert("كود العامل موجود بالفعل!")
      return
    }
  }

  if (editingUserId) {
    // Update existing user
    const userIndex = users.findIndex(u => u.id === editingUserId)
    if (userIndex !== -1) {
      // احتفظ بالصلاحيات إذا كان المودير، أو أعطِ الصلاحيات الكاملة للمدير
      let permissions = users[userIndex].permissions || ["view", "add_movement", "view_reports"]
      if (role === "مدير") {
        permissions = ["all"]
      } else if (role === "مودير") {
        // المودير يحصل على صلاحيات متوسطة (لكن ليس كل الصلاحيات)
        permissions = permissions.includes("all") ? ["view", "add_product", "edit_product", "add_movement", "view_reports"] : permissions
      }
      
      users[userIndex] = {
        ...users[userIndex],
        name,
        password,
        role,
        email,
        permissions: permissions
      }
    }
  } else {
    // Add new user
    let permissions = ["view", "add_movement", "view_reports"]
    if (role === "مدير") {
      permissions = ["all"]
    } else if (role === "مودير") {
      permissions = ["view", "add_product", "edit_product", "add_movement", "view_reports"]
    }
    
    const newUser = {
      id: Date.now(),
      code,
      password,
      name,
      role,
      email,
      permissions: permissions
    }
    users.push(newUser)
  }

  await saveUsers(users)
  closeUserModal()
  await loadUsers()
  showNotification("تم حفظ المستخدم بنجاح", "success")
})

// Load and display users
async function loadUsers() {
  const users = await getUsers()
  const tbody = document.getElementById("usersTableBody")

  if (users.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
            <circle cx="9" cy="7" r="4"></circle>
            <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"></path>
          </svg>
          <p>لا يوجد مستخدمين حالياً</p>
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = users.map(user => {
    // تحديد نوع الـ badge حسب الدور
    let badgeClass = "badge-warning"
    const userRole = user.role || ""
    if (userRole === "مدير" || userRole === "Manager" || userRole.toLowerCase() === "manager") {
      badgeClass = "badge-success"
    } else if (userRole === "مودير" || userRole.toLowerCase() === "moderator") {
      badgeClass = "badge-gold"
    }
    
    // التأكد من ظهور الاسم بشكل صحيح
    const displayName = user.name && user.name.trim() ? user.name : "مستخدم بدون اسم"
    
    return `
    <tr>
      <td><strong>${user.code || "-"}</strong></td>
      <td><strong>${displayName}</strong></td>
      <td><span class="badge ${badgeClass}">${userRole || "موظف"}</span></td>
      <td>${user.email || "-"}</td>
      <td>
        <button class="btn btn-sm btn-secondary" onclick="editUser(${user.id})">تعديل</button>
        <button class="btn btn-sm btn-danger" onclick="deleteUser(${user.id}, '${displayName.replace(/'/g, "&#39;")}')">حذف</button>
        <button class="btn btn-sm btn-primary" onclick="changePassword(${user.id})">تغيير كلمة المرور</button>
      </td>
    </tr>
    `
  }).join("")
}

// Edit user
window.editUser = async (id) => {
  const users = await getUsers()
  const user = users.find(u => u.id === id)
  if (!user) {
    alert("المستخدم غير موجود")
    return
  }

  modalTitle.textContent = "تعديل المستخدم"
  document.getElementById("userCode").value = user.code || ""
  document.getElementById("userCode").disabled = true
  document.getElementById("userName").value = user.name || ""
  document.getElementById("userPassword").value = user.password || ""
  
  // إصلاح اختيار الدور - التأكد من تطابق القيمة بدقة
  const roleSelect = document.getElementById("userRole")
  const userRole = user.role || "موظف"
  roleSelect.value = userRole
  
  // إذا لم تكن القيمة موجودة في القائمة، أضفها
  if (!roleSelect.querySelector(`option[value="${userRole}"]`)) {
    const option = document.createElement("option")
    option.value = userRole
    option.textContent = userRole
    roleSelect.appendChild(option)
    roleSelect.value = userRole
  }
  
  document.getElementById("userEmail").value = user.email || ""

  editingUserId = id
  modal.classList.add("active")
}

// Delete user
window.deleteUser = async (id, name) => {
  if (confirm(`هل أنت متأكد من حذف المستخدم "${name}"؟\n\nلن تتمكن من التراجع عن هذا الإجراء.`)) {
    const users = await getUsers()
    const filtered = users.filter(u => u.id !== id)
    await saveUsers(filtered)
    await loadUsers()
    showNotification("تم حذف المستخدم بنجاح", "success")
  }
}

// Change password
window.changePassword = async (id) => {
  const users = await getUsers()
  const user = users.find(u => u.id === id)
  if (!user) return

  const newPassword = prompt(`أدخل كلمة المرور الجديدة للمستخدم "${user.name}":`)
  if (newPassword && newPassword.length >= 3) {
    user.password = newPassword
    await saveUsers(users)
    showNotification("تم تغيير كلمة المرور بنجاح", "success")
    await loadUsers()
  } else if (newPassword) {
    alert("كلمة المرور يجب أن تكون 3 أحرف على الأقل")
  }
}

// Show notification
function showNotification(message, type = "info") {
  const notification = document.createElement("div")
  notification.className = `notification notification-${type}`
  notification.textContent = message
  document.body.appendChild(notification)
  
  setTimeout(() => {
    notification.classList.add("show")
  }, 100)
  
  setTimeout(() => {
    notification.classList.remove("show")
    setTimeout(() => notification.remove(), 300)
  }, 3000)
}

// Initial load
(async () => {
  await loadUsers()
})()

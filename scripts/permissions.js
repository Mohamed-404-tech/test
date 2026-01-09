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

// Available permissions
const ALL_PERMISSIONS = [
  { id: "view", name: "عرض الأصناف", description: "القدرة على عرض قائمة الأصناف" },
  { id: "add_product", name: "إضافة أصناف", description: "القدرة على إضافة أصناف جديدة" },
  { id: "edit_product", name: "تعديل أصناف", description: "القدرة على تعديل الأصناف الموجودة" },
  { id: "delete_product", name: "حذف أصناف", description: "القدرة على حذف الأصناف" },
  { id: "add_movement", name: "إضافة حركات", description: "القدرة على إضافة حركات المخزون" },
  { id: "view_reports", name: "عرض التقارير", description: "القدرة على عرض التقارير والإحصائيات" },
]

// Load users from localStorage
async function getUsers() {
  const stored = localStorage.getItem("warehouse_users")
  if (stored) {
    return JSON.parse(stored)
  }
  return [
    { 
      id: 1, 
      email: "hfzbt2006@gmail.com", 
      password: "24112006", 
      name: "محمد طارق عطيه محمد العربي", 
      role: "مدير",
      permissions: ["all"]
    },
    { 
      id: 2, 
      email: "2@gmail.com", 
      password: "234", 
      name: "موظف رقم 2", 
      role: "موظف",
      permissions: ["view", "add_movement", "view_reports"]
    },
  ]
}

// Save users to localStorage
async function saveUsers(users) {
  localStorage.setItem("warehouse_users", JSON.stringify(users))
}

// Load and display users permissions
async function loadUsersPermissions() {
  const users = await getUsers()
  const container = document.getElementById("usersPermissionsList")
  
  container.innerHTML = users
    .filter(u => u.role !== "مدير") // لا نعرض المدير
    .map(user => {
      const permissionsHtml = ALL_PERMISSIONS.map(perm => {
        const isChecked = user.permissions.includes("all") || user.permissions.includes(perm.id)
        const isDisabled = user.permissions.includes("all")
        
        return `
          <div class="permission-item">
            <label class="permission-checkbox">
              <input 
                type="checkbox" 
                ${isChecked ? "checked" : ""} 
                ${isDisabled ? "disabled" : ""}
                data-user-id="${user.id}"
                data-permission-id="${perm.id}"
                onchange="togglePermission(${user.id}, '${perm.id}')"
              >
              <span class="checkmark"></span>
              <div class="permission-info">
                <strong>${perm.name}</strong>
                <small>${perm.description}</small>
              </div>
            </label>
          </div>
        `
      }).join("")
      
      // تحديد badge class حسب الدور
      let roleBadgeClass = "badge-warning"
      const userRole = user.role || ""
      if (userRole === "مدير" || userRole === "Manager" || userRole.toLowerCase() === "manager") {
        roleBadgeClass = "badge-success"
      } else if (userRole === "مودير" || userRole.toLowerCase() === "moderator") {
        roleBadgeClass = "badge-gold"
      }
      
      return `
        <div class="user-permissions-card">
          <div class="user-permissions-header">
            <div>
              <h3>${user.name || "مستخدم"}</h3>
              <p style="color: var(--color-text-secondary); margin-top: 4px; display: flex; align-items: center; gap: 8px;">
                ${user.email || "-"} • <span class="badge ${roleBadgeClass}">${user.role}</span>
              </p>
            </div>
            <button 
              class="btn btn-sm ${user.permissions.includes("all") ? "btn-danger" : "btn-secondary"}"
              onclick="toggleAllPermissions(${user.id})"
            >
              ${user.permissions.includes("all") ? "إلغاء جميع الصلاحيات" : "منح جميع الصلاحيات"}
            </button>
          </div>
          <div class="permissions-grid">
            ${permissionsHtml}
          </div>
        </div>
      `
    }).join("")
  
  if (users.filter(u => u.role !== "مدير").length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
        </svg>
        <p>لا يوجد موظفين حالياً</p>
      </div>
    `
  }
}

// Toggle permission
window.togglePermission = async (userId, permissionId) => {
  const users = await getUsers()
  const user = users.find(u => u.id === userId)
  
  if (!user) return
  
  // Remove "all" if exists
  if (user.permissions.includes("all")) {
    user.permissions = user.permissions.filter(p => p !== "all")
  }
  
  // Toggle permission
  const index = user.permissions.indexOf(permissionId)
  if (index > -1) {
    user.permissions.splice(index, 1)
  } else {
    user.permissions.push(permissionId)
  }
  
  await saveUsers(users)
  await loadUsersPermissions()
  
  // Show success message
  showNotification("تم تحديث الصلاحيات بنجاح", "success")
}

// Toggle all permissions
window.toggleAllPermissions = async (userId) => {
  const users = await getUsers()
  const user = users.find(u => u.id === userId)
  
  if (!user) return
  
  if (user.permissions.includes("all")) {
    user.permissions = ["view", "add_movement", "view_reports"] // Default permissions
  } else {
    user.permissions = ["all"]
  }
  
  await saveUsers(users)
  await loadUsersPermissions()
  
  showNotification("تم تحديث الصلاحيات بنجاح", "success")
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
  await loadUsersPermissions()
})()

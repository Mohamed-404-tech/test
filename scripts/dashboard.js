// فحص المصادقة
auth.requireAuth()

// تحديث معلومات المستخدم في الشريط الجانبي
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
  
  // إظهار رابط الصلاحيات والمستخدمين للمدير فقط
  if (auth.hasPermission("all")) {
    const permissionsLink = document.getElementById("permissionsLink")
    const usersLink = document.getElementById("usersLink")
    if (permissionsLink) {
      permissionsLink.style.display = "flex"
    }
    if (usersLink) {
      usersLink.style.display = "flex"
    }
  }
}

// تسجيل الخروج
document.getElementById("logoutBtn").addEventListener("click", () => {
  auth.logout()
})

// تحميل الإحصائيات
async function loadStats() {
  const stats = await storage.getStats()

  document.getElementById("totalProducts").textContent = stats.totalProducts
  document.getElementById("totalValue").textContent = stats.totalValue.toLocaleString("ar-EG") + " ج.م"
  document.getElementById("lowStockCount").textContent = stats.lowStockCount
  document.getElementById("outOfStockCount").textContent = stats.outOfStockCount
}

// تحميل جدول الأصناف الناقصة
async function loadLowStockTable() {
  const lowStockProducts = await storage.getLowStockProducts()
  const tbody = document.getElementById("lowStockTableBody")

  if (lowStockProducts.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 40px; color: var(--color-text-secondary);">
          لا توجد أصناف ناقصة حالياً
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = lowStockProducts
    .slice(0, 5)
    .map(
      (product) => `
    <tr>
      <td><strong>${product.name}</strong><br><small style="color: var(--color-text-secondary);">${product.sku}</small></td>
      <td><span class="badge badge-success">${product.warehouse || "غير محدد"}</span></td>
      <td>${product.quantity} ${product.unit}</td>
      <td>${product.minQuantity} ${product.unit}</td>
      <td>
        <span class="badge ${product.quantity === 0 ? "badge-danger" : "badge-warning"}">
          ${product.quantity === 0 ? "منتهي" : "ناقص"}
        </span>
      </td>
    </tr>
  `,
    )
    .join("")
}

// تحميل جدول آخر الحركات
async function loadRecentMovements() {
  const movements = await storage.getRecentMovements(5)
  const tbody = document.getElementById("recentMovementsTableBody")

  if (movements.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 40px; color: var(--color-text-secondary);">
          لا توجد حركات مخزنية حتى الآن
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = movements
    .map((movement) => {
      const date = new Date(movement.date)
      const formattedDate = date.toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
      const formattedTime = date.toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      })

      const typeText = movement.type === "in" ? "استلام" : movement.type === "out" ? "صرف" : "جرد"
      const typeClass =
        movement.type === "in" ? "badge-success" : movement.type === "out" ? "badge-danger" : "badge-warning"

      let takenFromReceived = "-"
      if (movement.type === "out" && movement.takenFrom) {
        takenFromReceived = `<span style="color: var(--color-danger); font-weight: 600;">📤 ${movement.takenFrom}</span>`
      } else if (movement.type === "in" && movement.receivedFrom) {
        takenFromReceived = `<span style="color: var(--color-secondary); font-weight: 600;">📥 ${movement.receivedFrom}</span>`
      }

      return `
      <tr>
        <td>
          <div>${formattedDate}</div>
          <small style="color: var(--color-text-secondary);">${formattedTime}</small>
        </td>
        <td>${movement.productName}</td>
        <td><span class="badge badge-success">${movement.warehouse || "غير محدد"}</span></td>
        <td><span class="badge ${typeClass}">${typeText}</span></td>
        <td><strong>${movement.quantity} ${movement.type === "adjust" ? "→ " + movement.newQuantity : ""}</strong></td>
        <td>${takenFromReceived}</td>
        <td>${movement.user}</td>
      </tr>
    `
    })
    .join("")
}

// Listen for storage changes (from other tabs/windows)
window.addEventListener('storage', async () => {
  await loadStats()
  await loadLowStockTable()
  await loadRecentMovements()
})

// Periodic refresh to ensure data is up to date
setInterval(async () => {
  await loadStats()
  await loadLowStockTable()
  await loadRecentMovements()
}, 10000) // Refresh every 10 seconds

// تحميل جميع البيانات عند تحميل الصفحة
(async () => {
  await loadStats()
  await loadLowStockTable()
  await loadRecentMovements()
})()

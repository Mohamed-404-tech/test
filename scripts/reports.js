// Check authentication
auth.requireAuth()

// Check if user can view reports
if (!auth.canViewReports()) {
  alert("ليس لديك صلاحية لعرض التقارير")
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

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  auth.logout()
})

// Initialize charts
let stockStatusChart = null
let categoryValueChart = null

// Load summary stats
function loadSummaryStats() {
  const products = storage.getProducts()
  const movements = storage.getMovements()

  const totalValue = products.reduce((sum, p) => sum + p.quantity * p.price, 0)
  const activeProducts = products.filter((p) => p.quantity > 0).length

  document.getElementById("totalValue").textContent = totalValue.toLocaleString("ar-EG") + " ج.م"
  document.getElementById("activeProducts").textContent = activeProducts
  document.getElementById("totalMovements").textContent = movements.length
}

// Load stock status chart
function loadStockStatusChart() {
  const products = storage.getProducts()

  const inStock = products.filter((p) => p.quantity > p.minQuantity).length
  const lowStock = products.filter((p) => p.quantity > 0 && p.quantity <= p.minQuantity).length
  const outOfStock = products.filter((p) => p.quantity === 0).length

  const ctx = document.getElementById("stockStatusChart")

  if (stockStatusChart) {
    stockStatusChart.destroy()
  }

  stockStatusChart = new Chart(ctx, {
    type: "doughnut",
    data: {
      labels: ["متوفر", "ناقص", "منتهي"],
      datasets: [
        {
          data: [inStock, lowStock, outOfStock],
          backgroundColor: ["#10b981", "#f59e0b", "#ef4444"],
          borderWidth: 0,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: "bottom",
          rtl: true,
          labels: {
            font: {
              family: "Cairo",
              size: 14,
            },
            padding: 15,
          },
        },
      },
    },
  })
}

// Load category value chart
function loadCategoryValueChart() {
  const products = storage.getProducts()

  const categoryData = {}
  products.forEach((p) => {
    if (!categoryData[p.category]) {
      categoryData[p.category] = 0
    }
    categoryData[p.category] += p.quantity * p.price
  })

  const categories = Object.keys(categoryData)
  const values = Object.values(categoryData)

  const ctx = document.getElementById("categoryValueChart")

  if (categoryValueChart) {
    categoryValueChart.destroy()
  }

  categoryValueChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: categories,
      datasets: [
        {
          label: "القيمة (جنيه مصري)",
          data: values,
          backgroundColor: "#2563eb",
          borderRadius: 6,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      indexAxis: "y",
      plugins: {
        legend: {
          display: false,
        },
      },
      scales: {
        x: {
          ticks: {
            font: {
              family: "Cairo",
            },
          },
        },
        y: {
          ticks: {
            font: {
              family: "Cairo",
            },
          },
        },
      },
    },
  })
}

// Load out of stock products table
function loadOutOfStockTable() {
  const products = storage.getOutOfStockProducts()
  const movements = storage.getMovements()
  const tbody = document.getElementById("outOfStockTableBody")

  document.getElementById("outOfStockBadge").textContent = `${products.length} صنف`

  if (products.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; padding: 40px; color: var(--color-text-secondary);">
          لا توجد أصناف منتهية من المخزن
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = products
    .map((product) => {
      const createdDate = new Date(product.createdAt)
      const formattedCreated = createdDate.toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })

      // Find last movement for this product
      const productMovements = movements.filter((m) => m.productId === product.id)
      let lastMovement = "-"
      if (productMovements.length > 0) {
        const lastMove = productMovements[0]
        const moveDate = new Date(lastMove.date)
        lastMovement = moveDate.toLocaleDateString("ar-EG", {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      }

      return `
      <tr>
        <td>
          <strong>${product.name}</strong><br>
          <small style="color: var(--color-text-secondary);">${product.sku}</small>
        </td>
        <td>${product.category}</td>
        <td>${formattedCreated}</td>
        <td>${lastMovement}</td>
      </tr>
    `
    })
    .join("")
}

// Load most moved products table
function loadMostMovedTable() {
  const mostMoved = storage.getMostMovedProducts()
  const products = storage.getProducts()
  const tbody = document.getElementById("mostMovedTableBody")

  if (mostMoved.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align: center; padding: 40px; color: var(--color-text-secondary);">
          لا توجد حركات خروج حتى الآن
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = mostMoved
    .map((item) => {
      const product = products.find((p) => p.id === item.productId)
      const currentQty = product ? product.quantity : 0
      const totalOut = item.outQuantity
      const percentage = totalOut > 0 ? ((totalOut / (totalOut + currentQty)) * 100).toFixed(1) : 0

      return `
      <tr>
        <td><strong>${item.productName}</strong></td>
        <td>${totalOut}</td>
        <td>${currentQty}</td>
        <td>
          <div style="display: flex; align-items: center; gap: 12px;">
            <div style="flex: 1; height: 8px; background: var(--color-border); border-radius: 4px; overflow: hidden;">
              <div style="height: 100%; background: var(--color-danger); width: ${percentage}%;"></div>
            </div>
            <span style="font-weight: 600; color: var(--color-danger);">${percentage}%</span>
          </div>
        </td>
      </tr>
    `
    })
    .join("")
}

// Load low stock table
function loadLowStockTable() {
  const products = storage.getLowStockProducts()
  const tbody = document.getElementById("lowStockTableBody")

  const lowStockNotOut = products.filter((p) => p.quantity > 0)
  document.getElementById("lowStockBadge").textContent = `${lowStockNotOut.length} صنف`

  if (lowStockNotOut.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="5" style="text-align: center; padding: 40px; color: var(--color-text-secondary);">
          لا توجد أصناف ناقصة حالياً
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = lowStockNotOut
    .map((product) => {
      const shortage = product.minQuantity - product.quantity
      const requiredValue = shortage * product.price

      return `
      <tr>
        <td>
          <strong>${product.name}</strong><br>
          <small style="color: var(--color-text-secondary);">${product.sku}</small>
        </td>
        <td>${product.quantity} ${product.unit}</td>
        <td>${product.minQuantity} ${product.unit}</td>
        <td><span class="badge badge-warning">${shortage} ${product.unit}</span></td>
        <td>${requiredValue.toLocaleString("ar-EG")} ج.م</td>
      </tr>
    `
    })
    .join("")
}

// Load monthly report
function loadMonthlyReport() {
  const products = storage.getProducts()
  const movements = storage.getMovements()

  // Get current month movements
  const currentDate = new Date()
  const currentMonth = currentDate.getMonth()
  const currentYear = currentDate.getFullYear()

  const monthMovements = movements.filter((m) => {
    const moveDate = new Date(m.date)
    return moveDate.getMonth() === currentMonth && moveDate.getFullYear() === currentYear
  })

  const inMovements = monthMovements.filter((m) => m.type === "in").length
  const outMovements = monthMovements.filter((m) => m.type === "out").length
  const adjustMovements = monthMovements.filter((m) => m.type === "adjust").length

  document.getElementById("reportDate").textContent = currentDate.toLocaleDateString("ar-EG", {
    year: "numeric",
    month: "long",
  })
  document.getElementById("inMovements").textContent = inMovements
  document.getElementById("outMovements").textContent = outMovements
  document.getElementById("adjustMovements").textContent = adjustMovements

  const tbody = document.getElementById("monthlyReportTableBody")

  if (products.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 40px; color: var(--color-text-secondary);">
          لا توجد أصناف في المخزن
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = products
    .map((product) => {
      const value = product.quantity * product.price
      const productMovements = monthMovements.filter((m) => m.productId === product.id).length

      const lastUpdate = product.updatedAt || product.createdAt
      const updateDate = new Date(lastUpdate)
      const formattedUpdate = updateDate.toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
      const formattedTime = updateDate.toLocaleTimeString("ar-EG", {
        hour: "2-digit",
        minute: "2-digit",
      })

      return `
      <tr>
        <td>
          <strong>${product.name}</strong><br>
          <small style="color: var(--color-text-secondary);">${product.category}</small>
        </td>
        <td><span class="badge badge-success">${product.warehouse || "غير محدد"}</span></td>
        <td>${product.quantity} ${product.unit}</td>
        <td>${value.toLocaleString("ar-EG")} ج.م</td>
        <td>${productMovements} حركة</td>
        <td>
          <div>${formattedUpdate}</div>
          <small style="color: var(--color-text-secondary);">${formattedTime}</small>
        </td>
      </tr>
    `
    })
    .join("")
}

// Print report function
window.printReport = () => {
  window.print()
}

// Load all reports
function loadAllReports() {
  loadSummaryStats()
  loadStockStatusChart()
  loadCategoryValueChart()
  loadOutOfStockTable()
  loadMostMovedTable()
  loadLowStockTable()
  loadMonthlyReport()
}

// Initial load
loadAllReports()

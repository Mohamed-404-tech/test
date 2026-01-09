// Check authentication
auth.requireAuth()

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

// Modal management
const modal = document.getElementById("movementModal")
const closeModal = document.getElementById("closeModal")
const cancelBtn = document.getElementById("cancelBtn")
const movementForm = document.getElementById("movementForm")
const modalTitle = document.getElementById("modalTitle")
const movementTypeInput = document.getElementById("movementType")

// Open movement modal
window.openMovementModal = (type) => {
  // Reset editing state
  editingMovementId = null
  
  const titles = {
    in: "استلام بضائع",
    out: "صرف بضائع",
    adjust: "جرد المخزن",
  }

  const submitBtns = {
    in: "استلام",
    out: "صرف",
    adjust: "حفظ الجرد",
  }

  modalTitle.textContent = titles[type] || "حركة مخزون"
  document.getElementById("submitBtn").textContent = submitBtns[type] || "حفظ"
  movementTypeInput.value = type

  // Show/hide fields based on type
  const quantityGroup = document.getElementById("quantityGroup")
  const adjustGroup = document.getElementById("adjustGroup")
  const takenFromGroup = document.getElementById("takenFromGroup")
  const receivedFromGroup = document.getElementById("receivedFromGroup")
  const quantityInput = document.getElementById("quantity")
  const newQuantityInput = document.getElementById("newQuantity")
  const takenFromInput = document.getElementById("takenFrom")
  const receivedFromInput = document.getElementById("receivedFrom")

  // Reset all fields
  takenFromGroup.style.display = "none"
  receivedFromGroup.style.display = "none"
  takenFromInput.required = false
  receivedFromInput.required = false

  if (type === "adjust") {
    quantityGroup.style.display = "none"
    adjustGroup.style.display = "block"
    quantityInput.required = false
    newQuantityInput.required = true
  } else if (type === "out") {
    // For outgoing movements - show "taken from" field
    quantityGroup.style.display = "block"
    adjustGroup.style.display = "none"
    takenFromGroup.style.display = "block"
    quantityInput.required = true
    newQuantityInput.required = false
    takenFromInput.required = true
  } else if (type === "in") {
    // For incoming movements - show "received from" field
    quantityGroup.style.display = "block"
    adjustGroup.style.display = "none"
    receivedFromGroup.style.display = "block"
    quantityInput.required = true
    newQuantityInput.required = false
    receivedFromInput.required = true
  } else {
    quantityGroup.style.display = "block"
    adjustGroup.style.display = "none"
    quantityInput.required = true
    newQuantityInput.required = false
  }

  loadProductsToSelect()
  movementForm.reset()
  movementTypeInput.value = type
  modal.classList.add("active")
}

// Load products into select dropdown
function loadProductsToSelect() {
  const products = storage.getProducts()
  const select = document.getElementById("productSelect")

  select.innerHTML = '<option value="">اختر الصنف</option>'
  products.forEach((product) => {
    const option = document.createElement("option")
    option.value = product.id
    option.textContent = `${product.name} (${product.sku}) - الكمية الحالية: ${product.quantity}`
    select.appendChild(option)
  })
}

// Update current quantity display for adjustment
document.getElementById("productSelect").addEventListener("change", (e) => {
  const productId = Number.parseInt(e.target.value)
  if (productId && movementTypeInput.value === "adjust") {
    const product = storage.getProduct(productId)
    if (product) {
      document.getElementById("currentQuantity").textContent = `${product.quantity} ${product.unit}`
    }
  }
})

// Close modal
function closeMovementModal() {
  modal.classList.remove("active")
  movementForm.reset()
  editingMovementId = null
  modalTitle.textContent = "حركة مخزون"
  // Reset all optional fields
  document.getElementById("takenFromGroup").style.display = "none"
  document.getElementById("receivedFromGroup").style.display = "none"
  document.getElementById("adjustGroup").style.display = "none"
  document.getElementById("quantityGroup").style.display = "block"
}

closeModal.addEventListener("click", closeMovementModal)
cancelBtn.addEventListener("click", closeMovementModal)
modal.addEventListener("click", (e) => {
  if (e.target === modal) {
    closeMovementModal()
  }
})

// This is now handled in the section below

// Check if user is admin
const isAdmin = auth.hasPermission("all")

// Show/hide actions column header
if (isAdmin) {
  const actionsHeader = document.getElementById("actionsHeader")
  if (actionsHeader) {
    actionsHeader.style.display = "table-cell"
  }
}

// Load and display movements
function loadMovements(filterType = "all") {
  let movements = storage.getMovements()

  // Filter by type
  if (filterType !== "all") {
    movements = movements.filter((m) => m.type === filterType)
  }

  const tbody = document.getElementById("movementsTableBody")
  const colspan = isAdmin ? "9" : "8"

  if (movements.length === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="${colspan}" class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M7 10v12M15 5v12"></path>
          </svg>
          <p>لا توجد حركات مخزنية ${filterType !== "all" ? "من هذا النوع" : ""}</p>
        </td>
      </tr>
    `
    return
  }

  tbody.innerHTML = movements
    .map((movement) => {
      const date = new Date(movement.date)
      const formattedDate = date.toLocaleDateString("ar-EG", {
        weekday: "long",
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

      let quantityDisplay = movement.quantity
      if (movement.type === "adjust") {
        quantityDisplay = `تعديل → ${movement.newQuantity}`
      }

      let takenFromReceived = "-"
      if (movement.type === "out" && movement.takenFrom) {
        takenFromReceived = `<span style="color: var(--color-danger); font-weight: 600;">📤 ${movement.takenFrom}</span>`
      } else if (movement.type === "in" && movement.receivedFrom) {
        takenFromReceived = `<span style="color: var(--color-secondary); font-weight: 600;">📥 ${movement.receivedFrom}</span>`
      }

      const actionsColumn = isAdmin ? `
        <td>
          <button class="btn btn-sm btn-secondary" onclick="editMovement(${movement.id})">تعديل</button>
          <button class="btn btn-sm btn-danger" onclick="deleteMovement(${movement.id})">حذف</button>
        </td>
      ` : ""

      return `
      <tr>
        <td>
          <div><strong>${formattedDate}</strong></div>
          <small style="color: var(--color-text-secondary);">الساعة ${formattedTime}</small>
        </td>
        <td><strong>${movement.productName}</strong></td>
        <td><span class="badge badge-success">${movement.warehouse || "غير محدد"}</span></td>
        <td><span class="badge ${typeClass}">${typeText}</span></td>
        <td><strong>${quantityDisplay}</strong></td>
        <td>${takenFromReceived}</td>
        <td>${movement.user}</td>
        <td>${movement.notes || "-"}</td>
        ${actionsColumn}
      </tr>
    `
    })
    .join("")
}

// Filter movements
document.getElementById("filterType").addEventListener("change", (e) => {
  loadMovements(e.target.value)
})

// Show notification function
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

// Listen for storage changes
window.addEventListener('storage', () => {
  loadMovements()
})

// Periodic refresh
setInterval(() => {
  const filterType = document.getElementById("filterType")?.value || "all"
  loadMovements(filterType)
}, 10000)

// Edit movement
window.editMovement = (id) => {
  if (!isAdmin) {
    alert("ليس لديك صلاحية لتعديل الحركات")
    return
  }
  
  const movement = storage.getMovement(id)
  if (!movement) {
    alert("الحركة غير موجودة")
    return
  }
  
  const type = movement.type
  openMovementModal(type)
  
  // Fill form with movement data
  setTimeout(() => {
    document.getElementById("productSelect").value = movement.productId
    document.getElementById("movementWarehouse").value = movement.warehouse || ""
    
    if (type === "adjust") {
      document.getElementById("newQuantity").value = movement.newQuantity || movement.quantity
    } else {
      document.getElementById("quantity").value = movement.quantity
    }
    
    if (type === "out" && movement.takenFrom) {
      document.getElementById("takenFrom").value = movement.takenFrom
    }
    
    if (type === "in" && movement.receivedFrom) {
      document.getElementById("receivedFrom").value = movement.receivedFrom
    }
    
    document.getElementById("notes").value = movement.notes || ""
    
    // Store movement ID for update
    editingMovementId = id
    modalTitle.textContent = "تعديل الحركة"
  }, 100)
}

// Delete movement
window.deleteMovement = (id) => {
  if (!isAdmin) {
    alert("ليس لديك صلاحية لحذف الحركات")
    return
  }
  
  const movement = storage.getMovement(id)
  if (!movement) {
    alert("الحركة غير موجودة")
    return
  }
  
  if (confirm(`هل أنت متأكد من حذف هذه الحركة؟\n\nالصنف: ${movement.productName}\nالنوع: ${movement.type === "in" ? "استلام" : movement.type === "out" ? "صرف" : "جرد"}\nالكمية: ${movement.quantity}\n\nلن تتمكن من التراجع عن هذا الإجراء.`)) {
    if (storage.deleteMovement(id)) {
      showNotification("تم حذف الحركة بنجاح", "success")
      loadMovements()
    } else {
      alert("حدث خطأ أثناء حذف الحركة")
    }
  }
}

let editingMovementId = null

// Update form submission to handle editing
const originalFormHandler = movementForm.onsubmit
movementForm.addEventListener("submit", (e) => {
  e.preventDefault()

  const productId = Number.parseInt(document.getElementById("productSelect").value)
  const product = storage.getProduct(productId)
  const type = movementTypeInput.value
  const notes = document.getElementById("notes").value

  if (!product) {
    alert("الرجاء اختيار صنف صحيح")
    return
  }

  const warehouse = document.getElementById("movementWarehouse").value
  if (!warehouse) {
    alert("الرجاء اختيار المخزن")
    return
  }

  // Get taken from / received from based on movement type
  const takenFrom = type === "out" ? document.getElementById("takenFrom").value : ""
  const receivedFrom = type === "in" ? document.getElementById("receivedFrom").value : ""

  // Validate required fields
  if (type === "out" && !takenFrom) {
    alert("الرجاء إدخال اسم الشخص أو الجهة التي أخذت الصنف")
    return
  }

  if (type === "in" && !receivedFrom) {
    alert("الرجاء إدخال اسم المورد أو الشخص الذي أدخل الصنف")
    return
  }

  const movementData = {
    productId: product.id,
    productName: product.name,
    type: type,
    notes: notes,
    warehouse: warehouse,
    takenFrom: type === "out" ? takenFrom : null,
    receivedFrom: type === "in" ? receivedFrom : null,
  }

  if (type === "adjust") {
    movementData.newQuantity = Number.parseInt(document.getElementById("newQuantity").value)
    movementData.quantity = Math.abs(movementData.newQuantity - (product.quantity - (editingMovementId ? 0 : 0)))
  } else {
    movementData.quantity = Number.parseInt(document.getElementById("quantity").value)

    // Validate stock for outgoing movements
    if (type === "out" && !editingMovementId && movementData.quantity > product.quantity) {
      alert(`الكمية المطلوبة (${movementData.quantity}) أكبر من الكمية المتاحة (${product.quantity})`)
      return
    }
  }

  if (editingMovementId) {
    // Update existing movement
    if (storage.updateMovement(editingMovementId, movementData)) {
      showNotification("تم تحديث الحركة بنجاح", "success")
      editingMovementId = null
      closeMovementModal()
      loadMovements()
      
      // Reload dashboard if open
      if (typeof loadStats === "function") {
        setTimeout(() => {
          if (window.location.pathname.includes("dashboard.html")) {
            window.location.reload()
          }
        }, 500)
      }
    } else {
      alert("حدث خطأ أثناء تحديث الحركة")
    }
  } else {
    // Add new movement
    storage.addMovement(movementData)
    showNotification("تم حفظ الحركة بنجاح", "success")
    closeMovementModal()
    loadMovements()
    
    // Reload dashboard if open
    if (typeof loadStats === "function") {
      setTimeout(() => {
        if (window.location.pathname.includes("dashboard.html")) {
          window.location.reload()
        }
      }, 500)
    }
  }
})

// editingMovementId is already reset in openMovementModal function above

// Initial load
loadMovements()

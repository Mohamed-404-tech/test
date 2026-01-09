// نظام إدارة الإجازات الأسبوعية
const VACATIONS_STORAGE_KEY = "warehouse_vacations"

// Check authentication
auth.requireAuth()

// Update user info
const user = auth.getUser()
if (user) {
  document.getElementById("userName").textContent = user.name || "مستخدم"
  const userRoleElement = document.getElementById("userRole")
  userRoleElement.textContent = user.role || "مستخدم"
  
  // إضافة class حسب الدور
  userRoleElement.className = "user-role"
  const userRole = user.role || ""
  if (userRole === "مدير" || userRole === "Manager" || userRole.toLowerCase() === "manager") {
    userRoleElement.classList.add("role-admin")
    document.getElementById("permissionsLink").style.display = "block"
    document.getElementById("usersLink").style.display = "block"
  }
}

// Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  auth.logout()
})

// تحميل الإجازات من localStorage
function getVacations() {
  const stored = localStorage.getItem(VACATIONS_STORAGE_KEY)
  return stored ? JSON.parse(stored) : []
}

// حفظ الإجازات في localStorage
function saveVacations(vacations) {
  localStorage.setItem(VACATIONS_STORAGE_KEY, JSON.stringify(vacations))
}

// إضافة إجازة جديدة
document.getElementById("addVacationBtn").addEventListener("click", () => {
  const employeeName = document.getElementById("employeeName").value.trim()
  const vacationDate = document.getElementById("vacationDate").value
  const notes = document.getElementById("vacationNotes").value.trim()

  if (!employeeName || !vacationDate) {
    alert("يرجى إدخال اسم الموظف وتاريخ الإجازة")
    return
  }

  const vacations = getVacations()
  const now = new Date()
  const newVacation = {
    id: Date.now(),
    employeeName: employeeName,
    date: vacationDate,
    notes: notes || "",
    createdAt: now.toISOString(),
    createdBy: user?.name || "مستخدم",
    createdTime: now.toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' })
  }

  vacations.push(newVacation)
  saveVacations(vacations)

  // مسح النموذج
  document.getElementById("employeeName").value = ""
  document.getElementById("vacationDate").value = ""
  document.getElementById("vacationNotes").value = ""

  // إعادة تحميل الجدول إذا كان هناك تاريخ محدد
  const weekStart = document.getElementById("weekStartDate").value
  const weekEnd = document.getElementById("weekEndDate").value
  if (weekStart && weekEnd) {
    loadWeekTable(weekStart, weekEnd)
  }

  showNotification("تم إضافة الإجازة بنجاح", "success")
})

// تحميل الجدول الأسبوعي
function loadWeekTable(startDate, endDate) {
  const vacations = getVacations()
  const start = new Date(startDate)
  const end = new Date(endDate)
  
  // إنشاء أيام الأسبوع
  const daysOfWeek = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  const weekVacations = {}

  // تهيئة الكائن
  daysOfWeek.forEach(day => {
    weekVacations[day] = []
  })

  // تصفية الإجازات حسب الفترة
  vacations.forEach(vacation => {
    const vacationDate = new Date(vacation.date)
    if (vacationDate >= start && vacationDate <= end) {
      const dayIndex = vacationDate.getDay()
      const dayName = daysOfWeek[dayIndex]
      if (weekVacations[dayName]) {
        weekVacations[dayName].push(vacation)
      }
    }
  })

  // عرض الجدول
  displayWeekTable(weekVacations, start, end)
}

// عرض الجدول في الصفحة
function displayWeekTable(weekVacations, startDate, endDate) {
  const tbody = document.getElementById("vacationTableBody")
  const daysOfWeek = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  
  let html = '<tr>'
  
  daysOfWeek.forEach(day => {
    html += `<td class="day-column">`
    const dayVacations = weekVacations[day] || []
    
    if (dayVacations.length === 0) {
      html += '<div style="color: #999; font-style: italic;">لا توجد إجازات</div>'
    } else {
      dayVacations.forEach(vacation => {
        const date = new Date(vacation.date)
        const dateStr = date.toLocaleDateString("ar-EG")
        html += `
          <div class="vacation-item">
            <div>
              <strong>${vacation.employeeName}</strong>
              <div style="font-size: 12px; color: #666; margin-top: 4px;">
                ${dateStr}
                ${vacation.notes ? `<br>${vacation.notes}` : ''}
                <br><small>تم التسجيل: ${vacation.createdBy} - ${vacation.createdTime}</small>
              </div>
            </div>
            <button class="remove-btn" onclick="removeVacation(${vacation.id})">×</button>
          </div>
        `
      })
    }
    
    html += '</td>'
  })
  
  html += '</tr>'
  tbody.innerHTML = html
}

// حذف إجازة
window.removeVacation = function(vacationId) {
  if (!confirm("هل أنت متأكد من حذف هذه الإجازة؟")) {
    return
  }

  const vacations = getVacations()
  const filtered = vacations.filter(v => v.id !== vacationId)
  saveVacations(filtered)

  // إعادة تحميل الجدول
  const weekStart = document.getElementById("weekStartDate").value
  const weekEnd = document.getElementById("weekEndDate").value
  if (weekStart && weekEnd) {
    loadWeekTable(weekStart, weekEnd)
  } else {
    document.getElementById("vacationTableBody").innerHTML = `
      <tr>
        <td colspan="7" style="text-align: center; padding: 40px; color: var(--color-text-secondary);">
          حدد تاريخ البداية والنهاية ثم اضغط "تحميل الأسبوع"
        </td>
      </tr>
    `
  }

  showNotification("تم حذف الإجازة بنجاح", "success")
}

// زر تحميل الأسبوع
document.getElementById("loadWeekBtn").addEventListener("click", () => {
  const startDate = document.getElementById("weekStartDate").value
  const endDate = document.getElementById("weekEndDate").value

  if (!startDate || !endDate) {
    alert("يرجى تحديد تاريخ البداية والنهاية")
    return
  }

  if (new Date(startDate) > new Date(endDate)) {
    alert("تاريخ البداية يجب أن يكون قبل تاريخ النهاية")
    return
  }

  loadWeekTable(startDate, endDate)
})

// تعيين تاريخ البداية والنهاية الحالي (الأسبوع الحالي)
function setCurrentWeek() {
  const today = new Date()
  const dayOfWeek = today.getDay() // 0 = Sunday, 6 = Saturday
  const start = new Date(today)
  start.setDate(today.getDate() - dayOfWeek) // الذهاب إلى يوم الأحد
  
  const end = new Date(start)
  end.setDate(start.getDate() + 6) // الذهاب إلى يوم السبت

  document.getElementById("weekStartDate").value = start.toISOString().split('T')[0]
  document.getElementById("weekEndDate").value = end.toISOString().split('T')[0]
}

// تعيين التواريخ عند تحميل الصفحة
setCurrentWeek()

// تحميل الجدول تلقائياً عند تحميل الصفحة
window.addEventListener("DOMContentLoaded", () => {
  const startDate = document.getElementById("weekStartDate").value
  const endDate = document.getElementById("weekEndDate").value
  if (startDate && endDate) {
    loadWeekTable(startDate, endDate)
  }
})

// تصدير إلى PDF
document.getElementById("exportPdfBtn").addEventListener("click", () => {
  const startDate = document.getElementById("weekStartDate").value
  const endDate = document.getElementById("weekEndDate").value

  if (!startDate || !endDate) {
    alert("يرجى تحديد تاريخ البداية والنهاية أولاً")
    return
  }

  const { jsPDF } = window.jspdf
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4'
  })

  // العنوان
  const startDateFormatted = new Date(startDate).toLocaleDateString("ar-EG")
  const endDateFormatted = new Date(endDate).toLocaleDateString("ar-EG")
  doc.setFontSize(18)
  doc.text("الاجازات الخاصه بي الاسبوع", 148, 15, { align: 'center' })
  doc.setFontSize(14)
  doc.text(`${startDateFormatted} الي ${endDateFormatted}`, 148, 25, { align: 'center' })

  // التاريخ والوقت الحالي
  const now = new Date()
  const currentDate = now.toLocaleDateString("ar-EG")
  const currentTime = now.toLocaleTimeString("ar-EG", { hour: '2-digit', minute: '2-digit' })
  doc.setFontSize(10)
  doc.text(`تم التصدير في: ${currentDate} - ${currentTime}`, 148, 32, { align: 'center' })

  // تحميل البيانات
  const vacations = getVacations()
  const start = new Date(startDate)
  const end = new Date(endDate)
  const daysOfWeek = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  const weekVacations = {}

  daysOfWeek.forEach(day => {
    weekVacations[day] = []
  })

  vacations.forEach(vacation => {
    const vacationDate = new Date(vacation.date)
    if (vacationDate >= start && vacationDate <= end) {
      const dayIndex = vacationDate.getDay()
      const dayName = daysOfWeek[dayIndex]
      if (weekVacations[dayName]) {
        weekVacations[dayName].push(vacation)
      }
    }
  })

  // إنشاء الجدول
  const tableTop = 40
  const colWidth = 148 / 7 // عرض كل عمود
  const rowHeight = 8
  let currentY = tableTop

  // رأس الجدول
  doc.setFillColor(59, 130, 246)
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(12)
  doc.setFont("Arial", "bold")

  let xPos = 10
  daysOfWeek.forEach(day => {
    doc.rect(xPos, currentY, colWidth, rowHeight, 'F')
    doc.text(day, xPos + colWidth / 2, currentY + 5, { align: 'center' })
    xPos += colWidth
  })

  currentY += rowHeight

  // البيانات
  doc.setFillColor(255, 255, 255)
  doc.setTextColor(0, 0, 0)
  doc.setFontSize(9)
  doc.setFont("Arial", "normal")

  // حساب عدد الصفوف المطلوبة
  const maxRows = Math.max(...daysOfWeek.map(day => weekVacations[day].length), 1)

  for (let row = 0; row < maxRows; row++) {
    xPos = 10
    daysOfWeek.forEach(day => {
      doc.rect(xPos, currentY, colWidth, rowHeight, 'S')
      
      const dayVacations = weekVacations[day] || []
      if (dayVacations[row]) {
        const vacation = dayVacations[row]
        const date = new Date(vacation.date)
        const dateStr = date.toLocaleDateString("ar-EG")
        
        // تقسيم النص على عدة أسطر
        const lines = doc.splitTextToSize(
          `${vacation.employeeName}\n${dateStr}\n${vacation.createdBy} - ${vacation.createdTime}`,
          colWidth - 2
        )
        
        let textY = currentY + 3
        lines.forEach((line, index) => {
          doc.text(line, xPos + colWidth / 2, textY, { align: 'center', maxWidth: colWidth - 2 })
          textY += 2.5
        })
      }
      
      xPos += colWidth
    })
    currentY += rowHeight * 2
  }

  // قائمة كاملة بجميع الإجازات
  currentY += 10
  doc.setFontSize(12)
  doc.setFont("Arial", "bold")
  doc.text("قائمة تفصيلية بجميع الإجازات", 148, currentY, { align: 'center' })
  currentY += 8

  doc.setFontSize(9)
  doc.setFont("Arial", "normal")

  const allVacations = vacations
    .filter(v => {
      const vDate = new Date(v.date)
      return vDate >= start && vDate <= end
    })
    .sort((a, b) => new Date(a.date) - new Date(b.date))

  allVacations.forEach((vacation, index) => {
    if (currentY > 190) {
      doc.addPage()
      currentY = 20
    }

    const date = new Date(vacation.date)
    const dateStr = date.toLocaleDateString("ar-EG")
    const createdDate = new Date(vacation.createdAt)
    const createdDateStr = createdDate.toLocaleDateString("ar-EG")
    
    const text = `${index + 1}. ${vacation.employeeName} - إجازة في: ${dateStr}${vacation.notes ? ` (${vacation.notes})` : ''} - تم التسجيل: ${createdDateStr} ${vacation.createdTime} بواسطة: ${vacation.createdBy}`
    
    const lines = doc.splitTextToSize(text, 270)
    lines.forEach(line => {
      doc.text(line, 10, currentY)
      currentY += 4
    })
    currentY += 2
  })

  // حفظ الملف
  const fileName = `vacations_${startDate}_to_${endDate}.pdf`
  doc.save(fileName)

  showNotification("تم تحميل ملف PDF بنجاح", "success")
})

// دالة إظهار الإشعارات
function showNotification(message, type = "info") {
  const notification = document.createElement("div")
  notification.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    padding: 15px 20px;
    background: ${type === "success" ? "#10b981" : "#3b82f6"};
    color: white;
    border-radius: 8px;
    box-shadow: 0 4px 12px rgba(0,0,0,0.15);
    z-index: 10000;
    animation: slideIn 0.3s ease-out;
  `
  notification.textContent = message
  document.body.appendChild(notification)

  setTimeout(() => {
    notification.style.animation = "slideOut 0.3s ease-out"
    setTimeout(() => notification.remove(), 300)
  }, 3000)
}

// إضافة أنيميشن
const style = document.createElement("style")
style.textContent = `
  @keyframes slideIn {
    from {
      transform: translateX(100%);
      opacity: 0;
    }
    to {
      transform: translateX(0);
      opacity: 1;
    }
  }
  @keyframes slideOut {
    from {
      transform: translateX(0);
      opacity: 1;
    }
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }
`
document.head.appendChild(style)

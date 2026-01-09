document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault()

  const code = document.getElementById("username").value
  const password = document.getElementById("password").value
  const errorMessage = document.getElementById("errorMessage")

  const result = await auth.login(code, password)

  if (result.success) {
    window.location.href = "dashboard.html"
  } else {
    errorMessage.textContent = result.message
    errorMessage.style.display = "block"
  }
})

// ==================== Constants and Global Variables ====================
const API_URL = "http://localhost:8000/users";
let users = [];
let currentPage = 1;
const limit = 5;
let sortField = "username";
let sortOrder = "asc";
let token = localStorage.getItem("token") || null;
let username = localStorage.getItem("username") || null;

// ==================== Authentication and User UI ====================
// Show currently logged-in user
const showLoggedUser = () => {
  const userSpan = document.getElementById("userSpan");
  userSpan.textContent = username ? `Welcome, ${username}` : "";
};

// Enable/disable login form based on current role
const updateLoginUI = () => {
  const role = localStorage.getItem("role");
  const loginInput = document.getElementById("loginUsername");
  const passwordInput = document.getElementById("loginPassword");
  const loginBtn = document.getElementById("loginBtn");

  if (role) {
    loginInput.disabled = true;
    passwordInput.disabled = true;
    loginBtn.disabled = true;
  } else {
    loginInput.disabled = false;
    passwordInput.disabled = false;
    loginBtn.disabled = false;
  }
};

// Show/hide admin-only UI elements
const updateUIByRole = () => {
  const role = localStorage.getItem("role");
  const wrapper = document.getElementById("userFormWrapper");
  wrapper.style.display = role === "admin" ? "block" : "none";
  renderTable(); // Update table buttons according to role
};

// Login function
const login = async () => {
  const inputUsername = document.getElementById("loginUsername").value;
  const password = document.getElementById("loginPassword").value;

  if (!inputUsername || !password) {
    alert("Please enter username and password");
    return;
  }

  try {
    const res = await fetch(`${API_URL}/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: inputUsername, password }),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.error || "Login failed");
    }

    const data = await res.json();
    token = data.token;
    username = inputUsername;
    const role = data.role;

    localStorage.setItem("token", token);
    localStorage.setItem("username", username);
    localStorage.setItem("role", role);

    showLoggedUser();
    updateUIByRole();
    updateLoginUI();
    alert("Login successful!");
    await loadUsers();
  } catch (e) {
    console.error(e);
    alert("Login error: " + e.message);
  }
};

// Logout function
const logout = () => {
  token = null;
  username = null;
  localStorage.removeItem("token");
  localStorage.removeItem("username");
  localStorage.removeItem("role");
  showLoggedUser();
  updateUIByRole();
  updateLoginUI();
  renderTable();
  alert("You have been logged out");
};

// ==================== CRUD Operations ====================

// View user details in modal
const viewUser = (id) => {
  const user = users.find((u) => u._id === id);
  if (!user) return;

  document.getElementById("detailUsername").textContent = user.username;
  document.getElementById("detailFirstName").textContent = user.first_name;
  document.getElementById("detailLastName").textContent = user.last_name;
  document.getElementById("detailGender").textContent = user.gender;
  document.getElementById("detailBirthdate").textContent = new Date(
    user.birthdate,
  ).toLocaleDateString();

  const modal = new bootstrap.Modal(document.getElementById("userDetailModal"));
  modal.show();
};

// Fill form to edit existing user
const editUser = (id) => {
  if (!token) {
    alert("Please login first!");
    return;
  }

  const user = users.find((u) => u._id === id);
  if (!user) return;

  document.getElementById("userId").value = user._id;
  document.getElementById("username").value = user.username;
  document.getElementById("password").value = "";
  document.getElementById("password").placeholder =
    "Leave empty to keep current password";
  document.getElementById("first_name").value = user.first_name;
  document.getElementById("last_name").value = user.last_name;
  document.getElementById("gender").value = user.gender;
  document.getElementById("birthdate").value = user.birthdate.split("T")[0];
  document.getElementById("password").removeAttribute("required");
  document.getElementById("formHeader").textContent = "Update user information";
};

// Delete user
const deleteUser = async (id) => {
  if (!token) {
    alert("Please login first!");
    return;
  }
  if (!confirm("Are you sure you want to delete this user?")) return;

  try {
    await fetch(`${API_URL}/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    await loadUsers();
    resetForm();
  } catch (e) {
    console.error(e);
    alert("Error deleting user");
  }
};

// Submit form for create/update user
const submitForm = async (e) => {
  e.preventDefault();
  if (!token) {
    alert("Please login first!");
    return;
  }

  const birthdate = new Date(document.getElementById("birthdate").value);
  if (birthdate > new Date()) {
    alert("Birthdate cannot be in the future");
    return;
  }

  const id = document.getElementById("userId").value.trim();
  const passwordValue = document.getElementById("password").value;

  if (!id && passwordValue.trim() === "") {
    const passwordInput = document.getElementById("password");
    passwordInput.focus();
    passwordInput.setCustomValidity("Password is required!");
    passwordInput.reportValidity();
    return;
  }

  document.getElementById("password").setCustomValidity("");

  const userData = {
    username: document.getElementById("username").value,
    first_name: document.getElementById("first_name").value,
    last_name: document.getElementById("last_name").value,
    gender: document.getElementById("gender").value,
    birthdate: document.getElementById("birthdate").value,
  };

  if (passwordValue !== "") userData.password = passwordValue;

  try {
    const method = id ? "PUT" : "POST";
    const url = id ? `${API_URL}/${id}` : API_URL;

    await fetch(url, {
      method,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(userData),
    });

    resetForm();
    await loadUsers();
  } catch (e) {
    console.error(e);
    alert("Error saving user");
  }
};

// ==================== Table Rendering ====================
const renderTable = () => {
  const tbody = document.getElementById("usersTable");
  tbody.innerHTML = "";

  const sorted = [...users].sort((a, b) => {
    if (a[sortField] < b[sortField]) return sortOrder === "asc" ? -1 : 1;
    if (a[sortField] > b[sortField]) return sortOrder === "asc" ? 1 : -1;
    return 0;
  });

  const start = (currentPage - 1) * limit;
  const paginated = sorted.slice(start, start + limit);

  const role = localStorage.getItem("role");

  paginated.forEach((u) => {
    const tr = document.createElement("tr");
    let adminButtons = "";
    if (role === "admin") {
      adminButtons = `
                <button class="btn btn-sm btn-warning edit-btn">Edit</button>
                <button class="btn btn-sm btn-danger delete-btn">Delete</button>
            `;
    }

    tr.innerHTML = `
            <td>${u.username}</td>
            <td>${u.first_name}</td>
            <td>${u.last_name}</td>
            <td>${u.gender}</td>
            <td>${new Date(u.birthdate).toLocaleDateString()}</td>
            <td>
                <button class="btn btn-sm btn-info view-btn">View</button>
                ${adminButtons}
            </td>
        `;

    tr.querySelector(".view-btn").addEventListener("click", () =>
      viewUser(u._id),
    );
    if (role === "admin") {
      tr.querySelector(".edit-btn").addEventListener("click", () =>
        editUser(u._id),
      );
      tr.querySelector(".delete-btn").addEventListener("click", () =>
        deleteUser(u._id),
      );
    }

    tbody.appendChild(tr);
  });
};

// ==================== Pagination ====================
const renderPagination = () => {
  const pagination = document.getElementById("pagination");
  pagination.innerHTML = "";
  const pages = Math.ceil(users.length / limit);

  for (let i = 1; i <= pages; i++) {
    const li = document.createElement("li");
    li.className = `page-item ${i === currentPage ? "active" : ""}`;

    const span = document.createElement("span");
    span.className = "page-link";
    span.textContent = i;
    span.style.cursor = "pointer";
    span.addEventListener("click", () => goToPage(i));

    li.appendChild(span);
    pagination.appendChild(li);
  }
};

const goToPage = (page) => {
  currentPage = page;
  renderTable();
  renderPagination();
};

// ==================== Sorting ====================
const initSorting = () => {
  document.querySelectorAll("th[data-sort]").forEach((th) => {
    th.addEventListener("click", () => {
      const field = th.dataset.sort;
      if (sortField === field) sortOrder = sortOrder === "asc" ? "desc" : "asc";
      else sortField = field;
      renderTable();
    });
  });
};

// ==================== Utility Functions ====================
const resetForm = () => {
  const form = document.getElementById("userForm");
  form.reset();
  document.getElementById("userId").value = "";
  document.getElementById("password").setAttribute("required", true);
  document.getElementById("formHeader").textContent =
    "Fill in the fields to create a new user";
};

// ==================== Load Users ====================
const loadUsers = async () => {
  try {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    users = await res.json();
    currentPage = 1;
    renderTable();
    renderPagination();
  } catch (e) {
    console.error("Fetch failed:", e);
    alert("Error loading users");
  }
};

// ==================== Initialization ====================
document.getElementById("loginBtn").addEventListener("click", login);
document.getElementById("logoutBtn").addEventListener("click", logout);
document.getElementById("userForm").addEventListener("submit", submitForm);
document.getElementById("cancelBtn").addEventListener("click", resetForm);
document.getElementById("password").addEventListener("input", () => {
  document.getElementById("password").setCustomValidity("");
});

const birthdateInput = document.getElementById("birthdate");
birthdateInput.max = new Date().toISOString().split("T")[0];

// Initial function calls
showLoggedUser();
updateUIByRole();
updateLoginUI();
loadUsers();
initSorting();

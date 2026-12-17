const today = new Date();
const toISODate = (date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return localDate.toISOString().slice(0, 10);
};
const shiftDate = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toISODate(date);
};
const formatDate = (value) => new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
}).format(new Date(`${value}T00:00:00`));

const patients = [
  { id: "RS-24081", name: "Alya Putri", birthDate: "1998-04-15", gender: "Perempuan", phone: "0812••••3421", visitDate: shiftDate(0), doctor: "dr. Nadia A.", status: "Terjadwal", color: "lavender" },
  { id: "RS-24080", name: "Rizky Mahendra", birthDate: "1989-11-02", gender: "Laki-laki", phone: "0813••••9854", visitDate: shiftDate(0), doctor: "dr. Bima P.", status: "Menunggu", color: "green" },
  { id: "RS-24079", name: "Citra Lestari", birthDate: "2001-07-23", gender: "Perempuan", phone: "0857••••1258", visitDate: shiftDate(-1), doctor: "dr. Sinta R.", status: "Selesai", color: "peach" },
  { id: "RS-24078", name: "Dimas Saputra", birthDate: "1995-02-11", gender: "Laki-laki", phone: "0812••••7782", visitDate: shiftDate(1), doctor: "dr. Nadia A.", status: "Terjadwal", color: "blue" },
  { id: "RS-24077", name: "Nadia Permata", birthDate: "1992-09-07", gender: "Perempuan", phone: "0821••••4160", visitDate: shiftDate(0), doctor: "dr. Sinta R.", status: "Selesai", color: "lavender" },
];

const tableBody = document.querySelector("#patient-table-body");
const searchInput = document.querySelector("#patient-search");
const statusFilter = document.querySelector("#status-filter");
const emptyState = document.querySelector("#empty-state");
const dialog = document.querySelector("#patient-dialog");
const form = document.querySelector("#patient-form");
const appointmentList = document.querySelector("#appointment-list");
const toast = document.querySelector("#toast");
let toastTimeout;

const initials = (name) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
const statusClass = (status) => `status-${status.toLowerCase()}`;

function renderPatients() {
  const query = searchInput.value.trim().toLocaleLowerCase("id-ID");
  const selectedStatus = statusFilter.value;
  const visiblePatients = patients.filter((patient) => {
    const matchesQuery = `${patient.name} ${patient.id}`.toLocaleLowerCase("id-ID").includes(query);
    return matchesQuery && (selectedStatus === "all" || patient.status === selectedStatus);
  });

  tableBody.replaceChildren();
  visiblePatients.forEach((patient) => {
    const row = document.createElement("tr");
    const nameCell = document.createElement("td");
    const nameWrap = document.createElement("span");
    const avatar = document.createElement("span");
    const name = document.createElement("span");
    nameWrap.className = "patient-name-cell";
    avatar.className = `patient-avatar avatar-${patient.color}`;
    avatar.textContent = initials(patient.name);
    avatar.setAttribute("aria-hidden", "true");
    name.textContent = patient.name;
    nameWrap.append(avatar, name);
    nameCell.append(nameWrap);

    const numberCell = document.createElement("td");
    numberCell.className = "patient-number";
    numberCell.textContent = patient.id;
    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(patient.visitDate);
    const doctorCell = document.createElement("td");
    doctorCell.textContent = patient.doctor;
    const statusCell = document.createElement("td");
    const status = document.createElement("span");
    status.className = `status-pill ${statusClass(patient.status)}`;
    status.textContent = patient.status;
    statusCell.append(status);

    const actionCell = document.createElement("td");
    const removeButton = document.createElement("button");
    removeButton.className = "row-action";
    removeButton.type = "button";
    removeButton.dataset.removePatient = patient.id;
    removeButton.setAttribute("aria-label", `Hapus data ${patient.name}`);
    const removeIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const removePath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    removeIcon.setAttribute("viewBox", "0 0 24 24");
    removeIcon.setAttribute("aria-hidden", "true");
    removePath.setAttribute("d", "M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3");
    removeIcon.append(removePath);
    removeButton.append(removeIcon);
    actionCell.append(removeButton);

    row.append(nameCell, numberCell, dateCell, doctorCell, statusCell, actionCell);
    tableBody.append(row);
  });

  const hasVisiblePatients = visiblePatients.length > 0;
  document.querySelector(".table-wrap table").hidden = !hasVisiblePatients;
  emptyState.hidden = hasVisiblePatients;
  document.querySelector("#empty-title").textContent = patients.length ? "Pasien tidak ditemukan" : "Belum ada data pasien";
  document.querySelector("#empty-message").textContent = patients.length
    ? "Coba ubah kata kunci atau filter status pasien."
    : "Tambahkan pasien untuk mulai mengelola kunjungan klinik.";
  document.querySelector("#table-count").textContent = `Menampilkan ${visiblePatients.length} dari ${patients.length} pasien`;
  document.querySelector("#stat-total").textContent = patients.length;
  document.querySelector("#stat-today").textContent = patients.filter((patient) => patient.visitDate === toISODate(today)).length;
  document.querySelector("#stat-follow-up").textContent = patients.filter((patient) => patient.status !== "Selesai").length;
  document.querySelector("#nav-patient-count").textContent = patients.length;
  document.querySelector("#chart-total").textContent = [...document.querySelectorAll(".bar span")]
    .reduce((total, label) => total + Number(label.textContent), 0);
  renderAppointments();
}

function renderAppointments() {
  const todayAppointments = patients
    .filter((patient) => patient.visitDate === toISODate(today))
    .slice(0, 4);
  appointmentList.replaceChildren();
  if (!todayAppointments.length) {
    const message = document.createElement("p");
    message.className = "appointment-empty";
    message.textContent = "Tidak ada jadwal kunjungan hari ini.";
    appointmentList.append(message);
    return;
  }

  todayAppointments.forEach((patient, index) => {
    const item = document.createElement("div");
    item.className = "appointment-item";
    const time = document.createElement("span");
    time.className = "appointment-time";
    time.textContent = ["09.00", "10.30", "13.00", "14.30"][index];
    const avatar = document.createElement("span");
    avatar.className = `appointment-avatar avatar-${patient.color}`;
    avatar.textContent = initials(patient.name);
    avatar.setAttribute("aria-hidden", "true");
    const info = document.createElement("span");
    info.className = "appointment-info";
    const name = document.createElement("strong");
    name.textContent = patient.name;
    const doctor = document.createElement("span");
    doctor.textContent = patient.doctor;
    info.append(name, doctor);
    const status = document.createElement("span");
    status.className = `appointment-status ${patient.status === "Menunggu" ? "status-menunggu" : ""}`;
    status.textContent = patient.status;
    item.append(time, avatar, info, status);
    appointmentList.append(item);
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimeout);
  toastTimeout = window.setTimeout(() => toast.classList.remove("show"), 2800);
}

function openDialog() {
  dialog.showModal();
  dialog.querySelector('input[name="name"]').focus();
}

document.querySelectorAll("[data-open-form]").forEach((button) => button.addEventListener("click", openDialog));
document.querySelectorAll("[data-close-form]").forEach((button) => button.addEventListener("click", () => dialog.close()));
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const name = String(formData.get("name")).trim();
  const nextPatientNumber = patients.reduce(
    (max, patient) => Math.max(max, Number(patient.id.slice(3)) || 0),
    24080,
  ) + 1;
  const newPatient = {
    id: `RS-${String(nextPatientNumber).padStart(5, "0")}`,
    name,
    birthDate: String(formData.get("birthDate")),
    gender: String(formData.get("gender")),
    phone: String(formData.get("phone")).trim(),
    visitDate: String(formData.get("visitDate")),
    doctor: String(formData.get("doctor")),
    status: String(formData.get("status")),
    complaint: String(formData.get("complaint")).trim(),
    color: ["lavender", "green", "peach", "blue"][patients.length % 4],
  };
  patients.unshift(newPatient);
  renderPatients();
  form.reset();
  dialog.close();
  showToast(`${name} berhasil ditambahkan.`);
});

searchInput.addEventListener("input", renderPatients);
statusFilter.addEventListener("change", renderPatients);
tableBody.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove-patient]");
  if (!button) return;
  const patient = patients.find((entry) => entry.id === button.dataset.removePatient);
  if (!patient) return;
  patients.splice(patients.indexOf(patient), 1);
  renderPatients();
  showToast(`Data ${patient.name} dihapus dari tampilan demo.`);
});

const menuToggle = document.querySelector("#menu-toggle");
const sidebar = document.querySelector("#sidebar");
const sidebarBackdrop = document.querySelector("#sidebar-backdrop");
function closeSidebar() {
  sidebar.classList.remove("open");
  sidebarBackdrop.classList.remove("visible");
  menuToggle.setAttribute("aria-expanded", "false");
}
menuToggle.addEventListener("click", () => {
  const isOpen = sidebar.classList.toggle("open");
  sidebarBackdrop.classList.toggle("visible", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});
sidebarBackdrop.addEventListener("click", closeSidebar);
sidebar.querySelectorAll(".nav-link").forEach((link) => link.addEventListener("click", closeSidebar));

document.querySelector("#today-label").textContent = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
}).format(today);
document.querySelector("#year").textContent = today.getFullYear();
renderPatients();

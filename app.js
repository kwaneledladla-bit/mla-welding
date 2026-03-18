// ============================================================
//  M.L.A Welding (Pty) Ltd — Job Card System
//  Firebase Realtime Database Edition
//  Replace the firebaseConfig below with YOUR project config
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getDatabase, ref, onValue, push, set, remove, get
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// ─── 🔥 PASTE YOUR FIREBASE CONFIG HERE ──────────────────
const firebaseConfig = {
  apiKey:            "PASTE_YOUR_API_KEY",
  authDomain:        "PASTE_YOUR_AUTH_DOMAIN",
  databaseURL:       "PASTE_YOUR_DATABASE_URL",
  projectId:         "PASTE_YOUR_PROJECT_ID",
  storageBucket:     "PASTE_YOUR_STORAGE_BUCKET",
  messagingSenderId: "PASTE_YOUR_SENDER_ID",
  appId:             "PASTE_YOUR_APP_ID"
};
// ─────────────────────────────────────────────────────────

const app = initializeApp(firebaseConfig);
const db  = getDatabase(app);
const jobsRef = ref(db, "jobs");

// ─── STATE ────────────────────────────────────────────────
let jobs       = {};   // { firebaseKey: jobObject }
let editingKey = null;
let viewKey    = null;
let matCount   = 0;
let currentTab = "all";

// ─── REAL-TIME LISTENER ───────────────────────────────────
onValue(jobsRef, (snapshot) => {
  jobs = snapshot.val() || {};
  renderTable();
  updateStats();
  document.getElementById("loadingState").style.display = "none";
  document.getElementById("tableWrap").style.display = "block";
}, (err) => {
  console.error("Firebase error:", err);
  document.getElementById("loadingState").innerHTML =
    `<div class="empty-icon">⚠️</div><h3>Connection Error</h3><p>Check your Firebase config in app.js</p>`;
});

// ─── STATS ────────────────────────────────────────────────
function updateStats() {
  const list = Object.values(jobs);
  document.getElementById("sTotal").textContent    = list.length;
  document.getElementById("sProgress").textContent = list.filter(j=>j.status==="progress").length;
  document.getElementById("sDone").textContent     = list.filter(j=>j.status==="done"||j.status==="invoiced").length;
  const rev = list.filter(j=>j.status==="done"||j.status==="invoiced").reduce((s,j)=>s+(j.total||0),0);
  document.getElementById("sRevenue").textContent  = "R" + Math.round(rev).toLocaleString("en-ZA");
}

// ─── TABS ─────────────────────────────────────────────────
window.switchTab = (tab) => {
  currentTab = tab;
  document.querySelectorAll(".tab").forEach(t => t.classList.toggle("active", t.dataset.tab === tab));
  const titles = { all:"All Job Cards", pending:"Pending / On Hold", progress:"In Progress", done:"Completed / Invoiced" };
  document.getElementById("panelTitle").textContent = titles[tab];
  renderTable();
};

// ─── TABLE ────────────────────────────────────────────────
function renderTable() {
  const search = (document.getElementById("searchInput")?.value||"").toLowerCase();
  const list   = Object.entries(jobs); // [key, job]

  const filtered = list.filter(([,j]) => {
    const matchSearch = !search ||
      [j.jobId, j.custName, j.desc, j.category].some(v=>(v||"").toLowerCase().includes(search));
    const matchTab =
      currentTab === "all" ||
      (currentTab === "pending"  && (j.status==="new"||j.status==="hold")) ||
      (currentTab === "progress" && j.status==="progress") ||
      (currentTab === "done"     && (j.status==="done"||j.status==="invoiced"));
    return matchSearch && matchTab;
  });

  // Sort newest first by jobId number
  filtered.sort(([,a],[,b])=>{
    const na = parseInt((a.jobId||"").replace(/\D/g,""))||0;
    const nb = parseInt((b.jobId||"").replace(/\D/g,""))||0;
    return nb - na;
  });

  const tbody = document.getElementById("jobTableBody");
  tbody.innerHTML = "";
  document.getElementById("emptyState").style.display = filtered.length === 0 ? "block" : "none";

  const badgeClass = { new:"badge-new", progress:"badge-progress", done:"badge-done", hold:"badge-hold", invoiced:"badge-invoiced" };
  const badgeLabel = { new:"New", progress:"In Progress", done:"Completed", hold:"On Hold", invoiced:"Invoiced" };

  filtered.forEach(([key, j]) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="job-id">${j.jobId||""}</td>
      <td>${fmt(j.date)}</td>
      <td>${esc(j.custName)||"—"}</td>
      <td style="max-width:180px;overflow:hidden;text-overflow:ellipsis">${esc(j.desc)||"—"}</td>
      <td>${j.category||"—"}</td>
      <td><span class="badge ${badgeClass[j.status]||""}">${badgeLabel[j.status]||j.status}</span></td>
      <td style="font-family:'Barlow Condensed';font-weight:600">R ${(j.total||0).toLocaleString("en-ZA",{minimumFractionDigits:2,maximumFractionDigits:2})}</td>
      <td>
        <div style="display:flex;gap:0.35rem">
          <button class="btn btn-ghost btn-sm" onclick="viewJob('${key}')">👁</button>
          <button class="btn btn-ghost btn-sm" onclick="editJob('${key}')">✏️</button>
          <button class="btn btn-danger btn-sm" onclick="deleteJob('${key}','${j.jobId}')">🗑</button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });
}

window.renderTable = renderTable;

// ─── NEXT JOB ID ──────────────────────────────────────────
function nextId() {
  const nums = Object.values(jobs).map(j=>parseInt((j.jobId||"").replace(/\D/g,""))||0);
  const max  = nums.length ? Math.max(...nums) : 0;
  return "MLA-" + String(max+1).padStart(4,"0");
}

// ─── NEW JOB ──────────────────────────────────────────────
window.openNewJob = () => {
  editingKey = null;
  document.getElementById("modalTitle").textContent = "New Job Card";
  clearForm();
  document.getElementById("f_jobId").value = nextId();
  document.getElementById("f_date").value  = today();
  addMaterial();
  document.getElementById("jobModal").classList.add("open");
};

function clearForm() {
  ["f_jobId","f_date","f_due","f_custName","f_custPhone","f_custEmail",
   "f_custAddress","f_desc","f_notes","f_tech","f_hours","f_rate"].forEach(id=>{
    const el=document.getElementById(id); if(el) el.value="";
  });
  document.getElementById("f_status").value   = "new";
  document.getElementById("f_category").value = "General Welding";
  document.getElementById("f_priority").value = "Normal";
  document.getElementById("matRows").innerHTML = "";
  matCount = 0;
  calcTotal();
}

// ─── EDIT JOB ─────────────────────────────────────────────
window.editJob = (key) => {
  const j = jobs[key]; if(!j) return;
  editingKey = key;
  document.getElementById("modalTitle").textContent = "Edit Job Card";
  document.getElementById("f_jobId").value       = j.jobId||"";
  document.getElementById("f_date").value        = j.date||"";
  document.getElementById("f_due").value         = j.due||"";
  document.getElementById("f_status").value      = j.status||"new";
  document.getElementById("f_category").value    = j.category||"General Welding";
  document.getElementById("f_priority").value    = j.priority||"Normal";
  document.getElementById("f_custName").value    = j.custName||"";
  document.getElementById("f_custPhone").value   = j.custPhone||"";
  document.getElementById("f_custEmail").value   = j.custEmail||"";
  document.getElementById("f_custAddress").value = j.custAddress||"";
  document.getElementById("f_desc").value        = j.desc||"";
  document.getElementById("f_notes").value       = j.notes||"";
  document.getElementById("f_tech").value        = j.tech||"";
  document.getElementById("f_hours").value       = j.hours||"";
  document.getElementById("f_rate").value        = j.rate||"";
  document.getElementById("matRows").innerHTML   = "";
  matCount = 0;
  (j.materials||[]).forEach(m=>addMaterial(m));
  calcTotal();
  closeModal("viewModal");
  document.getElementById("jobModal").classList.add("open");
};

window.editCurrentJob = () => { if(viewKey) editJob(viewKey); };

// ─── MATERIALS ────────────────────────────────────────────
window.addMaterial = (data) => {
  matCount++;
  const id  = matCount;
  const div = document.createElement("div");
  div.className = "mat-row";
  div.id = "mat_"+id;
  div.innerHTML = `
    <input placeholder="e.g. Welding rods 3.2mm" id="md_${id}" value="${esc(data?.desc)||""}" oninput="calcTotal()">
    <input type="number" placeholder="1" id="mq_${id}" value="${data?.qty||""}" min="0" step="0.1" oninput="calcTotal()">
    <input placeholder="kg/m/unit" id="mu_${id}" value="${esc(data?.unit)||""}">
    <input type="number" placeholder="0.00" id="mp_${id}" value="${data?.price||""}" min="0" step="0.01" oninput="calcTotal()">
    <button class="remove-mat" onclick="removeMat(${id})">×</button>
  `;
  document.getElementById("matRows").appendChild(div);
};

window.removeMat = (id) => {
  document.getElementById("mat_"+id)?.remove();
  calcTotal();
};

// ─── CALC ─────────────────────────────────────────────────
window.calcTotal = () => {
  const hours  = parseFloat(document.getElementById("f_hours").value)||0;
  const rate   = parseFloat(document.getElementById("f_rate").value)||0;
  const labour = hours * rate;
  let matTotal = 0;
  document.querySelectorAll(".mat-row").forEach(row => {
    const id = row.id.replace("mat_","");
    const q  = parseFloat(document.getElementById("mq_"+id)?.value)||0;
    const p  = parseFloat(document.getElementById("mp_"+id)?.value)||0;
    matTotal += q * p;
  });
  const sub   = labour + matTotal;
  const vat   = sub * 0.15;
  const total = sub + vat;
  document.getElementById("t_labour").textContent    = "R " + labour.toFixed(2);
  document.getElementById("t_materials").textContent = "R " + matTotal.toFixed(2);
  document.getElementById("t_sub").textContent       = "R " + sub.toFixed(2);
  document.getElementById("t_vat").textContent       = "R " + vat.toFixed(2);
  document.getElementById("t_total").textContent     = "R " + total.toFixed(2);
};

// ─── SAVE ─────────────────────────────────────────────────
window.saveJob = async () => {
  const custName = document.getElementById("f_custName").value.trim();
  if (!custName) { alert("Please enter a customer name."); return; }

  const hours  = parseFloat(document.getElementById("f_hours").value)||0;
  const rate   = parseFloat(document.getElementById("f_rate").value)||0;
  const labour = hours * rate;
  const mats   = [];
  let matTotal = 0;

  document.querySelectorAll(".mat-row").forEach(row => {
    const id    = row.id.replace("mat_","");
    const desc  = document.getElementById("md_"+id)?.value||"";
    const qty   = parseFloat(document.getElementById("mq_"+id)?.value)||0;
    const unit  = document.getElementById("mu_"+id)?.value||"";
    const price = parseFloat(document.getElementById("mp_"+id)?.value)||0;
    if (desc) { mats.push({desc,qty,unit,price}); matTotal += qty*price; }
  });

  const sub   = labour + matTotal;
  const vat   = sub * 0.15;
  const total = sub + vat;

  const job = {
    jobId:       document.getElementById("f_jobId").value,
    date:        document.getElementById("f_date").value,
    due:         document.getElementById("f_due").value,
    status:      document.getElementById("f_status").value,
    category:    document.getElementById("f_category").value,
    priority:    document.getElementById("f_priority").value,
    custName,
    custPhone:   document.getElementById("f_custPhone").value,
    custEmail:   document.getElementById("f_custEmail").value,
    custAddress: document.getElementById("f_custAddress").value,
    desc:        document.getElementById("f_desc").value,
    notes:       document.getElementById("f_notes").value,
    tech:        document.getElementById("f_tech").value,
    hours, rate, labour, materials: mats, matTotal, sub, vat, total,
    updatedAt:   new Date().toISOString()
  };

  try {
    if (editingKey) {
      await set(ref(db, "jobs/"+editingKey), job);
      showToast("✓ Job updated — synced to all devices");
    } else {
      await push(jobsRef, job);
      showToast("✓ Job saved — synced to all devices");
    }
    closeModal("jobModal");
    editingKey = null;
  } catch(e) {
    alert("Save failed: " + e.message);
  }
};

// ─── DELETE ───────────────────────────────────────────────
window.deleteJob = async (key, jobId) => {
  if (!confirm("Delete job card "+jobId+"? This cannot be undone.")) return;
  await remove(ref(db, "jobs/"+key));
  closeModal("viewModal");
  showToast("🗑 Job card deleted");
};

// ─── VIEW ─────────────────────────────────────────────────
window.viewJob = (key) => {
  const j = jobs[key]; if(!j) return;
  viewKey = key;

  const badgeClass = { new:"badge-new", progress:"badge-progress", done:"badge-done", hold:"badge-hold", invoiced:"badge-invoiced" };
  const badgeLabel = { new:"New", progress:"In Progress", done:"Completed", hold:"On Hold", invoiced:"Invoiced" };

  const matRows = (j.materials||[]).filter(m=>m.desc).map(m=>`
    <tr>
      <td>${esc(m.desc)}</td><td>${m.qty}</td><td>${m.unit||"—"}</td>
      <td>R ${(m.price||0).toFixed(2)}</td>
      <td>R ${((m.qty||0)*(m.price||0)).toFixed(2)}</td>
    </tr>
  `).join("") || `<tr><td colspan="5" style="text-align:center;color:var(--smoke);padding:1rem">No materials listed</td></tr>`;

  document.getElementById("viewContent").innerHTML = `
    <div style="padding:1.5rem 1.5rem 0.5rem;display:flex;justify-content:space-between;align-items:center">
      <div style="font-family:'Bebas Neue',sans-serif;font-size:1.8rem;color:var(--arc);letter-spacing:3px">${j.jobId}</div>
      <span class="badge ${badgeClass[j.status]||""}">${badgeLabel[j.status]||j.status}</span>
    </div>
    <div class="view-grid">
      ${vf("Customer",j.custName)} ${vf("Phone",j.custPhone)} ${vf("Email",j.custEmail)}
      ${vf("Date Received",fmt(j.date))} ${vf("Due Date",fmt(j.due))} ${vf("Category",j.category)}
      ${vf("Priority",j.priority)} ${vf("Technician",j.tech)} ${vf("Address",j.custAddress)}
    </div>
    <div style="padding:0 1.5rem 1rem">
      <label style="font-family:'Barlow Condensed';font-size:.62rem;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--smoke);display:block;margin-bottom:5px">Work Description</label>
      <div style="background:var(--steel);border-radius:6px;padding:.85rem;font-size:.9rem;line-height:1.6">${esc(j.desc)||"—"}</div>
    </div>
    ${j.notes?`<div style="padding:0 1.5rem 1rem">
      <label style="font-family:'Barlow Condensed';font-size:.62rem;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:var(--smoke);display:block;margin-bottom:5px">Notes</label>
      <div style="background:var(--steel);border-radius:6px;padding:.85rem;font-size:.85rem;color:var(--smoke)">${esc(j.notes)}</div>
    </div>`:""}
    <div style="padding:0 1.5rem 0.5rem">
      <table style="width:100%;border-collapse:collapse;font-size:.85rem">
        <thead><tr style="background:rgba(255,107,0,0.08)">
          ${["Description","Qty","Unit","Unit Price","Line Total"].map(h=>`<th style="padding:.5rem .75rem;text-align:left;font-family:'Barlow Condensed';font-size:.62rem;letter-spacing:2px;text-transform:uppercase;color:var(--smoke)">${h}</th>`).join("")}
        </tr></thead>
        <tbody>${matRows}</tbody>
      </table>
    </div>
    <div style="margin:0.5rem 1.5rem 1.5rem;background:var(--steel);border-radius:6px;padding:1rem 1.25rem">
      ${[["Labour","labour"],["Materials","matTotal"],["Subtotal","sub"],["VAT (15%)","vat"]].map(([l,k])=>`
        <div style="display:flex;justify-content:space-between;font-size:.88rem;color:var(--smoke);padding:.28rem 0;border-bottom:1px solid rgba(255,255,255,.04)">
          <span>${l}</span><span>R ${(j[k]||0).toFixed(2)}</span>
        </div>`).join("")}
      <div style="display:flex;justify-content:space-between;font-size:1.05rem;font-weight:700;color:var(--white);padding-top:.55rem">
        <span>TOTAL</span><span style="color:var(--arc)">R ${(j.total||0).toFixed(2)}</span>
      </div>
    </div>
  `;
  document.getElementById("viewModal").classList.add("open");
};

// ─── PRINT ────────────────────────────────────────────────
window.printCurrentJob = () => {
  const j = jobs[viewKey]; if(!j) return;
  const statusColors = { new:"#ff6b00", progress:"#ffbe00", done:"#00d97e", hold:"#8a9ab5", invoiced:"#6478ff" };
  const statusLabels = { new:"New", progress:"In Progress", done:"Completed", hold:"On Hold", invoiced:"Invoiced" };

  const matRows = (j.materials||[]).filter(m=>m.desc).map((m,i)=>`
    <tr style="${i%2===1?'background:#f9f9f9':''}">
      <td>${esc(m.desc)}</td><td>${m.qty}</td><td>${m.unit||""}</td>
      <td>R ${(m.price||0).toFixed(2)}</td>
      <td>R ${((m.qty||0)*(m.price||0)).toFixed(2)}</td>
    </tr>
  `).join("") || `<tr><td colspan="5" style="text-align:center;color:#999;padding:.75rem">No materials listed</td></tr>`;

  document.getElementById("printContent").innerHTML = `
    <div id="printArea" style="background:white;color:#111;padding:2rem;border-radius:8px;font-family:'Barlow',sans-serif">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #ff6b00;padding-bottom:1rem;margin-bottom:1.5rem">
        <div>
          <div style="font-family:'Bebas Neue',sans-serif;font-size:2rem;letter-spacing:4px;color:#1a1e2e">M.L.A WELDING</div>
          <div style="font-size:.75rem;color:#666">(Pty) Ltd · Welding & Fabrication</div>
        </div>
        <div style="text-align:right">
          <div style="font-family:'Bebas Neue',sans-serif;font-size:1.6rem;color:#ff6b00">${j.jobId}</div>
          <div style="font-size:.78rem;color:#666">Date: ${fmt(j.date)}</div>
          <div style="font-size:.78rem;color:#666">Due: ${fmt(j.due)||"TBD"}</div>
          <div style="margin-top:6px;display:inline-block;background:${statusColors[j.status]};color:white;padding:2px 10px;border-radius:3px;font-size:.7rem;font-weight:700;letter-spacing:1px;text-transform:uppercase">${statusLabels[j.status]||j.status}</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1.5rem;margin-bottom:1.5rem">
        <div>
          <div style="font-size:.65rem;letter-spacing:2px;text-transform:uppercase;color:#999;margin-bottom:4px">Customer</div>
          <div style="font-weight:600">${esc(j.custName)||"—"}</div>
          ${j.custPhone?`<div style="font-size:.85rem;color:#555">${j.custPhone}</div>`:""}
          ${j.custEmail?`<div style="font-size:.85rem;color:#555">${j.custEmail}</div>`:""}
          ${j.custAddress?`<div style="font-size:.85rem;color:#555">${j.custAddress}</div>`:""}
        </div>
        <div>
          <div style="font-size:.65rem;letter-spacing:2px;text-transform:uppercase;color:#999;margin-bottom:4px">Job Info</div>
          <div style="font-size:.85rem"><b>Category:</b> ${j.category}</div>
          <div style="font-size:.85rem"><b>Priority:</b> ${j.priority}</div>
          <div style="font-size:.85rem"><b>Technician:</b> ${j.tech||"—"}</div>
        </div>
      </div>
      <div style="margin-bottom:1.5rem">
        <div style="font-size:.65rem;letter-spacing:2px;text-transform:uppercase;color:#999;margin-bottom:6px">Work Description</div>
        <div style="border:1px solid #eee;padding:.75rem;border-radius:4px;font-size:.9rem;line-height:1.6">${esc(j.desc)||"—"}</div>
      </div>
      ${j.notes?`<div style="margin-bottom:1.5rem">
        <div style="font-size:.65rem;letter-spacing:2px;text-transform:uppercase;color:#999;margin-bottom:6px">Notes</div>
        <div style="font-size:.85rem;color:#555">${esc(j.notes)}</div>
      </div>`:""}
      <table style="width:100%;border-collapse:collapse;margin-bottom:1.5rem;font-size:.85rem">
        <thead><tr>
          ${["Material Description","Qty","Unit","Unit Price","Line Total"].map(h=>`<th style="background:#1a1e2e;color:white;padding:6px 10px;text-align:left;font-size:.68rem;letter-spacing:1px;text-transform:uppercase">${h}</th>`).join("")}
        </tr></thead>
        <tbody>${matRows}</tbody>
      </table>
      <div style="border-top:2px solid #1a1e2e;padding-top:.5rem">
        ${[["Labour ("+j.hours+"hrs @ R"+j.rate+"/hr)",j.labour],["Materials",j.matTotal],["Subtotal",j.sub],["VAT (15%)",j.vat]].map(([l,v])=>`
          <div style="display:flex;justify-content:space-between;font-size:.85rem;padding:3px 0"><span>${l}</span><span>R ${(v||0).toFixed(2)}</span></div>`).join("")}
        <div style="display:flex;justify-content:space-between;font-weight:700;font-size:1rem;border-top:1px solid #ccc;margin-top:.5rem;padding-top:.5rem">
          <span>TOTAL DUE</span><span>R ${(j.total||0).toFixed(2)}</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:3rem;margin-top:2.5rem">
        <div style="border-top:1px solid #ccc;padding-top:6px;font-size:.7rem;color:#999;text-align:center">Customer Signature & Date</div>
        <div style="border-top:1px solid #ccc;padding-top:6px;font-size:.7rem;color:#999;text-align:center">Authorised Signatory & Date</div>
      </div>
    </div>
  `;
  closeModal("viewModal");
  document.getElementById("printModal").classList.add("open");
};

window.doPrint = () => {
  const content = document.getElementById("printArea").innerHTML;
  const w = window.open("","_blank");
  w.document.write(`<html><head><title>Job Card — M.L.A Welding</title>
    <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Barlow:wght@400;600;700&display=swap" rel="stylesheet">
    <style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:'Barlow',sans-serif;padding:2rem;background:white;color:#111}</style>
    </head><body>${content}</body></html>`);
  w.document.close();
  setTimeout(()=>w.print(),600);
};

// ─── EXPORT CSV ───────────────────────────────────────────
window.exportCSV = () => {
  const h = ["Job#","Date","Due","Customer","Phone","Category","Status","Priority","Technician","Description","Labour(R)","Materials(R)","Subtotal(R)","VAT(R)","Total(R)"];
  const rows = Object.values(jobs).map(j=>[
    j.jobId,j.date,j.due,j.custName,j.custPhone,j.category,j.status,j.priority,j.tech,
    '"'+(j.desc||"").replace(/"/g,'""')+'"',
    (j.labour||0).toFixed(2),(j.matTotal||0).toFixed(2),(j.sub||0).toFixed(2),(j.vat||0).toFixed(2),(j.total||0).toFixed(2)
  ]);
  const csv = [h,...rows].map(r=>r.join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  a.download = "MLA_Welding_Jobs.csv";
  a.click();
  showToast("⬇ CSV exported successfully");
};

// ─── HELPERS ──────────────────────────────────────────────
window.closeModal = (id) => document.getElementById(id).classList.remove("open");

function fmt(d) { if(!d) return "—"; const [y,m,day]=d.split("-"); return `${day}/${m}/${y}`; }
function today(){ return new Date().toISOString().split("T")[0]; }
function esc(s) { return (s||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function vf(label,val){ return `<div class="view-field"><label>${label}</label><p>${val||"—"}</p></div>`; }

function showToast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.style.display = "block";
  setTimeout(()=>t.style.display="none", 3500);
}

// Close on overlay click
document.querySelectorAll(".modal-overlay").forEach(o=>{
  o.addEventListener("click", e=>{ if(e.target===o) o.classList.remove("open"); });
});

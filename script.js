// 🔧 Firebase konfiqurasiya
const firebaseConfig = {
  apiKey: "AIzaSyAEfVsHRBoB0uWQhcTsSpVdr7mPEJ8WF90",
  authDomain: "ex-studio-12.firebaseapp.com",
  projectId: "ex-studio-12",
  appId: "1:62093082805:web:a52b1b3fa4793f08df3efc",
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

// 🔄 Zonaları göstər/gizlət
function showZone(id) {
  document.querySelectorAll(".zone").forEach(zone => zone.style.display = "none");
  document.getElementById(id).style.display = "block";
}

// 🔘 Profil menyusunu aç/qapat
function toggleProfileMenu() {
  document.getElementById("profileMenu").classList.toggle("hidden");
}

// 🔓 Çıxış
function logout() {
  auth.signOut().then(() => {
    alert("Logged out.");
    document.getElementById("profileAvatar").src = "default.png";
    showZone("loginZone");
  });
}

// 🔐 Google ilə giriş
function googleLogin() {
  const provider = new firebase.auth.GoogleAuthProvider();
  auth.signInWithPopup(provider)
    .then(result => {
      const user = result.user;
      document.getElementById("profileName").textContent = user.displayName;
      document.getElementById("profileAvatar").src = user.photoURL;

      const canvas = document.getElementById("avatarCanvas");
      const ctx = canvas.getContext("2d");
      const img = new Image();
      img.src = user.photoURL;
      img.onload = () => {
        canvas.width = 120;
        canvas.height = 120;
        ctx.drawImage(img, 0, 0, 120, 120);
      };

      loadUserGallery(user.uid);
      showZone("profileZone");
    })
    .catch(error => {
      alert("Google login failed: " + error.message);
    });
}

// *** YENİ FUNKSİYA: Şəkli .ex formatında endirmək üçün ***
async function downloadAsEx(url) {
  try {
    // Şəkli fetch ilə serverdən çəkirik
    const response = await fetch(url);
    // Cavabı blob (binary large object) formatına çeviririk
    const blob = await response.blob();
    
    // Blob üçün müvəqqəti lokal URL yaradırıq
    const objectUrl = URL.createObjectURL(blob);
    
    // Görünməz bir <a> elementi yaradırıq
    const link = document.createElement('a');
    link.href = objectUrl;
    // Endiriləcək faylın adını və .ex uzantısını təyin edirik
    link.download = `ex_image_${Date.now()}.ex`;
    
    // Elementi səhifəyə əlavə edib avtomatik klikləyirik
    document.body.appendChild(link);
    link.click();
    
    // İş bitdikdən sonra elementi silirik və yaddaşı boşaldırıq
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);

  } catch (error) {
    console.error("Download failed:", error);
    alert("Şəkli endirmək mümkün olmadı.");
  }
}

// *** YENİ FUNKSİYA: Şəkli qalereyadan və yaddaşdan silmək üçün ***
function deleteImage(url, itemElement) {
  // İstifadəçidən təsdiq alırıq
  if (!confirm("Bu şəkli silmək istədiyinizə əminsiniz?")) {
    return; // Təsdiqləməsə, funksiyanı dayandır
  }

  const user = firebase.auth().currentUser;
  if (!user) {
    alert("Silmək üçün giriş etməlisiniz.");
    return;
  }

  try {
    // 1. localStorage-dan silmək
    const key = `exgallery_${user.uid}`;
    let gallery = JSON.parse(localStorage.getItem(key)) || [];
    
    // URL-i array-dən filterləyərək çıxarırıq
    gallery = gallery.filter(imageUrl => imageUrl !== url);
    
    // Yenilənmiş array-i localStorage-a geri yazırıq
    localStorage.setItem(key, JSON.stringify(gallery));

    // 2. DOM-dan (görünüşdən) silmək
    itemElement.remove();

  } catch (error) {
    console.error("Silmə zamanı xəta:", error);
    alert("Şəkli silmək mümkün olmadı.");
  }
}

// Function to create gallery item with icons
function createGalleryItem(url) {
    const item = document.createElement("div");
    item.className = "gallery-item";
    item.style.backgroundImage = `url(${url})`;

    const overlay = document.createElement("div");
    overlay.className = "gallery-item-overlay";
    
    // View icon
    const viewIcon = document.createElement("span");
    viewIcon.innerHTML = "👁️‍🗨️"; // An eye icon
    viewIcon.title = "View";
    viewIcon.onclick = () => openModal(url);

    // Download icon
    const downloadIcon = document.createElement("span"); 
    downloadIcon.innerHTML = "📥"; // A download icon
    downloadIcon.title = "Download as .ex";
    downloadIcon.style.cursor = "pointer"; 
    downloadIcon.onclick = () => downloadAsEx(url); 

    // Delete icon
    const deleteIcon = document.createElement("span");
    deleteIcon.innerHTML = "🗑️"; // A trash can icon
    deleteIcon.title = "Delete";
    deleteIcon.style.cursor = "pointer";
    deleteIcon.onclick = () => deleteImage(url, item); // Yeni silmə funksiyasını çağırır

    overlay.appendChild(viewIcon);
    overlay.appendChild(downloadIcon);
    overlay.appendChild(deleteIcon); // Silmə ikonunu overlay-ə əlavə edir
    item.appendChild(overlay);

    return item;
}

// 📸 Cloudinary ilə EX Gallery yükləmə və localStorage yaddaşı
function uploadGallery() {
  const user = firebase.auth().currentUser;
  if (!user) return alert("Login required");

  const files = document.getElementById("galleryUpload").files;
  const preview = document.getElementById("galleryPreview");

  Array.from(files).forEach(file => {
    const reader = new FileReader();
    reader.onload = function(e) {
      const img = new Image();
      img.src = e.target.result;

      img.onload = function() {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] < 50) data[i + 3] = 0;
        }
        ctx.putImageData(imageData, 0, 0);

        canvas.toBlob(blob => {
          const formData = new FormData();
          formData.append("file", blob);
          formData.append("upload_preset", "exstudio");
          formData.append("folder", `exstudio/${user.uid}`);
          formData.append("public_id", `ex_${Date.now()}`);

          fetch("https://api.cloudinary.com/v1_1/dtimuphza/image/upload", {
            method: "POST",
            body: formData
          })
          .then(res => res.json())
          .then(data => {
            const url = data.secure_url;
            const key = `exgallery_${user.uid}`;
            let gallery = JSON.parse(localStorage.getItem(key)) || [];
            
            // *** QALEREYA ÜMUMİ HƏCM LİMİTİ ***
            // localStorage'a yazmağı try-catch bloku ilə yoxlayaraq brauzerin 
            // 5-10 MB-lıq mətn yaddaşı limitini keçməyə mane olur.
            try {
              gallery.push(url);
              localStorage.setItem(key, JSON.stringify(gallery));
              
              const item = createGalleryItem(url);
              preview.appendChild(item);
              
            } catch (e) {
              if (e.name === 'QuotaExceededError') {
                alert("Gallery storage is full (about 5-10 MB). Please delete old photos.");
              } else {
                console.error("Error adding to gallery:", e);
                alert("The image was uploaded but not added to the gallery.");
              }
            }
            // **********************************
          });
        }, "image/webp", 0.8);
      };
    };
    reader.readAsDataURL(file);
  });
}

// ☁️ Girişdən sonra localStorage-dan istifadəçinin EX şəkillərini yüklə
function loadUserGallery(uid) {
  const preview = document.getElementById("galleryPreview");
  preview.innerHTML = "";

  const key = `exgallery_${uid}`;
  const gallery = JSON.parse(localStorage.getItem(key)) || [];

  gallery.forEach(url => {
    const item = createGalleryItem(url);
    preview.appendChild(item);
  });
}

// *** NEW MODAL FUNCTIONS ***
const modal = document.getElementById('imageModal');

function openModal(imageUrl) {
    const modalImage = document.getElementById('modalImageSrc');
    modalImage.src = imageUrl;
    modal.classList.remove('hidden');
}

function closeModal() {
    modal.classList.add('hidden');
}

// Close modal when clicking outside the image
modal.addEventListener('click', (e) => {
    if (e.target.id === 'imageModal') {
        closeModal();
    }
});


// 🛠️ PNG/JPG → EX çevirmə və yükləmə
function convertToEX() {
  const file = document.getElementById("pngInput").files[0];
  if (!file) return alert("No file selected.");

  const reader = new FileReader();
  reader.onload = function(e) {
    const img = new Image();
    img.src = e.target.result;
    img.onload = function() {
      const canvas = document.getElementById("hiddenCanvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);

      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 50) data[i + 3] = 0;
      }
      ctx.putImageData(imageData, 0, 0);

      canvas.toBlob(blob => {
        const exName = file.name.replace(/\.(jpg|jpeg|png)$/i, '.ex');
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = exName;
        link.click();
      }, "image/webp", 0.8);
    };
  };
  reader.readAsDataURL(file);
}

// 🖼️ EX Viewer
function viewEX() {
  const file = document.getElementById("exInput").files[0];
  if (!file) return alert("No EX file selected.");

  const reader = new FileReader();
  reader.onload = function(e) {
    const blob = new Blob([e.target.result], { type: "image/webp" });
    const img = new Image();

    img.onload = function() {
      const canvas = document.getElementById("previewCanvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0);
    };

    img.onerror = function() {
      alert("Failed to load image. Check EX file format.");
    };

    img.src = URL.createObjectURL(blob);
  };

  reader.readAsArrayBuffer(file);
}
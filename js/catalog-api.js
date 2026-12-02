"use strict";

const DATA_URL = "data/products.json";

const catalogStatus = document.querySelector("#catalog-status");
const produkGrid = document.querySelector("#produk-dinamis");
const produkRingkasan = document.querySelector("#produk-ringkasan");
const produkUnggulan = document.querySelector("#produk-unggulan");
const ringkasanKategori = document.querySelector("#ringkasan-kategori");
const tombolFilter = document.querySelectorAll("[data-filter]");
const tombolFilterStok = document.querySelectorAll("[data-stock-filter]");
const tombolReset = document.querySelector("#reset-filter");

const stateFilter = {
  kategori: "Semua",
  stok: "Semua",
};

let products = [];
let katalogSiap = false;
let pesanError = "";

const formatterRupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

function formatRupiah(nilai) {
  return formatterRupiah.format(Number(nilai) || 0);
}

function setStatus(state, message) {
  if (!catalogStatus) return;

  catalogStatus.classList.remove("loading", "success", "empty", "error");
  catalogStatus.classList.add("catalog-status");

  if (state) {
    catalogStatus.classList.add(state);
    catalogStatus.dataset.state = state;
  }

  catalogStatus.textContent = message;
}

function statusStok(stok) {
  const jumlah = Number(stok) || 0;

  if (jumlah <= 0) {
    return { label: "Habis", className: "empty" };
  }

  if (jumlah <= 5) {
    return { label: "Stok terbatas", className: "warning" };
  }

  return { label: "Tersedia", className: "" };
}

function perbaruiProdukUnggulan() {
  if (!produkUnggulan) return;

  if (pesanError) {
    produkUnggulan.textContent =
      "Produk unggulan belum tersedia karena data gagal dimuat.";
    return;
  }

  const unggulan = products.filter((produk) => produk.featured === true);

  if (products.length === 0) {
    produkUnggulan.textContent = "Belum ada produk unggulan.";
    return;
  }

  produkUnggulan.textContent = unggulan.length
    ? `Produk unggulan: ${unggulan.map((produk) => produk.name).join(", ")}`
    : "Belum ada produk unggulan.";
}

function perbaruiRingkasan(items) {
  const daftar = Array.isArray(items) ? items : [];

  if (pesanError) {
    if (produkRingkasan) {
      produkRingkasan.textContent = "Data produk gagal dimuat dari JSON.";
    }

    if (ringkasanKategori) {
      ringkasanKategori.textContent = "Ringkasan kategori tidak tersedia.";
    }

    return;
  }

  if (!katalogSiap) {
    if (produkRingkasan) {
      produkRingkasan.textContent = "Data produk sedang dimuat dari JSON...";
    }

    if (ringkasanKategori) {
      ringkasanKategori.textContent =
        "Ringkasan kategori akan dimuat dari data JSON.";
    }

    return;
  }

  const total = products.length;
  const tersedia = products.filter((produk) => Number(produk.stock) > 0).length;

  if (total === 0) {
    if (produkRingkasan) {
      produkRingkasan.textContent = "Belum ada produk pada data JSON.";
    }

    if (ringkasanKategori) {
      ringkasanKategori.textContent = "Belum ada kategori untuk diringkas.";
    }

    return;
  }

  if (produkRingkasan) {
    produkRingkasan.textContent =
      daftar.length === total
        ? `${tersedia} produk tersedia dari ${total} data JSON.`
        : `Menampilkan ${daftar.length} dari ${total} produk · ${tersedia} produk tersedia.`;
  }

  if (ringkasanKategori) {
    const hitungKategori = new Map();

    products.forEach((produk) => {
      const kategori = produk.category || "Tanpa kategori";
      hitungKategori.set(kategori, (hitungKategori.get(kategori) || 0) + 1);
    });

    ringkasanKategori.textContent = [...hitungKategori.entries()]
      .map(([kategori, jumlah]) => `${kategori}: ${jumlah} produk`)
      .join(" · ");
  }
}

function createProductCard(produk) {
  const namaProduk = produk.name || "Produk tanpa nama";
  const kategori = produk.category || "Tanpa kategori";

  const kolom = document.createElement("div");
  kolom.classList.add("col-md-6", "col-lg-4");

  const card = document.createElement("article");
  card.classList.add("card", "product-card", "js-product-card", "h-100");
  card.dataset.productId = produk.id || "";

  const body = document.createElement("div");
  body.classList.add("card-body", "d-flex", "flex-column", "gap-2");

  const top = document.createElement("div");
  top.classList.add("product-card-top");

  const badgeKategori = document.createElement("span");
  badgeKategori.classList.add("badge", "kopi-badge");
  badgeKategori.textContent = kategori;
  top.append(badgeKategori);

  if (produk.featured === true) {
    const badgeUnggulan = document.createElement("span");
    badgeUnggulan.classList.add("badge", "kopi-badge", "kopi-badge-emas");
    badgeUnggulan.textContent = "Unggulan";
    top.append(badgeUnggulan);
  }

  const stok = statusStok(produk.stock);
  const badgeStok = document.createElement("span");
  badgeStok.classList.add("badge", "stock-badge");

  if (stok.className) {
    badgeStok.classList.add(stok.className);
  }

  badgeStok.textContent = stok.label;
  top.append(badgeStok);

  const judul = document.createElement("h3");
  judul.classList.add("card-title");
  judul.textContent = namaProduk;

  const catatanKategori = document.createElement("p");
  catatanKategori.classList.add("category-note");
  catatanKategori.textContent = produk.categoryNote || kategori;

  const deskripsi = document.createElement("p");
  deskripsi.classList.add("product-description");
  deskripsi.textContent =
    produk.description || "Deskripsi produk belum tersedia.";

  const harga = document.createElement("p");
  harga.classList.add("price");

  const hargaNormal = Number(produk.price) || 0;
  const hargaPromo = Number(produk.promoPrice);
  const adaPromo =
    Number.isFinite(hargaPromo) && hargaPromo > 0 && hargaPromo < hargaNormal;

  if (adaPromo) {
    const hargaCoret = document.createElement("span");
    hargaCoret.classList.add("price-old");
    hargaCoret.textContent = formatRupiah(hargaNormal);

    const hargaDiskon = document.createElement("span");
    hargaDiskon.classList.add("price-promo");
    hargaDiskon.textContent = formatRupiah(hargaPromo);

    harga.append(hargaCoret, hargaDiskon);
  } else {
    const hargaSatuan = document.createElement("span");
    hargaSatuan.classList.add("price-promo");
    hargaSatuan.textContent = formatRupiah(hargaNormal);
    harga.append(hargaSatuan);
  }

  const actions = document.createElement("div");
  actions.classList.add("product-actions", "mt-auto");

  const tautanKontak = document.createElement("a");
  tautanKontak.classList.add("btn", "btn-kopi");
  tautanKontak.href = "kontak.html";
  tautanKontak.textContent = "Tanya produk";
  tautanKontak.setAttribute("aria-label", `Tanya produk ${namaProduk}`);

  const ikon = document.createElement("i");
  ikon.classList.add("bi", "bi-arrow-up-right");
  ikon.setAttribute("aria-hidden", "true");
  tautanKontak.append(ikon);

  const tautanHarga = document.createElement("a");
  tautanHarga.classList.add("product-link");
  tautanHarga.href = "#harga-title";
  tautanHarga.textContent = "Lihat daftar harga";

  actions.append(tautanKontak, tautanHarga);
  body.append(top, judul, catatanKategori, deskripsi, harga, actions);
  card.append(body);
  kolom.append(card);

  return kolom;
}

function renderProducts(items) {
  if (!produkGrid) return;

  const daftar = Array.isArray(items) ? items : [];
  produkGrid.replaceChildren();

  if (daftar.length === 0) {
    const emptyState = document.createElement("p");
    emptyState.classList.add("empty-state", "col-12");

    if (pesanError) {
      emptyState.textContent = pesanError;
    } else if (!katalogSiap) {
      emptyState.textContent = "Katalog produk sedang dimuat...";
    } else if (products.length === 0) {
      emptyState.textContent = "Belum ada produk pada data JSON.";
    } else {
      emptyState.textContent = `Tidak ada produk yang cocok dengan filter kategori ${stateFilter.kategori} dan status stok ${stateFilter.stok}. Silakan ubah filter.`;
    }

    produkGrid.append(emptyState);
  } else {
    const fragment = document.createDocumentFragment();

    daftar.forEach((produk) => {
      fragment.append(createProductCard(produk));
    });

    produkGrid.append(fragment);
  }

  perbaruiRingkasan(daftar);
}

function produkSesuaiFilter() {
  return products.filter((produk) => {
    const cocokKategori =
      stateFilter.kategori === "Semua" ||
      produk.category === stateFilter.kategori;
    const cocokStok =
      stateFilter.stok === "Semua" ||
      statusStok(produk.stock).label === stateFilter.stok;

    return cocokKategori && cocokStok;
  });
}

async function loadProducts() {
  katalogSiap = false;
  pesanError = "";
  setStatus("loading", "Memuat data produk...");
  perbaruiRingkasan([]);

  try {
    const response = await fetch(DATA_URL);

    if (!response.ok) {
      throw new Error(`HTTP status ${response.status}`);
    }

    const data = await response.json();

    if (!Array.isArray(data)) {
      throw new Error("Format data JSON tidak valid.");
    }

    products = data;
    katalogSiap = true;
    perbaruiProdukUnggulan();
    renderProducts(products);

    if (products.length === 0) {
      setStatus("empty", "Belum ada produk pada data JSON.");
    } else {
      setStatus(
        "success",
        `${products.length} produk berhasil dimuat dari JSON.`
      );
    }
  } catch (error) {
    products = [];
    katalogSiap = true;
    pesanError =
      "Katalog produk belum dapat ditampilkan. Pastikan file data/products.json tersedia dan halaman dijalankan melalui server lokal.";

    setStatus("error", `Gagal memuat produk: ${error.message}`);
    renderProducts([]);
    perbaruiProdukUnggulan();
  }
}

function aktifkanFilter(daftarTombol, tombolAktif) {
  daftarTombol.forEach((item) => {
    const aktif = item === tombolAktif;
    item.classList.toggle("is-active", aktif);
    item.setAttribute("aria-pressed", String(aktif));
  });
}

tombolFilter.forEach((tombol) => {
  tombol.addEventListener("click", () => {
    aktifkanFilter(tombolFilter, tombol);
    stateFilter.kategori = tombol.dataset.filter || "Semua";
    renderProducts(produkSesuaiFilter());
  });
});

tombolFilterStok.forEach((tombol) => {
  tombol.addEventListener("click", () => {
    aktifkanFilter(tombolFilterStok, tombol);
    stateFilter.stok = tombol.dataset.stockFilter || "Semua";
    renderProducts(produkSesuaiFilter());
  });
});

if (tombolReset) {
  tombolReset.addEventListener("click", () => {
    stateFilter.kategori = "Semua";
    stateFilter.stok = "Semua";

    tombolFilter.forEach((item) => {
      const aktif = item.dataset.filter === "Semua";
      item.classList.toggle("is-active", aktif);
      item.setAttribute("aria-pressed", String(aktif));
    });

    tombolFilterStok.forEach((item) => {
      const aktif = item.dataset.stockFilter === "Semua";
      item.classList.toggle("is-active", aktif);
      item.setAttribute("aria-pressed", String(aktif));
    });

    renderProducts(produkSesuaiFilter());
  });
}

loadProducts();

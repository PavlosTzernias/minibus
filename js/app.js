/**
 * ============================================================================
 * VIP MINI BUS TRANSFERS & TOURS - MAIN APPLICATION CONTROLLER (app.js)
 * ============================================================================
 * ΒΑΣΙΚΗ ΛΟΓΙΚΗ ΕΦΑΡΜΟΓΗΣ - ΚΡΗΤΗ (ΣΤΑΘΕΡΟ, ΧΩΡΙΣ ΤΡΕΜΟΠΑΙΓΜΑ)
 */

(function () {
  "use strict";

  // 1. Ρύθμιση Γλώσσας (Default: 'el')
  const savedLang = localStorage.getItem("vip_minibus_lang");
  window.currentLang = savedLang === "en" ? "en" : "el";

  function setLanguage(lang, isInitial = false) {
    window.currentLang = lang;
    try {
      localStorage.setItem("vip_minibus_lang", lang);
    } catch (e) {
      console.warn("localStorage not accessible", e);
    }

    // Update active state in switcher buttons
    document.querySelectorAll(".lang-btn").forEach(btn => {
      if (btn.dataset.lang === lang) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });

    document.documentElement.lang = lang;

    // Στην αρχική φόρτωση στα Ελληνικά, δεν πειράζουμε τα στατικά [data-i18n] nodes,
    // αλλά αποδίδουμε πάντα τον στόλο, τις εκδρομές και τα dropdowns από τα κεντρικά αρχεία δεδομένων (Single Source of Truth).
    if (isInitial && lang === "el") {
      if (window.SiteRenderer) {
        if (document.getElementById("fleet-preview-container")) SiteRenderer.renderFleetPreview("fleet-preview-container");
        if (document.getElementById("fleet-detail-container")) SiteRenderer.renderFleetPage("fleet-detail-container");
        if (document.getElementById("all-tours-container")) SiteRenderer.renderTours("all-tours-container");
        if (document.getElementById("home-tours-preview")) SiteRenderer.renderTours("home-tours-preview");
        SiteRenderer.injectCentralData();
      }
      updateBookingDropdownLanguage(lang);
      return;
    }

    // Update data-i18n elements
    const dictionary = window.I18N_DATA ? window.I18N_DATA[lang] : null;
    if (dictionary) {
      document.querySelectorAll("[data-i18n]").forEach(el => {
        const key = el.getAttribute("data-i18n");
        if (dictionary[key]) {
          el.textContent = dictionary[key];
        }
      });

      document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
        const key = el.getAttribute("data-i18n-placeholder");
        if (dictionary[key]) {
          el.setAttribute("placeholder", dictionary[key]);
        }
      });
    }

    // Trigger Dynamic Renders only when language changes
    if (window.SiteRenderer) {
      if (document.getElementById("fleet-preview-container")) SiteRenderer.renderFleetPreview("fleet-preview-container", true);
      if (document.getElementById("fleet-detail-container")) SiteRenderer.renderFleetPage("fleet-detail-container", true);
      if (document.getElementById("all-tours-container")) SiteRenderer.renderTours("all-tours-container", null, true);
      if (document.getElementById("home-tours-preview")) SiteRenderer.renderTours("home-tours-preview", null, true);
      SiteRenderer.injectCentralData();

      // Refresh carousel scroll bounds/arrows after dynamic content replacement
      document.querySelectorAll(".carousel-track").forEach(track => {
        track.scrollLeft = 0;
      });
      window.dispatchEvent(new Event("resize"));
    }

    updateBookingDropdownLanguage(lang);
    updateDatetimeValidationLanguage(lang);

    if (!isInitial && window.siteCalculator && typeof window.siteCalculator.refreshLanguage === "function") {
      window.siteCalculator.refreshLanguage();
    }
  }

  // Helper για ανανέωση των dropdowns στην Κράτηση (Single Source of Truth από routes.js)
  function updateBookingDropdownLanguage(lang) {
    const locations = window.CRETE_LOCATIONS || [];
    if (!locations.length) return;

    const defaults = {
      "field-pickup": "airport-her",
      "field-dropoff": "elounda"
    };

    ["field-pickup", "field-dropoff"].forEach(id => {
      const select = document.getElementById(id);
      if (!select) return;
      const currentVal = select.value || defaults[id];
      select.innerHTML = "";
      locations.forEach(loc => {
        const option = document.createElement("option");
        option.value = loc.id;
        option.textContent = lang === "el" ? loc.nameEl : loc.nameEn;
        if (loc.id === currentVal) option.selected = true;
        select.appendChild(option);
      });
    });
  }

  // 2. Mobile Menu & Navigation Drawer
  function initMobileMenu() {
    const toggle = document.querySelector(".mobile-toggle");
    const navMenu = document.querySelector(".nav-menu");
    const header = document.querySelector(".site-header");
    if (!toggle || !navMenu) return;

    // Overlay backdrop
    let overlay = document.querySelector(".nav-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "nav-overlay";
      document.body.appendChild(overlay);
    }

    const openMenu = () => {
      toggle.classList.add("active");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", window.currentLang === "el" ? "Κλείσιμο μενού" : "Close menu");
      toggle.setAttribute("title", window.currentLang === "el" ? "Κλείσιμο μενού" : "Close menu");
      navMenu.classList.add("open");
      overlay.classList.add("active");
      if (header) header.classList.add("menu-open");
      document.body.style.overflow = "hidden";
    };

    const closeMenu = () => {
      toggle.classList.remove("active");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", window.currentLang === "el" ? "Μενού" : "Menu");
      toggle.setAttribute("title", window.currentLang === "el" ? "Μενού" : "Menu");
      navMenu.classList.remove("open");
      overlay.classList.remove("active");
      if (header) header.classList.remove("menu-open");
      document.body.style.overflow = "";
    };

    toggle.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (navMenu.classList.contains("open")) {
        closeMenu();
      } else {
        openMenu();
      }
    });

    overlay.addEventListener("click", (e) => {
      e.stopPropagation();
      closeMenu();
    });

    // Close when clicking nav links & prevent jitter/reload on current page link
    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    navMenu.querySelectorAll(".nav-link, .btn-quote-mobile").forEach(link => {
      link.addEventListener("click", (e) => {
        const linkHref = link.getAttribute("href");
        if (!linkHref || linkHref.startsWith("#")) return;
        
        const isCurrent = linkHref === currentPath || 
          ((currentPath === "index.html" || currentPath === "" || currentPath === "/") && 
           (linkHref === "index.html" || linkHref === "./" || linkHref === "/"));

        if (isCurrent) {
          e.preventDefault();
          if (window.scrollY > 0) {
            window.scrollTo({ top: 0, behavior: "smooth" });
          }
        }
        closeMenu();
      });
    });

    // Close if clicking outside
    document.addEventListener("click", (e) => {
      if (navMenu.classList.contains("open") && !navMenu.contains(e.target) && !toggle.contains(e.target)) {
        closeMenu();
      }
    });

    // Close on Escape key
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && navMenu.classList.contains("open")) {
        closeMenu();
      }
    });

    // Unlock body scroll & close drawer if viewport resizes to desktop
    window.addEventListener("resize", () => {
      if (window.innerWidth > 992 && navMenu.classList.contains("open")) {
        closeMenu();
      }
    });
  }

  // 3. Language Switcher Buttons
  function initLangSwitchers() {
    document.querySelectorAll(".lang-btn").forEach(btn => {
      btn.addEventListener("click", (e) => {
        e.preventDefault();
        const lang = btn.dataset.lang;
        if (lang !== window.currentLang) {
          setLanguage(lang);
        }
      });
    });
  }

  // 4. FAQ Accordion Logic
  function initFaqAccordion() {
    document.querySelectorAll(".faq-item").forEach(item => {
      const question = item.querySelector(".faq-question");
      const answer = item.querySelector(".faq-answer");
      if (!question || !answer) return;

      question.addEventListener("click", () => {
        const isOpen = item.classList.contains("active");

        // Close others
        document.querySelectorAll(".faq-item").forEach(other => {
          if (other !== item) {
            other.classList.remove("active");
            const otherAns = other.querySelector(".faq-answer");
            if (otherAns) otherAns.style.maxHeight = null;
          }
        });

        // Toggle current
        if (!isOpen) {
          item.classList.add("active");
          answer.style.maxHeight = answer.scrollHeight + "px";
        } else {
          item.classList.remove("active");
          answer.style.maxHeight = null;
        }
      });
    });
  }

  // Helper για επιλογή dropdown βάσει value ή ονόματος τοποθεσίας
  function selectOptionByValueOrText(selectEl, textOrValue) {
    if (!selectEl || !textOrValue) return;
    const target = String(textOrValue).trim().toLowerCase();

    // 1. Έλεγχος βάσει value
    for (let i = 0; i < selectEl.options.length; i++) {
      if (selectEl.options[i].value.toLowerCase() === target) {
        selectEl.selectedIndex = i;
        return;
      }
    }
    // 2. Έλεγχος βάσει κειμένου option
    for (let i = 0; i < selectEl.options.length; i++) {
      if (selectEl.options[i].text.toLowerCase() === target) {
        selectEl.selectedIndex = i;
        return;
      }
    }
    // 3. Substring match
    for (let i = 0; i < selectEl.options.length; i++) {
      const optText = selectEl.options[i].text.toLowerCase().trim();
      if (optText && (optText.includes(target) || target.includes(optText))) {
        selectEl.selectedIndex = i;
        return;
      }
    }
    // 4. Default σε custom για ειδικές εκδρομές
    if (target.includes("εκδρομή") || target.includes("tour") || target.includes("άλλο") || target.includes("custom")) {
      selectEl.value = "custom";
    }
  }

  // Helpers for Booking Datetime (iOS/Android friendly default, min & clear validation)
  function formatLocalDatetimeInput(dateObj) {
    const pad = (n) => String(n).padStart(2, "0");
    const yyyy = dateObj.getFullYear();
    const mm = pad(dateObj.getMonth() + 1);
    const dd = pad(dateObj.getDate());
    const hh = pad(dateObj.getHours());
    const min = pad(dateObj.getMinutes());
    return `${yyyy}-${mm}-${dd}T${hh}:${min}`;
  }

  function formatReadableDatetime(isoLocal) {
    if (!isoLocal || !isoLocal.includes("T")) return isoLocal || "";
    const [datePart, timePart] = isoLocal.split("T");
    const [yyyy, mm, dd] = datePart.split("-");
    if (!yyyy || !mm || !dd) return isoLocal;
    return `${dd}/${mm}/${yyyy} ${timePart}`;
  }

  function getDefaultPickupDatetime() {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    d.setHours(10, 0, 0, 0);
    return formatLocalDatetimeInput(d);
  }

  function validateDatetimeField(showError = true) {
    const dtInput = document.getElementById("field-datetime");
    const errorEl = document.getElementById("datetime-error-msg");
    if (!dtInput) return true;

    const lang = window.currentLang || "el";
    let errorMsg = "";

    if (!dtInput.value) {
      errorMsg = lang === "el"
        ? "Παρακαλούμε επιλέξτε ημερομηνία και ώρα παραλαβής."
        : "Please select a pickup date and time.";
    } else {
      const selectedDate = new Date(dtInput.value);
      const minAllowed = new Date(Date.now() - 5 * 60000);
      if (Number.isNaN(selectedDate.getTime())) {
        errorMsg = lang === "el"
          ? "Παρακαλούμε εισάγετε έγκυρη ημερομηνία και ώρα."
          : "Please enter a valid pickup date and time.";
      } else if (selectedDate < minAllowed) {
        errorMsg = lang === "el"
          ? "Η ημερομηνία και ώρα παραλαβής δεν μπορεί να είναι στο παρελθόν."
          : "Pickup date and time cannot be in the past.";
      }
    }

    dtInput.setCustomValidity(errorMsg);

    if (errorEl) {
      if (errorMsg && showError) {
        errorEl.textContent = errorMsg;
        errorEl.style.display = "block";
        dtInput.classList.add("is-invalid");
      } else {
        errorEl.textContent = "";
        errorEl.style.display = "none";
        dtInput.classList.remove("is-invalid");
      }
    }

    return !errorMsg;
  }

  function updateDatetimeValidationLanguage(lang) {
    const dtInput = document.getElementById("field-datetime");
    const errorEl = document.getElementById("datetime-error-msg");
    if (!dtInput) return;
    if (errorEl && errorEl.style.display === "block") {
      validateDatetimeField(true);
    }
  }

  function initDatetimeField() {
    const dtInput = document.getElementById("field-datetime");
    if (!dtInput) return;

    const now = new Date();
    now.setSeconds(0, 0);
    dtInput.min = formatLocalDatetimeInput(now);

    if (!dtInput.value) {
      dtInput.value = getDefaultPickupDatetime();
    }

    dtInput.addEventListener("input", () => validateDatetimeField(true));
    dtInput.addEventListener("change", () => validateDatetimeField(true));
    dtInput.addEventListener("invalid", () => validateDatetimeField(true));
  }

  // 5. Booking Form Autofill & Sync
  function initBookingFormAutofill() {
    const form = document.getElementById("booking-form");
    if (!form) return;

    const urlParams = new URLSearchParams(window.location.search);
    const pickupParam = urlParams.get("pickup");
    const dropoffParam = urlParams.get("dropoff");
    const pickupTextParam = urlParams.get("pickupText");
    const dropoffTextParam = urlParams.get("dropoffText");
    const typeParam = urlParams.get("type");
    const paxParam = urlParams.get("pax");
    const tourTitleParam = urlParams.get("title");
    const tourIdParam = urlParams.get("tour");
    const vehicleIdParam = urlParams.get("vehicle");
    const lang = window.currentLang || "el";

    let payload = null;
    if (pickupParam || dropoffParam || typeParam || tourTitleParam || tourIdParam || vehicleIdParam) {
      let resolvedTourTitle = tourTitleParam || "";
      if (tourIdParam && Array.isArray(window.TOURS_DATA)) {
        const matchedTour = window.TOURS_DATA.find(t => t.id === tourIdParam);
        if (matchedTour) {
          resolvedTourTitle = lang === "el" ? matchedTour.titleEl : matchedTour.titleEn;
        }
      }

      let resolvedVehicleName = "";
      if (vehicleIdParam && Array.isArray(window.FLEET_DATA)) {
        const matchedVehicle = window.FLEET_DATA.find(v => v.id === vehicleIdParam);
        if (matchedVehicle) {
          resolvedVehicleName = `${lang === "el" ? matchedVehicle.nameEl : matchedVehicle.nameEn} (${matchedVehicle.passengers})`;
        }
      }

      const tourPrefix = lang === "el" ? "Εκδρομή:" : "Tour:";
      const tourDropoffText = resolvedTourTitle ? `${tourPrefix} ${resolvedTourTitle}` : "";

      payload = {
        pickupId: pickupParam || "",
        pickup: pickupTextParam || pickupParam || "",
        dropoffId: dropoffParam || (tourIdParam || tourTitleParam ? "custom" : ""),
        dropoff: dropoffTextParam || dropoffParam || tourDropoffText,
        tourTitle: resolvedTourTitle,
        vehicleName: resolvedVehicleName,
        tripType: typeParam === "roundtrip" ? "roundtrip" : "oneway",
        passengers: paxParam || "1"
      };
    } else {
      try {
        const stored = sessionStorage.getItem("vip_calc_payload");
        if (stored) {
          payload = JSON.parse(stored);
          sessionStorage.removeItem("vip_calc_payload");
        }
      } catch (e) {
        console.warn("Storage error", e);
      }
    }

    if (payload) {
      populateBookingForm(payload);
      if (window.siteCalculator && typeof window.siteCalculator.syncFromPayload === "function") {
        window.siteCalculator.syncFromPayload(payload);
      }
    }
  }

  function populateBookingForm(data) {
    if (!data) return;
    const pickupSelect = document.getElementById("field-pickup");
    const dropoffSelect = document.getElementById("field-dropoff");
    const tripTypeSelect = document.getElementById("field-trip-type");
    const paxInput = document.getElementById("field-passengers");
    const notesInput = document.getElementById("field-notes");

    if (pickupSelect && (data.pickupId || data.pickup)) {
      selectOptionByValueOrText(pickupSelect, data.pickupId || data.pickup);
    }
    if (dropoffSelect && (data.dropoffId || data.dropoff)) {
      selectOptionByValueOrText(dropoffSelect, data.dropoffId || data.dropoff);
    }
    if (tripTypeSelect && data.tripType) {
      tripTypeSelect.value = data.tripType === "roundtrip" ? "roundtrip" : "oneway";
    }
    if (paxInput && data.passengers) {
      paxInput.value = data.passengers;
    }

    if (notesInput) {
      const lang = window.currentLang || "el";
      const tourPrefix = lang === "el" ? "Εκδρομή:" : "Tour:";
      const vehiclePrefix = lang === "el" ? "Όχημα:" : "Vehicle:";
      const tourNote = data.tourTitle
        ? `${tourPrefix} ${data.tourTitle}`
        : (data.dropoff && (data.dropoff.startsWith("Εκδρομή:") || data.dropoff.startsWith("Tour:")) ? data.dropoff : "");
      const vehicleNote = data.vehicleName ? `${vehiclePrefix} ${data.vehicleName}` : "";

      if (tourNote || vehicleNote) {
        let lines = notesInput.value
          .split("\n")
          .map(line => line.trim())
          .filter(Boolean);

        if (tourNote) {
          lines = lines.filter(line => !line.startsWith("Εκδρομή:") && !line.startsWith("Tour:"));
          lines.unshift(tourNote);
        }
        if (vehicleNote) {
          lines = lines.filter(line => !line.startsWith("Όχημα:") && !line.startsWith("Vehicle:"));
          lines.unshift(vehicleNote);
        }
        notesInput.value = lines.join("\n");
      }
    }
  }

  window.populateBookingFormFromStorage = populateBookingForm;

  // 6. WhatsApp Pre-filled Direct Button
  function initWhatsAppTrigger() {
    const btn = document.getElementById("btn-form-whatsapp");
    if (!btn || !window.SITE_CONFIG) return;

    btn.addEventListener("click", (e) => {
      e.preventDefault();
      const rawPhone = window.SITE_CONFIG.contact.phoneRaw;
      const lang = window.currentLang || "el";

      const name = document.getElementById("field-name")?.value.trim() || "";
      const pickupEl = document.getElementById("field-pickup");
      const dropoffEl = document.getElementById("field-dropoff");
      const tripTypeEl = document.getElementById("field-trip-type");
      const pickup = (pickupEl && pickupEl.options && pickupEl.options[pickupEl.selectedIndex]?.text) || pickupEl?.value?.trim() || "";
      const dropoff = (dropoffEl && dropoffEl.options && dropoffEl.options[dropoffEl.selectedIndex]?.text) || dropoffEl?.value?.trim() || "";
      const tripTypeText = (tripTypeEl && tripTypeEl.options && tripTypeEl.options[tripTypeEl.selectedIndex]?.text) || (tripTypeEl?.value === "roundtrip" ? (lang === "el" ? "Μετ' Επιστροφής (-10%)" : "Round-Trip (-10%)") : (lang === "el" ? "Απλή Μετάβαση" : "One-Way"));
      const rawDatetime = document.getElementById("field-datetime")?.value || "";
      const datetime = formatReadableDatetime(rawDatetime);
      const passengers = document.getElementById("field-passengers")?.value || "";
      const luggage = document.getElementById("field-luggage")?.value || "";
      const childSeat = document.getElementById("field-child-seat")?.checked ? "Ναι / Yes" : "Όχι / No";
      const notes = document.getElementById("field-notes")?.value.trim() || "";

      let msg = "";
      if (lang === "el") {
        msg = `*ΑΙΤΗΜΑ ΠΡΟΣΦΟΡΑΣ VIP MINI BUS - ΚΡΗΤΗ*\n` +
          `------------------------------\n` +
          `👤 *Όνομα:* ${name || "Δεν ορίστηκε"}\n` +
          `📍 *Παραλαβή:* ${pickup || "Δεν ορίστηκε"}\n` +
          `🏁 *Προορισμός:* ${dropoff || "Δεν ορίστηκε"}\n` +
          `🔄 *Τύπος Διαδρομής:* ${tripTypeText}\n` +
          `📅 *Ημερομηνία/Ώρα:* ${datetime || "Κατόπιν συνεννόησης"}\n` +
          `👥 *Επιβάτες:* ${passengers || "1"}\n` +
          `🧳 *Αποσκευές:* ${luggage || "-"}\n` +
          `👶 *Παιδικό Κάθισμα:* ${childSeat}\n` +
          (notes ? `📝 *Σημειώσεις:* ${notes}\n` : "") +
          `------------------------------\n` +
          `Παρακαλώ ενημερώστε με για τη διαθεσιμότητα και την τελική προσφορά στην Κρήτη. Ευχαριστώ!`;
      } else {
        msg = `*VIP MINI BUS TRANSFER INQUIRY - CRETE*\n` +
          `------------------------------\n` +
          `👤 *Name:* ${name || "Not specified"}\n` +
          `📍 *Pickup:* ${pickup || "Not specified"}\n` +
          `🏁 *Drop-off:* ${dropoff || "Not specified"}\n` +
          `🔄 *Trip Type:* ${tripTypeText}\n` +
          `📅 *Date & Time:* ${datetime || "To be arranged"}\n` +
          `👥 *Passengers:* ${passengers || "1"}\n` +
          `🧳 *Luggage:* ${luggage || "-"}\n` +
          `👶 *Child Seat:* ${childSeat}\n` +
          (notes ? `📝 *Notes:* ${notes}\n` : "") +
          `------------------------------\n` +
          `Please confirm availability and final quote for Crete. Thank you!`;
      }

      const whatsappUrl = `https://wa.me/${rawPhone}?text=${encodeURIComponent(msg)}`;
      window.open(whatsappUrl, "_blank");
    });
  }

  // 7. Form Submission (Αποστολή στο paulostzernias@gmail.com)
  function initFormSubmit(formId, statusId) {
    const form = document.getElementById(formId);
    const statusBox = document.getElementById(statusId);
    if (!form) return;

    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      if (formId === "booking-form" && !validateDatetimeField(true)) {
        const dtInput = document.getElementById("field-datetime");
        if (dtInput) dtInput.focus();
        return;
      }

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.innerHTML : "";
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerHTML = `<span>⏳</span> ${window.currentLang === "el" ? "Αποστολή..." : "Sending..."}`;
      }

      if (statusBox) {
        statusBox.className = "form-status";
        statusBox.style.display = "none";
      }

      const formData = new FormData(form);
      const rawObject = Object.fromEntries(formData.entries());

      // Ανάκτηση ευανάγνωστων κειμένων από τα dropdowns τοποθεσιών & τύπου διαδρομής
      const pickupSelect = form.querySelector("#field-pickup");
      const dropoffSelect = form.querySelector("#field-dropoff");
      const tripTypeSelect = form.querySelector("#field-trip-type");
      const pickupText = (pickupSelect && pickupSelect.options[pickupSelect.selectedIndex]?.text) || rawObject.pickup || "";
      const dropoffText = (dropoffSelect && dropoffSelect.options[dropoffSelect.selectedIndex]?.text) || rawObject.dropoff || "";
      const tripTypeText = (tripTypeSelect && tripTypeSelect.options[tripTypeSelect.selectedIndex]?.text) || rawObject.trip_type || "-";
      const formattedDatetime = formatReadableDatetime(rawObject.datetime);

      const targetEmail = "paulostzernias@gmail.com";
      const configKey = window.SITE_CONFIG?.web3forms?.accessKey;
      const hasCustomWeb3Key = configKey && configKey !== "YOUR_WEB3FORMS_ACCESS_KEY";

      let endpoint = `https://formsubmit.co/ajax/${targetEmail}`;
      let payload = {};

      if (hasCustomWeb3Key) {
        endpoint = "https://api.web3forms.com/submit";
        if (formId === "contact-form") {
          payload = {
            ...rawObject,
            access_key: configKey,
            from_name: "VIP MiniBus Transfers Crete Contact",
            to: targetEmail,
            subject: `Νέο Μήνυμα Επικοινωνίας (${rawObject.name || "Client"})`
          };
        } else {
          payload = {
            ...rawObject,
            access_key: configKey,
            from_name: "VIP MiniBus Transfers Crete",
            to: targetEmail,
            pickup: pickupText,
            dropoff: dropoffText,
            trip_type: tripTypeText,
            datetime: formattedDatetime || rawObject.datetime || "",
            subject: `Νέο Αίτημα VIP Transfer Κρήτης (${rawObject.name || "Client"})`
          };
        }
      } else {
        // Άμεση αποστολή στο paulostzernias@gmail.com μέσω FormSubmit AJAX
        if (formId === "contact-form") {
          payload = {
            _subject: `Νέο Μήνυμα Επικοινωνίας - VIP MiniBus Crete (${rawObject.name || "Επισκέπτης"})`,
            _template: "table",
            _captcha: "false",
            _replyto: rawObject.email || "",
            "Ονοματεπώνυμο": rawObject.name || "-",
            "Email": rawObject.email || "-",
            "Τηλέφωνο": rawObject.phone || "-",
            "Μήνυμα / Ερώτημα": rawObject.message || rawObject.notes || "-"
          };
        } else {
          payload = {
            _subject: `Νέο Αίτημα VIP Transfer Κρήτης (${rawObject.name || "Πελάτης"})`,
            _template: "table",
            _captcha: "false",
            _replyto: rawObject.email || "",
            "Ονοματεπώνυμο": rawObject.name || "-",
            "Email": rawObject.email || "-",
            "Τηλέφωνο": rawObject.phone || "-",
            "Σημείο Παραλαβής (Κρήτη)": pickupText || "-",
            "Προορισμός (Κρήτη)": dropoffText || "-",
            "Τύπος Διαδρομής": tripTypeText,
            "Ημερομηνία & Ώρα": formattedDatetime || "Κατόπιν συνεννόησης",
            "Επιβάτες": rawObject.passengers || "1",
            "Αποσκευές": rawObject.luggage || "0",
            "Παιδικό Κάθισμα": rawObject.child_seat ? "Ναι" : "Όχι",
            "Σημειώσεις / Μήνυμα": rawObject.notes || rawObject.message || "-"
          };
        }
      }

      try {
        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify(payload)
        });

        const result = await response.json();
        const isSuccess = response.ok && (result.success === true || result.success === "true");

        if (isSuccess) {
          if (statusBox) {
            statusBox.className = "form-status success";
            statusBox.innerHTML = window.currentLang === "el"
              ? "✓ <strong>Ευχαριστούμε!</strong> Το αίτημά σας εστάλη επιτυχώς. Θα επικοινωνήσουμε άμεσα μαζί σας με την επίσημη προσφορά."
              : "✓ <strong>Thank you!</strong> Your quote request was submitted successfully. We will contact you promptly with your official quote.";
            statusBox.style.display = "block";
          }
          form.reset();
          const dtInput = document.getElementById("field-datetime");
          if (dtInput) {
            dtInput.value = getDefaultPickupDatetime();
            validateDatetimeField(false);
          }
        } else {
          throw new Error(result.message || "Submission failed");
        }
      } catch (err) {
        console.warn("Form submission note:", err);
        if (statusBox) {
          statusBox.className = "form-status error";
          statusBox.innerHTML = window.currentLang === "el"
            ? "⚠️ Για άμεση επιβεβαίωση, παρακαλούμε πατήστε το κουμπί <strong>«Συνομιλία στο WhatsApp»</strong> παρακάτω ή καλέστε μας στο τηλέφωνο."
            : "⚠️ For instant confirmation, please click the <strong>'Chat on WhatsApp'</strong> button below or call us directly.";
          statusBox.style.display = "block";
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
        }
      }
    });
  }

  // 8. Prevent empty hash jumps
  function initPreventHashJumps() {
    document.querySelectorAll('a[href="#"]').forEach(link => {
      if (link.classList.contains("dyn-whatsapp-link") || link.classList.contains("dyn-phone-link") || link.classList.contains("dyn-email-link")) {
        return;
      }
      link.addEventListener("click", (e) => {
        e.preventDefault();
      });
    });
  }

  // 9. Instant Solid Reveal (Zero Opacity Jumps)
  function initScrollReveal() {
    document.querySelectorAll(".reveal").forEach(el => el.classList.add("active"));
  }

  // 10. Universal Horizontal Swipe Carousel (Middle Arrows, Touch Swipe, Mouse Drag)
  function setupCarousel(trackId, prevBtnId, nextBtnId) {
    const track = document.getElementById(trackId);
    const prevBtn = document.getElementById(prevBtnId);
    const nextBtn = document.getElementById(nextBtnId);
    if (!track || track.dataset?.carouselBound === "1") return;
    if (track.dataset) track.dataset.carouselBound = "1";

    const getScrollStep = () => {
      const card = track.querySelector(".tour-card, .fleet-card, .card");
      return card ? (card.offsetWidth + 24) : 340;
    };

    if (prevBtn) {
      prevBtn.addEventListener("click", (e) => {
        e.preventDefault();
        track.scrollBy({ left: -getScrollStep(), behavior: "smooth" });
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", (e) => {
        e.preventDefault();
        track.scrollBy({ left: getScrollStep(), behavior: "smooth" });
      });
    }

    const updateArrows = () => {
      if (prevBtn) {
        prevBtn.style.opacity = track.scrollLeft <= 10 ? "0.35" : "1";
        prevBtn.style.pointerEvents = track.scrollLeft <= 10 ? "none" : "auto";
      }
      if (nextBtn) {
        const maxScroll = track.scrollWidth - track.clientWidth - 10;
        nextBtn.style.opacity = track.scrollLeft >= maxScroll ? "0.35" : "1";
        nextBtn.style.pointerEvents = track.scrollLeft >= maxScroll ? "none" : "auto";
      }
    };

    track.addEventListener("scroll", updateArrows, { passive: true });
    window.addEventListener("resize", updateArrows);
    setTimeout(updateArrows, 200);

    // Desktop Mouse Drag to Swipe
    let isDown = false;
    let startX = 0;
    let scrollStart = 0;
    let hasDragged = false;

    track.addEventListener("mousedown", (e) => {
      if (e.target.closest("a, button, select, input")) return;
      isDown = true;
      hasDragged = false;
      track.classList.add("dragging");
      startX = e.pageX - track.offsetLeft;
      scrollStart = track.scrollLeft;
    });

    window.addEventListener("mouseup", () => {
      if (!isDown) return;
      isDown = false;
      track.classList.remove("dragging");
      if (hasDragged) {
        setTimeout(() => { hasDragged = false; }, 0);
      }
    });

    track.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - track.offsetLeft;
      const walk = (x - startX) * 1.4;
      if (Math.abs(walk) > 5) {
        hasDragged = true;
      }
      track.scrollLeft = scrollStart - walk;
    });

    // Prevent accidental link / toggle click if user was dragging
    track.addEventListener("click", (e) => {
      if (hasDragged) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
  }

  // 11. Minimal Fleet Card Accordion (Click on card / button expands extra details)
  function initFleetCardExpansion() {
    document.addEventListener("click", (e) => {
      const toggleBtn = e.target.closest(".btn-fleet-toggle");
      const cardHeader = e.target.closest(".fleet-card-header-minimal");

      let card = null;
      if (toggleBtn) {
        card = toggleBtn.closest(".fleet-card");
      } else if (cardHeader && !e.target.closest("a, button")) {
        card = cardHeader.closest(".fleet-card");
      }

      if (!card) return;

      const isExpanded = card.classList.toggle("expanded");
      const btn = card.querySelector(".btn-fleet-toggle");
      if (btn) {
        btn.setAttribute("aria-expanded", isExpanded ? "true" : "false");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    try {
      initMobileMenu();
      initLangSwitchers();
      initFaqAccordion();
      setLanguage(window.currentLang, true);
      initDatetimeField();
      initBookingFormAutofill();
      initWhatsAppTrigger();
      initPreventHashJumps();
      initFormSubmit("booking-form", "booking-form-status");
      initFormSubmit("contact-form", "contact-form-status");
      
      // Initialize Carousels (Home Tours, Home Fleet, Dedicated Tours, Dedicated Fleet)
      setupCarousel("home-tours-preview", "home-tours-prev-btn", "home-tours-next-btn");
      setupCarousel("fleet-preview-container", "home-fleet-prev-btn", "home-fleet-next-btn");
      setupCarousel("all-tours-container", "all-tours-prev-btn", "all-tours-next-btn");
      setupCarousel("fleet-detail-container", "fleet-prev-btn", "fleet-next-btn");

      initFleetCardExpansion();
      initScrollReveal();
    } finally {
      // Flush final styles before removing i18n-pending so buttons never transition EL -> EN
      void document.documentElement.offsetHeight;
      document.documentElement.classList.remove("i18n-pending");
    }
  });

})();

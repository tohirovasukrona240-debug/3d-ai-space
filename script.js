(function () {
    const isElectron =
        typeof window.process === "object" &&
        window.process.versions &&
        Boolean(window.process.versions.electron);

    if (isElectron) {
        document.body.classList.add("is-electron");
    }

    // 1. ОТКРЫТИЕ СЕРВИСОВ (В ОКНЕ ELECTRON ИЛИ В БРАУЗЕРЕ)
    const homeView = document.getElementById("home-view");
    const appViewport = document.getElementById("app-viewport");
    const innerWebview = document.getElementById("inner-webview");
    const vpTitle = document.getElementById("vp-title");
    const backHomeBtn = document.getElementById("back-home-btn");
    const noticeBackBtn = document.getElementById("notice-back-btn");
    const vpBackBtn = document.getElementById("vp-back-btn");
    const vpReloadBtn = document.getElementById("vp-reload-btn");

    function openInViewport(url, titleText) {
        if (isElectron && innerWebview) {
            vpTitle.textContent = titleText || "Приложение";
            innerWebview.setAttribute("src", url);
            homeView.classList.add("zoomed-out");
            appViewport.classList.remove("hidden");
        } else {
            window.open(url, "_blank", "noopener,noreferrer");
        }
    }

    function closeViewport() {
        if (appViewport) appViewport.classList.add("hidden");
        if (homeView) homeView.classList.remove("zoomed-out");
    }

    if (backHomeBtn) backHomeBtn.addEventListener("click", closeViewport);
    if (noticeBackBtn) noticeBackBtn.addEventListener("click", closeViewport);

    if (vpBackBtn) {
        vpBackBtn.addEventListener("click", () => {
            if (isElectron && innerWebview && typeof innerWebview.canGoBack === "function" && innerWebview.canGoBack()) {
                innerWebview.goBack();
            }
        });
    }

    if (vpReloadBtn) {
        vpReloadBtn.addEventListener("click", () => {
            if (isElectron && innerWebview && typeof innerWebview.reload === "function") {
                innerWebview.reload();
            }
        });
    }

    document.querySelectorAll(".vp-chip").forEach((chip) => {
        chip.addEventListener("click", () => {
            openInViewport(chip.dataset.url, chip.dataset.title);
        });
    });

    document.querySelectorAll(".link-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
            openInViewport(btn.dataset.url, btn.dataset.title);
        });
    });

    // 2. 3D НАКЛОН КАРТОЧЕК
    document.querySelectorAll("[data-tilt]").forEach((card) => {
        const glare = card.querySelector(".card-glare");
        let rafId = null;

        card.addEventListener("mousemove", (e) => {
            if (rafId) return;
            const clientX = e.clientX;
            const clientY = e.clientY;

            rafId = requestAnimationFrame(() => {
                const rect = card.getBoundingClientRect();
                const x = clientX - rect.left;
                const y = clientY - rect.top;
                const rotateX = ((y - rect.height / 2) / (rect.height / 2)) * -4;
                const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 4;

                card.style.transform = `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
                if (glare) {
                    card.style.setProperty("--gx", `${x}px`);
                    card.style.setProperty("--gy", `${y}px`);
                }
                rafId = null;
            });
        });

        card.addEventListener("mouseleave", () => {
            if (rafId) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
            card.style.transform = "perspective(1000px) rotateX(0deg) rotateY(0deg)";
        });
    });

    // 3. ТОЧНОЕ УЗБЕКСКОЕ ВРЕМЯ (Asia/Tashkent)
    const UZ_TIMEZONE = "Asia/Tashkent";
    const clockEl = document.getElementById("clock");
    const dateEl = document.getElementById("date");
    const greetingEl = document.getElementById("greeting");

    function updateClock() {
        const now = new Date();
        try {
            clockEl.textContent = new Intl.DateTimeFormat("ru-RU", {
                timeZone: UZ_TIMEZONE,
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            }).format(now);

            dateEl.textContent = new Intl.DateTimeFormat("ru-RU", {
                timeZone: UZ_TIMEZONE,
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric"
            }).format(now);

            const hour = Number(new Intl.DateTimeFormat("en-US", {
                timeZone: UZ_TIMEZONE,
                hour: "2-digit",
                hour12: false
            }).format(now));

            let greet = "Доброй ночи!";
            if (hour >= 5 && hour < 12) greet = "Доброе утро!";
            else if (hour >= 12 && hour < 18) greet = "Добрый день!";
            else if (hour >= 18 && hour < 23) greet = "Добрый вечер!";
            greetingEl.textContent = greet;
        } catch (e) {
            clockEl.textContent = now.toLocaleTimeString("ru-RU");
        }
    }
    updateClock();
    setInterval(updateClock, 1000);

    // 4. ПОИСК И ИИ
    let currentEngine = "chatgpt";
    const engineTabs = document.getElementById("engine-tabs");
    const searchForm = document.getElementById("smart-search-form");
    const searchInput = document.getElementById("search-input");
    const searchBtn = document.getElementById("search-submit-btn");
    const searchHint = document.getElementById("search-hint");

    const enginesConfig = {
        chatgpt: {
            placeholder: "Напиши запрос для ChatGPT...",
            btnText: "Спросить ChatGPT",
            hint: "Откроет ChatGPT сразу с твоим запросом"
        },
        gemini: {
            placeholder: "Напиши запрос для Gemini (скопируется в буфер)...",
            btnText: "Открыть Gemini",
            hint: "Откроет Gemini и скопирует текст — нажми Ctrl+V"
        },
        perplexity: {
            placeholder: "Напиши вопрос для Perplexity...",
            btnText: "Спросить Perplexity",
            hint: "Откроет Perplexity сразу с твоим вопросом"
        },
        google: {
            placeholder: "Найти в Google...",
            btnText: "Найти",
            hint: "Откроет результаты поиска в Google"
        }
    };

    engineTabs.addEventListener("click", (e) => {
        const btn = e.target.closest(".engine-btn");
        if (!btn) return;
        document.querySelectorAll(".engine-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        currentEngine = btn.dataset.engine;
        const cfg = enginesConfig[currentEngine];
        searchInput.placeholder = cfg.placeholder;
        searchBtn.textContent = cfg.btnText;
        searchHint.textContent = cfg.hint;
        searchInput.focus();
    });

    searchForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const query = searchInput.value.trim();
        if (!query) return;

        const encoded = encodeURIComponent(query);
        let targetUrl = `https://chatgpt.com/?q=${encoded}`;
        let titleText = "ChatGPT AI";

        if (currentEngine === "gemini") {
            targetUrl = "https://gemini.google.com/app";
            titleText = "Gemini AI (вставь через Ctrl+V)";
            try {
                await navigator.clipboard.writeText(query);
            } catch (err) {}
        } else if (currentEngine === "perplexity") {
            targetUrl = `https://www.perplexity.ai/search?q=${encoded}`;
            titleText = "Perplexity AI";
        } else if (currentEngine === "google") {
            targetUrl = `https://www.google.com/search?q=${encoded}`;
            titleText = `Google: ${query}`;
        }

        openInViewport(targetUrl, titleText);
        searchInput.value = "";
    });

    // 5. ЗАДАЧИ И ЗАМЕТКИ
    const TODO_KEY = "uz_3d_todos_v1";
    const todoForm = document.getElementById("todo-form");
    const todoInput = document.getElementById("todo-input");
    const todoList = document.getElementById("todo-list");
    const todoProgress = document.getElementById("todo-progress");

    let todos = [];
    try {
        todos = JSON.parse(localStorage.getItem(TODO_KEY)) || [];
    } catch (e) {}

    function saveAndRenderTodos() {
        try {
            localStorage.setItem(TODO_KEY, JSON.stringify(todos));
        } catch (e) {}
        todoList.innerHTML = "";
        let doneCount = 0;

        todos.forEach((item, index) => {
            if (item.done) doneCount++;
            const li = document.createElement("li");
            li.className = `todo-item ${item.done ? "done" : ""}`;
            li.innerHTML = `
                <label class="todo-left">
                    <input type="checkbox" ${item.done ? "checked" : ""}>
                    <span></span>
                </label>
                <button type="button" class="todo-del">✕</button>
            `;
            li.querySelector("span").textContent = item.text;
            li.querySelector("input").addEventListener("change", () => {
                todos[index].done = !todos[index].done;
                saveAndRenderTodos();
            });
            li.querySelector(".todo-del").addEventListener("click", () => {
                todos.splice(index, 1);
                saveAndRenderTodos();
            });
            todoList.appendChild(li);
        });
        todoProgress.textContent = `${doneCount} / ${todos.length}`;
    }

    todoForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = todoInput.value.trim();
        if (!text) return;
        todos.push({ text, done: false });
        todoInput.value = "";
        saveAndRenderTodos();
    });
    saveAndRenderTodos();

    const NOTES_KEY = "uz_3d_notes_v1";
    const notesArea = document.getElementById("notes-area");
    const saveStatus = document.getElementById("save-status");
    const charCount = document.getElementById("char-count");
    const clearBtn = document.getElementById("clear-notes-btn");

    try {
        const saved = localStorage.getItem(NOTES_KEY);
        if (saved) notesArea.value = saved;
    } catch (e) {}

    function updateNotesUI() {
        charCount.textContent = `${notesArea.value.length} символов`;
    }
    updateNotesUI();

    let noteTimer = null;
    notesArea.addEventListener("input", () => {
        updateNotesUI();
        saveStatus.textContent = "Сохранение...";
        try {
            localStorage.setItem(NOTES_KEY, notesArea.value);
        } catch (e) {}
        clearTimeout(noteTimer);
        noteTimer = setTimeout(() => {
            saveStatus.textContent = "Сохранено ✓";
        }, 300);
    });

    clearBtn.addEventListener("click", () => {
        notesArea.value = "";
        updateNotesUI();
        try {
            localStorage.setItem(NOTES_KEY, "");
        } catch (e) {}
    });

    // 6. ЗВУК КОСМОСА
    const soundBtn = document.getElementById("sound-toggle");
    const soundIcon = document.getElementById("sound-icon");
    const soundLabel = document.getElementById("sound-label");
    const volumeSlider = document.getElementById("sound-volume");

    let audioCtx = null;
    let gainNode = null;
    let isPlaying = false;

    function startAmbientSound() {
        if (!audioCtx) {
            audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const bufferSize = 2 * audioCtx.sampleRate;
            const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const output = noiseBuffer.getChannelData(0);

            let lastOut = 0.0;
            for (let i = 0; i < bufferSize; i++) {
                const white = Math.random() * 2 - 1;
                output[i] = (lastOut + 0.02 * white) / 1.02;
                lastOut = output[i];
                output[i] *= 3.5;
            }

            const noise = audioCtx.createBufferSource();
            noise.buffer = noiseBuffer;
            noise.loop = true;

            const filter = audioCtx.createBiquadFilter();
            filter.type = "lowpass";
            filter.frequency.value = 380;

            gainNode = audioCtx.createGain();
            gainNode.gain.value = parseFloat(volumeSlider.value) * 0.25;

            noise.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(audioCtx.destination);
            noise.start(0);
        } else if (audioCtx.state === "suspended") {
            audioCtx.resume();
        }
    }

    soundBtn.addEventListener("click", () => {
        if (!isPlaying) {
            startAmbientSound();
            isPlaying = true;
            soundBtn.classList.add("playing");
            soundIcon.textContent = "🔊";
            soundLabel.textContent = "Космос вкл";
        } else {
            if (audioCtx) audioCtx.suspend();
            isPlaying = false;
            soundBtn.classList.remove("playing");
            soundIcon.textContent = "🔇";
            soundLabel.textContent = "Звук космоса";
        }
    });

    volumeSlider.addEventListener("input", () => {
        if (gainNode) gainNode.gain.value = parseFloat(volumeSlider.value) * 0.25;
    });

    // 7. 3D ЗВЁЗДНОЕ ПОЛЕ
    const canvas = document.getElementById("bg-3d-canvas");
    const ctx = canvas.getContext("2d");
    const stars = [];
    const STAR_COUNT = 95;

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener("resize", resizeCanvas);
    resizeCanvas();

    for (let i = 0; i < STAR_COUNT; i++) {
        stars.push({
            x: (Math.random() - 0.5) * 1800,
            y: (Math.random() - 0.5) * 1800,
            z: Math.random() * 1400 + 1
        });
    }

    function animate3DStars() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const cx = canvas.width / 2;
        const cy = canvas.height / 2;

        for (let i = 0; i < stars.length; i++) {
            const s = stars[i];
            s.z -= 2.4;
            if (s.z <= 1) {
                s.x = (Math.random() - 0.5) * 1800;
                s.y = (Math.random() - 0.5) * 1800;
                s.z = 1400;
            }
            const k = 300 / s.z;
            const px = s.x * k + cx;
            const py = s.y * k + cy;
            if (px >= 0 && px <= canvas.width && py >= 0 && py <= canvas.height) {
                const size = Math.max(0.7, (1 - s.z / 1400) * 2.8);
                const alpha = Math.min(0.95, (1 - s.z / 1400) * 1.05);
                ctx.beginPath();
                ctx.arc(px, py, size, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(147, 197, 253, ${alpha})`;
                ctx.fill();
            }
        }
        requestAnimationFrame(animate3DStars);
    }
    animate3DStars();
})();
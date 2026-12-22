# GapGPT Local API — OpenAI-Compatible Base URL for Windows

<p align="center">
  <strong>Zero-dependency local OpenAI-compatible API & Base URL for GapGPT Chat on Windows</strong><br>
  <em>تبدیل مستقیم چت GapGPT به یک API و Base URL محلی سازگار با OpenAI — بدون نیاز به نصب پکیج یا مرورگر اضافی</em>
</p>

<p align="center">
  <a href="#-english-documentation">English</a> •
  <a href="#-راهنمای-فارسی">فارسی</a> •
  <a href="#-dashboard-preview">Screenshot</a> •
  <a href="#-api-endpoints">API Endpoints</a>
</p>

---

## 📸 Dashboard Preview

![GapGPT Local API Dashboard](assets/dashboard-preview.png)

---

## 🇬🇧 English Documentation

### Why GapGPT Local API?

Use your **GapGPT** chat subscription as a standard local **OpenAI-compatible `base_url`** in tools like **CodeGPT (VS Code)**, **Cline / Roo Code**, **Cursor**, **Open WebUI**, and **Python (`openai` SDK)** — without heavy browser automation or `npm install` headaches.

- **Zero External Dependencies:** Built purely on **Node.js 22+** built-in `WebSocket`, `fetch`, `FormData`, and `http`. No Playwright, no Chromium download, no `npm install`.
- **1-Click Windows Launch:** Double-click `Start-GapGPT-API.bat` and the local server + Persian/English web dashboard open immediately.
- **3 Easy Login Methods (via Dashboard):**
  1. Direct GapGPT **Username / Email & Password** login
  2. Manual **JWT Access Token / Refresh Token** paste
  3. **1-Click Auto-Extract** from **GapGPT Desktop** (Windows DPAPI)
- **Live Model Sync (60+ Models):** Automatically syncs active flagship models (`gpt-6.3-astra`, `gpt-6.2-sol`, `claude-opus-5-5`, `claude-sonnet-5-5`, `claude-fable-5-2`, `deepseek-v4.1-flash`, `kimi-3`, `glm-5.3`) directly from GapGPT, plus full Gemini, Claude, OpenAI, DeepSeek, Grok, Qwen, and Perplexity model routing.
- **Resilient Streaming & Recovery:** Real-time SSE streaming (`stream: true`), automatic REST polling recovery if WebSocket drops mid-generation, multimodal image upload, smart context capping, auto-fallback on quota limits, and background token renewal every 30 minutes.

### Requirements

- **Windows 10 / 11** (also works on Linux/macOS via `node server.mjs`)
- **Node.js 22+**
- *(Optional)* Python 3.9+ with `cryptography` only if using 1-click **GapGPT Desktop** DPAPI token extraction.

### Quick Start (Windows)

1. Clone or download this repository.
2. Double-click **`Start-GapGPT-API.bat`** (or run `node server.mjs`).
3. The local dashboard opens automatically on port `8080` (`127.0.0.1:8080/dashboard`).
4. Sign in to your GapGPT account inside the dashboard and click **Send Test** to verify streaming.

### Client Setup (CodeGPT, Cline, Cursor, Python)

Use the **Base URL** shown in the dashboard (`127.0.0.1:8080/v1` with `http://`) and API key `sk-gapgpt` (by default any key is accepted; copy `config.sample.txt` to `.env` to lock it with your own `API_KEY`):

- **CodeGPT (VS Code):** Provider = `Custom` / `OpenAI Compatible`, Base URL = `<dashboard Base URL>`, API Key = `sk-gapgpt`, Model = `gpt-6.3-astra` or `claude-sonnet-5-5`.
- **Cline / Roo Code (VS Code):** API Provider = `OpenAI Compatible`, Base URL = `<dashboard Base URL>`, API Key = `sk-gapgpt`, Model ID = `claude-sonnet-5-5`.
- **Python (`openai` SDK):** Set `base_url` to your local `/v1` address and `api_key="sk-gapgpt"`.

---

<div dir="rtl">

## 🇮🇷 راهنمای فارسی

### چرا این پروژه در ویندوز راحت‌تر و سریع‌تر است؟

این پروژه محیط چت **GapGPT** را به یک **API و Base URL محلی استاندارد OpenAI** تبدیل می‌کند تا بتوانید از اشتراک چت گپ‌جی‌پی‌تی مستقیم داخل **CodeGPT (VS Code)**، **Cline / Roo Code**، **Cursor**، **Open WebUI** و **پایتون** استفاده کنید:

- **بدون نیاز به Playwright یا مرورگر اضافی:** اتصال مستقیم به وب‌سوکت و REST گپ‌جی‌پی‌تی با امکانات داخلی **Node.js 22+**.
- **بدون نیاز به `npm install`:** هیچ وابستگی خارجی نصب نمی‌شود؛ کافی است روی `Start-GapGPT-API.bat` دابل‌کلیک کنید.
- **پنل مدیریت وب فارسی (Dashboard):** بلافاصله پس از اجرا باز می‌شود و به ۳ روش ساده می‌توانید متصل شوید:
  1. ورود مستقیم با **نام کاربری/ایمیل و رمز عبور** GapGPT
  2. وارد کردن دستی **JWT Access Token / Refresh Token**
  3. استخراج یک‌کلیکی از اپلیکیشن ویندوزی **GapGPT Desktop** (از طریق Windows DPAPI)
- **همگام‌سازی زنده مدل‌ها (۶۰ مدل):** مدل‌های جدید و فعال حساب شما به‌صورت خودکار از سرور گپ‌جی‌پی‌تی دریافت می‌شوند (از جمله `gpt-6.3-astra`، `claude-opus-5-5`، `claude-sonnet-5-5`، `gemini-4-argon`، `deepseek-v4.1-flash`، `kimi-3`، `glm-5.3` و ...).
- **استریم واقعی (SSE) و بازیابی خودکار:** در صورت قطع شدن وب‌سوکت وسط تولید پاسخ، ادامه پاسخ به‌صورت خودکار از طریق REST بازیابی می‌شود.
- **تمدید خودکار توکن** هر ۳۰ دقیقه در پس‌زمینه + پشتیبانی از تصویر (Vision) و Auto-Fallback.

### پیش‌نیازها

- **ویندوز ۱۰ یا ۱۱** (روی لینوکس و مک هم با `node server.mjs` اجرا می‌شود)
- **Node.js نسخه ۲۲ یا بالاتر**
- *(اختیاری)* پایتون و پکیج `cryptography` فقط در صورت استفاده از دکمه استخراج خودکار از GapGPT Desktop

### راه‌اندازی سریع در ویندوز (۲ مرحله)

1. مخزن را دانلود یا کلون کنید.
2. روی **`Start-GapGPT-API.bat`** دابل‌کلیک کنید (در صورت باز بودن نمونه قبلی روی پورت `8080`، خودکار آن را می‌بندد و سرور جدید را اجرا می‌کند).
3. داشبورد محلی روی پورت `8080` باز می‌شود. وارد حساب GapGPT شوید و در بخش «تست زنده» استریم را امتحان کنید.

### اتصال به CodeGPT / Cline / Cursor

آدرس **Base URL** را با دکمه «کپی Base URL» از داشبورد بردارید (پورت `8080` با پسوند `/v1`) و کلید API را `sk-gapgpt` بگذارید:

- **CodeGPT در VS Code:** گزینه Provider را روی `Custom` یا `OpenAI Compatible` بگذارید، Base URL را وارد کنید و مدل را مثلاً `gpt-6.3-astra` یا `claude-sonnet-5-5` انتخاب کنید.
- **Cline / Roo Code در VS Code:** روی `OpenAI Compatible` بگذارید، Base URL و `sk-gapgpt` را وارد کنید و شناسه مدل دلخواه را انتخاب کنید.
- **سفارشی‌سازی تنظیمات:** برای تغییر پورت یا قفل کردن سرور با کلید اختصاصی، فایل `config.sample.txt` را به `.env` تغییر نام دهید و ویرایش کنید.

### تست سریع در PowerShell

```powershell
.\test-api.ps1
```

</div>

---

## 🔌 API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/dashboard` | Local Web Dashboard (Login, Quota, Live Test, Config Copy) |
| `GET` | `/health` | Server health, auth status, and active session count |
| `GET` | `/v1/models` | OpenAI-compatible live model list (also `/models`) |
| `POST` | `/v1/chat/completions` | Chat Completions with SSE streaming, vision & multi-turn (also `/chat/completions`) |
| `GET` | `/quota` | Live GapGPT account plan and quota status |
| `POST` | `/auth/login` | Login with GapGPT username/password |
| `POST` | `/auth/token` | Save manual Access / Refresh token |
| `POST` | `/auth/desktop` | Extract token from GapGPT Desktop (Windows DPAPI) |
| `POST` | `/auth/renew` | Manually renew access token |

## 🔒 Security Note

- Sensitive runtime files (`.env`, `.token`, `session_store.json`) are listed in `.gitignore` and are **never** committed.
- By default the server binds strictly to `127.0.0.1` (localhost only). If you expose it on a network, set `API_KEY` inside `.env`.

## 🙏 Acknowledgements

Inspired by the GapGPT WebSocket/REST protocol research in `Hossein558/Gapgpt_chat` and the OpenAI local bridge concept in `RasolAlibakhshi/LLMs2API_Gapgpt`.

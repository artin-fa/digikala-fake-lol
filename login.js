(() => {
  const $ = id => document.getElementById(id);
  const form = $("login-form");
  const message = $("auth-message");
  const submit = $("auth-submit");
  let mode = "login";
  let db;

  function setMessage(text, error=false) {
    message.textContent = text;
    message.style.color = error ? "#c62828" : "#16834a";
  }
  function renderMode() {
    $("auth-title").textContent = mode === "login" ? "ورود به حساب کاربری" : "ساخت حساب کاربری";
    $("auth-submit").textContent = mode === "login" ? "ورود" : "ثبت‌نام";
    $("auth-switch").textContent = mode === "login" ? "حساب ندارید؟ ثبت‌نام کنید" : "قبلاً حساب ساخته‌اید؟ وارد شوید";
    $("auth-password").autocomplete = mode === "login" ? "current-password" : "new-password";
    setMessage("");
  }

  document.addEventListener("DOMContentLoaded", async () => {
    if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY) {
      setMessage("اتصال Supabase تنظیم نشده است.", true);
      submit.disabled = true;
      return;
    }
    db = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
    const { data: { session } } = await db.auth.getSession();
    if (session) {
      setMessage("شما قبلاً وارد شده‌اید. در حال انتقال به فروشگاه…");
      location.replace("index.html");
    }
  });

  $("auth-switch").addEventListener("click", () => {
    mode = mode === "login" ? "signup" : "login";
    renderMode();
  });

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!db) return;
    submit.disabled = true;
    setMessage(mode === "login" ? "در حال ورود…" : "در حال ساخت حساب…");
    const email = $("auth-email").value.trim();
    const password = $("auth-password").value;
    try {
      if (mode === "login") {
        const { error } = await db.auth.signInWithPassword({ email, password });
        if (error) throw error;
        location.href = "index.html";
      } else {
        const { data, error } = await db.auth.signUp({ email, password });
        if (error) throw error;
        if (data.session) {
          setMessage("حساب ساخته شد؛ در حال انتقال…");
          location.href = "index.html";
        } else {
          setMessage("حساب ساخته شد. ایمیلت را برای تأیید باز کن، سپس وارد شو.");
          mode = "login";
          renderMode();
        }
      }
    } catch (error) {
      setMessage(error.message || "خطایی رخ داد. دوباره تلاش کن.", true);
    } finally {
      submit.disabled = false;
    }
  });
  renderMode();
})();

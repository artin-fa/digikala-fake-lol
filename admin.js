(() => {
  const ready = window.supabase && window.SUPABASE_URL && !window.SUPABASE_URL.includes("YOUR-PROJECT");
  const $ = id => document.getElementById(id);
  let db, currentUser, products = [];
  const money = n => new Intl.NumberFormat("fa-IR").format(Number(n || 0)) + " تومان";
  const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const say = (message, error=false) => { $("admin-message").textContent=message; $("admin-message").classList.toggle("error",error); };
  const showError = message => { $("login-error").textContent=message; };
  function configError(){
    $("login-error").textContent = "ابتدا آدرس و کلید عمومی پروژه Supabase را در فایل supabase-config.js وارد کن.";
  }
  async function checkSession(){
    if(!ready){configError();return;}
    db=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
    const {data:{session}}=await db.auth.getSession();
    if(session) await enter(session.user);
  }
  async function enter(user){
    const {data:profile,error}=await db.from("profiles").select("role,email").eq("id",user.id).single();
    if(error || profile?.role!=="admin"){
      await db.auth.signOut();
      $("admin-login").hidden=false;$("admin-app").hidden=true;
      showError("این حساب دسترسی مدیر ندارد. حساب را در جدول profiles به نقش admin ارتقا بده.");
      return;
    }
    currentUser=user;$("admin-login").hidden=true;$("admin-app").hidden=false;
    $("admin-welcome").textContent="وارد شده با "+(profile.email||user.email||"مدیر");
    await Promise.all([loadProducts(),loadOrders()]);
  }
  async function loadProducts(){
    const {data,error}=await db.from("products").select("*").order("created_at",{ascending:false});
    if(error){say("خطا در دریافت محصولات: "+error.message,true);return;}
    products=data||[];
    $("products-table").innerHTML=products.map(p=>`<tr>
      <td><div class="admin-product"><img src="${safe(p.image)}" alt=""><span>${safe(p.name)}</span></div></td>
      <td>${money(p.price)}</td><td>${Number(p.stock)}</td>
      <td>${p.is_active?"<span>فعال</span>":"<span>مخفی</span>"}</td>
      <td><div class="table-actions"><button data-edit="${p.id}">ویرایش</button><button class="delete-btn" data-delete="${p.id}">حذف</button></div></td>
    </tr>`).join("") || '<tr><td colspan="5">هنوز محصولی ثبت نشده است.</td></tr>';
    $("admin-stats").innerHTML=`<div class="stat-card">تعداد محصولات<b>${products.length.toLocaleString("fa-IR")}</b></div><div class="stat-card">محصولات فعال<b>${products.filter(p=>p.is_active).length.toLocaleString("fa-IR")}</b></div><div class="stat-card">ارزش موجودی (تقریبی)<b>${money(products.reduce((s,p)=>s+Number(p.price)*Number(p.stock),0))}</b></div>`;
  }
  function resetForm(){
    $("product-form").reset();$("product-id").value="";$("p-category").value="دیجیتال";$("p-discount").value="0";$("p-stock").value="0";$("p-active").checked=true;$("product-form-title").textContent="محصول جدید";$("product-error").textContent="";
  }
  function editProduct(id){
    const p=products.find(x=>x.id===id);if(!p)return;
    $("product-id").value=p.id;$("p-name").value=p.name;$("p-category").value=p.category;$("p-price").value=p.price;$("p-discount").value=p.discount;$("p-stock").value=p.stock;$("p-image").value=p.image;$("p-description").value=p.description||"";$("p-active").checked=p.is_active;$("product-form-title").textContent="ویرایش محصول";$("product-form").hidden=false;$("product-form").scrollIntoView({behavior:"smooth",block:"center"});
  }
  async function saveProduct(event){
    event.preventDefault();$("product-error").textContent="";
    const payload={name:$("p-name").value.trim(),category:$("p-category").value.trim(),price:Number($("p-price").value),discount:Number($("p-discount").value||0),stock:Number($("p-stock").value||0),image:$("p-image").value.trim(),description:$("p-description").value.trim(),is_active:$("p-active").checked,updated_at:new Date().toISOString()};
    if(!payload.name||!payload.category||!payload.image||!Number.isFinite(payload.price)||payload.price<0||payload.discount<0||payload.discount>100||payload.stock<0){$("product-error").textContent="اطلاعات محصول را بررسی کن.";return;}
    const id=$("product-id").value;
    const result=id?await db.from("products").update(payload).eq("id",id):await db.from("products").insert(payload);
    if(result.error){$("product-error").textContent=result.error.message;return;}
    $("product-form").hidden=true;resetForm();say("محصول با موفقیت ذخیره شد.");await loadProducts();
  }
  async function deleteProduct(id){
    const p=products.find(x=>x.id===id);if(!p||!confirm("محصول «"+p.name+"» حذف شود؟"))return;
    const {error}=await db.from("products").delete().eq("id",id);
    if(error){say("حذف انجام نشد: "+error.message,true);return;}say("محصول حذف شد.");await loadProducts();
  }
  const statusNames={pending:"در انتظار بررسی",processing:"در حال آماده‌سازی",shipped:"ارسال شده",delivered:"تحویل شده",cancelled:"لغو شده"};
  async function loadOrders(){
    const {data,error}=await db.from("orders").select("id,customer_name,phone,total,status,created_at").order("created_at",{ascending:false}).limit(100);
    if(error){say("خطا در دریافت سفارش‌ها: "+error.message,true);return;}
    $("orders-table").innerHTML=(data||[]).map(o=>`<tr><td title="${o.id}">${safe(o.id.slice(0,8))}…</td><td>${safe(o.customer_name||"—")}<br><small>${safe(o.phone||"")}</small></td><td>${money(o.total)}</td><td>${new Date(o.created_at).toLocaleDateString("fa-IR")}</td><td>${statusNames[o.status]||safe(o.status)}</td><td><select class="status-select" data-order="${o.id}">${Object.entries(statusNames).map(([v,n])=>`<option value="${v}" ${o.status===v?"selected":""}>${n}</option>`).join("")}</select></td></tr>`).join("")||'<tr><td colspan="6">هنوز سفارشی ثبت نشده است.</td></tr>';
  }
  $("admin-login-form").addEventListener("submit",async e=>{
    e.preventDefault();if(!ready){configError();return;}showError("");
    const {data,error}=await db.auth.signInWithPassword({email:$("admin-email").value.trim(),password:$("admin-password").value});
    if(error){showError("ورود ناموفق بود: "+error.message);return;}await enter(data.user);
  });
  $("logout-btn").addEventListener("click",async()=>{await db.auth.signOut();location.reload();});
  $("new-product").addEventListener("click",()=>{resetForm();$("product-form").hidden=false;$("product-form").scrollIntoView({behavior:"smooth",block:"center"});});
  $("cancel-product").addEventListener("click",()=>{$("product-form").hidden=true;resetForm();});
  $("product-form").addEventListener("submit",saveProduct);
  $("products-table").addEventListener("click",e=>{const edit=e.target.closest("[data-edit]"),del=e.target.closest("[data-delete]");if(edit)editProduct(edit.dataset.edit);if(del)deleteProduct(del.dataset.delete);});
  $("orders-table").addEventListener("change",async e=>{
    const select=e.target.closest("[data-order]");if(!select)return;
    const {error}=await db.from("orders").update({status:select.value}).eq("id",select.dataset.order);
    if(error){say("تغییر وضعیت انجام نشد: "+error.message,true);await loadOrders();}else say("وضعیت سفارش به‌روزرسانی شد.");
  });
  $("refresh-orders").addEventListener("click",loadOrders);
  document.querySelectorAll(".admin-tab").forEach(tab=>tab.addEventListener("click",()=>{
    document.querySelectorAll(".admin-tab").forEach(x=>x.classList.toggle("active",x===tab));
    $("products-panel").hidden=tab.dataset.tab!=="products";$("orders-panel").hidden=tab.dataset.tab!=="orders";
  }));
  document.addEventListener("DOMContentLoaded",checkSession);
})();
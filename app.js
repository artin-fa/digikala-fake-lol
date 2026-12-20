const money = n => new Intl.NumberFormat("fa-IR").format(Number(n || 0)) + " تومان";
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const discountedPrice = p => Math.floor(Number(p.price) * (100 - Number(p.discount || 0)) / 100);

function header(){
 return `<div class="top-banner">🔥 تخفیف‌های ویژه آخر هفته!</div>
 <header><div class="header-main">
 <a class="logo" href="index.html">digikala</a>
 <form class="search" action="search.html"><span>⌕</span><input name="q" placeholder="جستجو در بین میلیون‌ها کالا..." aria-label="جستجو"></form>
 <div class="actions"><a class="login-btn" id="account-link" href="login.html">ورود | ثبت‌نام</a><a class="cart-btn" href="cart.html">🛒 سبد خرید <span id="cart-count"></span></a></div>
 </div><nav>
 <a href="category.html?cat=همه">☰ دسته‌بندی کالاها</a><a href="index.html#offers">شگفت‌انگیزها</a>
 <a href="category.html?cat=سوپرمارکت">سوپرمارکت</a><a href="category.html?cat=دیجیتال">کالای دیجیتال</a>
 <a href="category.html?cat=مد%20و%20پوشاک">مد و پوشاک</a><a href="category.html?cat=همه">پرفروش‌ترین‌ها</a>
 </nav></header>`;
}
function footer(){
 return `<footer><div class="logo">digikala</div><div class="footer-cols">
 <div><h3>با دیجی‌کالا</h3><p>اتاق خبر</p><p>فروش در دیجی‌کالا</p><p>فرصت‌های شغلی</p></div>
 <div><h3>خدمات مشتریان</h3><p>پاسخ به پرسش‌های متداول</p><p>رویه بازگرداندن کالا</p><p>شرایط استفاده</p></div>
 <div><h3>راهنمای خرید</h3><p>نحوه ثبت سفارش</p><p>رویه ارسال سفارش</p><p>شیوه‌های پرداخت</p></div>
 </div><hr style="margin:25px 0;border:0;border-top:1px solid #eee"><p class="muted" style="text-align:center">© این وب‌سایت یک پروژه تمرینی و غیررسمی است.</p></footer>`;
}
function productCard(p){
 const id=encodeURIComponent(p.id);
 const price=discountedPrice(p);
 return `<a class="product" href="product.html?id=${id}">
 <img src="${escapeHTML(p.image)}" alt="${escapeHTML(p.name)}">${p.discount? `<span class="discount">${escapeHTML(p.discount)}٪ تخفیف</span>`:""}
 <h3>${escapeHTML(p.name)}</h3><div class="price">${money(price)}</div>${p.stock<=0?'<small class="muted">ناموجود</small>':""}</a>`;
}
async function currentUser(){
 if(!window.shopDB)return null;
 const {data:{user}}=await window.shopDB.auth.getUser();
 return user;
}
async function readCart(){
 const user=await currentUser();
 if(user){
   const {data,error}=await window.shopDB.from("cart_items").select("product_id,quantity");
   if(error)throw error;
   return Object.fromEntries((data||[]).map(x=>[x.product_id,Number(x.quantity)]));
 }
 return JSON.parse(localStorage.getItem("demo-cart")||"{}");
}
async function writeCartQty(id,qty){
 const user=await currentUser();
 if(user){
   if(qty<=0){const {error}=await window.shopDB.from("cart_items").delete().eq("product_id",id);if(error)throw error;}
   else {const {error}=await window.shopDB.from("cart_items").upsert({user_id:user.id,product_id:id,quantity:Math.min(99,qty),updated_at:new Date().toISOString()},{onConflict:"user_id,product_id"});if(error)throw error;}
 }else{
   const cart=JSON.parse(localStorage.getItem("demo-cart")||"{}");
   if(qty<=0)delete cart[id];else cart[id]=Math.min(99,qty);
   localStorage.setItem("demo-cart",JSON.stringify(cart));
 }
 await updateCount();
}
async function updateCount(){
 const el=document.getElementById("cart-count");if(!el)return;
 try{const cart=await readCart();const count=Object.values(cart).reduce((a,b)=>a+Number(b||0),0);el.textContent=count?`(${count})`:"";}
 catch{el.textContent="";}
}
async function addToCart(id){
 try{
   const product=window.PRODUCTS.find(p=>p.id===id);
   if(!product){alert("این محصول دیگر در دسترس نیست.");return;}
   if(Number(product.stock)<=0){alert("این محصول فعلاً ناموجود است.");return;}
   const cart=await readCart();
   const next=(Number(cart[id])||0)+1;
   if(next>Number(product.stock)){alert("تعداد درخواستی بیشتر از موجودی محصول است.");return;}
   await writeCartQty(id,next);
   alert("محصول به سبد خرید اضافه شد.");
 }catch(error){alert("ذخیره سبد خرید ناموفق بود: "+(error.message||"خطای نامشخص"));}
}
async function mergeGuestCart(){
 const user=await currentUser();if(!user)return;
 const guest=JSON.parse(localStorage.getItem("demo-cart")||"{}");
 const entries=Object.entries(guest).filter(([,q])=>Number(q)>0);
 if(!entries.length)return;
 const legacyIds={headphones:"هدفون بی‌سیم با کیفیت صدای عالی",watch:"ساعت هوشمند با طراحی مدرن",shoes:"کفش اسپرت مناسب استفاده روزمره",camera:"دوربین عکاسی حرفه‌ای",sunglasses:"عینک آفتابی با طراحی خاص",phone:"گوشی موبایل با طراحی زیبا",laptop:"لپ‌تاپ مناسب کار و سرگرمی",accessories:"لوازم جانبی کاربردی"};
 const rows=entries.map(([id,quantity])=>({product:window.PRODUCTS.find(p=>p.id===id)||window.PRODUCTS.find(p=>p.name===legacyIds[id]),quantity})).filter(x=>x.product).map(x=>({user_id:user.id,product_id:x.product.id,quantity:Math.min(99,Number(x.quantity)),updated_at:new Date().toISOString()}));
 const {error}=await window.shopDB.from("cart_items").upsert(rows,{onConflict:"user_id,product_id"});
 if(error)console.warn("Guest cart could not be merged:",error.message);else localStorage.removeItem("demo-cart");
}

window.shopDB = null;
window.shopReady = (async()=>{
 if(!window.supabase||!window.SUPABASE_URL||!window.SUPABASE_ANON_KEY){window.STORE_ERROR="تنظیمات اتصال Supabase پیدا نشد.";return;}
 window.shopDB=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY);
 const {data,error}=await window.shopDB.from("products").select("id,name,category,description,price,discount,image,stock,is_active").eq("is_active",true).order("created_at",{ascending:false});
 if(error){window.STORE_ERROR=error.message;window.PRODUCTS=[];}else{window.PRODUCTS=data||[];}
 await mergeGuestCart();
 return window.PRODUCTS;
})();

document.addEventListener("DOMContentLoaded",async()=>{
 const h=document.getElementById("site-header");if(h)h.innerHTML=header();
 const f=document.getElementById("site-footer");if(f)f.innerHTML=footer();
 await window.shopReady;
 const account=document.getElementById("account-link");
 if(account){
   const user=await currentUser();
   if(user){account.textContent="حساب کاربری";account.href="account.html";}
 }
 await updateCount();
 if(window.STORE_ERROR)console.error("Supabase:",window.STORE_ERROR);
});
window.money=money;\nwindow.escapeHTML=escapeHTML;
window.productCard=productCard;
window.addToCart=addToCart;
window.readCart=readCart;
window.writeCartQty=writeCartQty;
window.currentShopUser=currentUser;

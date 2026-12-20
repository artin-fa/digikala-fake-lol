const money = n => new Intl.NumberFormat("fa-IR").format(n) + " تومان";
function header(){
 return `<div class="top-banner">🔥 تخفیف‌های ویژه آخر هفته!</div>
 <header><div class="header-main">
 <a class="logo" href="index.html">digikala</a>
 <form class="search" action="search.html"><span>⌕</span><input name="q" placeholder="جستجو در بین میلیون‌ها کالا..." aria-label="جستجو"></form>
 <div class="actions"><a class="login-btn" href="login.html">ورود | ثبت‌نام</a><a class="cart-btn" href="cart.html">🛒 سبد خرید <span id="cart-count"></span></a></div>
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
 return `<a class="product" href="product.html?id=${p.id}">
 <img src="${p.image}" alt="${p.name}">${p.discount?`<span class="discount">${p.discount}٪ تخفیف</span>`:""}
 <h3>${p.name}</h3><div class="price">${money(p.price)}</div></a>`;
}
function updateCount(){
 const cart=JSON.parse(localStorage.getItem("demo-cart")||"{}");
 const count=Object.values(cart).reduce((a,b)=>a+b,0);
 const el=document.getElementById("cart-count");if(el)el.textContent=count?`(${count})`:"";
}
function addToCart(id){
 const cart=JSON.parse(localStorage.getItem("demo-cart")||"{}");
 cart[id]=(cart[id]||0)+1;localStorage.setItem("demo-cart",JSON.stringify(cart));
 updateCount();alert("محصول به سبد خرید اضافه شد.");
}
document.addEventListener("DOMContentLoaded",()=>{
 const h=document.getElementById("site-header");if(h)h.innerHTML=header();
 const f=document.getElementById("site-footer");if(f)f.innerHTML=footer();
 updateCount();
});

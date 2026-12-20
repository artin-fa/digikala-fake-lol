-- Optional starter catalog. Run once after supabase-schema.sql.
insert into public.products(name,category,description,price,discount,image,stock,is_active)
select v.name,v.category,v.description,v.price,v.discount,v.image,v.stock,true
from (values
 ('هدفون بی‌سیم با کیفیت صدای عالی','دیجیتال','هدفون بی‌سیم با طراحی راحت و صدای شفاف.',2490000,20,'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600',12),
 ('ساعت هوشمند با طراحی مدرن','دیجیتال','ساعت هوشمند مناسب استفاده روزمره.',3800000,15,'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600',8),
 ('کفش اسپرت مناسب استفاده روزمره','مد و پوشاک','کفش اسپرت مناسب استفاده روزانه.',1990000,30,'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600',15),
 ('دوربین عکاسی حرفه‌ای','دیجیتال','دوربین عکاسی برای ثبت لحظه‌ها.',12500000,10,'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600',4),
 ('عینک آفتابی با طراحی خاص','مد و پوشاک','عینک آفتابی با طراحی ساده و کاربردی.',990000,25,'https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=600',20),
 ('گوشی موبایل با طراحی زیبا','موبایل','گوشی موبایل نمونه برای فروشگاه تمرینی.',25900000,0,'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600',5),
 ('لپ‌تاپ مناسب کار و سرگرمی','دیجیتال','لپ‌تاپ نمونه برای فروشگاه تمرینی.',45000000,0,'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600',3),
 ('لوازم جانبی کاربردی','دیجیتال','لوازم جانبی کاربردی برای دستگاه‌های دیجیتال.',850000,0,'https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=600',25)
) as v(name,category,description,price,discount,image,stock)
where not exists (select 1 from public.products p where p.name=v.name);

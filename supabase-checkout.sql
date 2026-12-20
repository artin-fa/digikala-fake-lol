-- Safe checkout RPC for the DigiKala practice shop.
-- Run this file once in Supabase SQL Editor after supabase-schema.sql.

create or replace function public.place_order(
  p_customer_name text,
  p_phone text,
  p_address text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_order_id uuid;
  v_total bigint := 0;
  v_item record;
  v_product public.products%rowtype;
  v_unit_price bigint;
begin
  if v_user_id is null then
    raise exception 'برای ثبت سفارش ابتدا وارد حساب کاربری شوید.';
  end if;
  if coalesce(length(trim(p_customer_name)), 0) < 2
     or coalesce(length(trim(p_phone)), 0) < 8
     or coalesce(length(trim(p_address)), 0) < 8 then
    raise exception 'نام، شماره تماس یا نشانی معتبر نیست.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) = 0
     or jsonb_array_length(p_items) > 50 then
    raise exception 'سبد خرید معتبر نیست.';
  end if;

  -- Lock products in a stable order, validate stock and calculate prices on the server.
  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    if v_item.product_id is null or v_item.quantity is null or v_item.quantity < 1 or v_item.quantity > 99 then
      raise exception 'تعداد یکی از محصولات معتبر نیست.';
    end if;
    select * into v_product
    from public.products
    where id = v_item.product_id and is_active = true
    for update;
    if not found then
      raise exception 'یکی از محصولات دیگر در دسترس نیست.';
    end if;
    if v_product.stock < v_item.quantity then
      raise exception 'موجودی محصول «%» کافی نیست.', v_product.name;
    end if;
    v_unit_price := floor(v_product.price * (100 - v_product.discount)::numeric / 100)::bigint;
    v_total := v_total + v_unit_price * v_item.quantity;
  end loop;

  insert into public.orders(user_id, customer_name, phone, address, total, status)
  values(v_user_id, trim(p_customer_name), trim(p_phone), trim(p_address), v_total, 'pending')
  returning id into v_order_id;

  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    select * into v_product from public.products where id = v_item.product_id for update;
    v_unit_price := floor(v_product.price * (100 - v_product.discount)::numeric / 100)::bigint;

    insert into public.order_items(order_id, product_id, product_name, unit_price, quantity)
    values(v_order_id, v_product.id, v_product.name, v_unit_price, v_item.quantity);

    update public.products
    set stock = stock - v_item.quantity, updated_at = now()
    where id = v_product.id;
  end loop;

  delete from public.cart_items where user_id = v_user_id;
  return v_order_id;
end;
$$;


-- Prevent clients from bypassing the validated checkout RPC with forged totals.
drop policy if exists "Customers create own orders" on public.orders;
drop policy if exists "Users create items for own orders" on public.order_items;
revoke insert on public.orders from authenticated;
revoke insert on public.order_items from authenticated;

revoke all on function public.place_order(text, text, text, jsonb) from public, anon;
grant execute on function public.place_order(text, text, text, jsonb) to authenticated;

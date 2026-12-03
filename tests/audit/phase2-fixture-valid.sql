insert into public.profiles (id,role,is_active) values
 ('12345678-1234-4234-8234-123456789abc','administrador',true),
 ('47938025-af35-4c90-a9bf-6ada88e37eec','administrador',true),
 ('00000000-0000-4000-8000-000000000001','cliente',true),
 ('00000000-0000-4000-8000-000000000002','cliente',false);
insert into public.categories values ('00000000-0000-4000-8000-000000000011','Entradas sintéticas');
insert into public.products values ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000011','Producto sintético',20);
insert into public.extras values ('00000000-0000-4000-8000-000000000013',2,'Extra sintético',true);
insert into public.addresses values ('00000000-0000-4000-8000-000000000014','00000000-0000-4000-8000-000000000001');
insert into public.pickup_locations values ('00000000-0000-4000-8000-000000000015','Local sintético');
insert into public.orders (id,user_id,address_id,status,subtotal,discount,delivery_fee,total) values
 ('00000000-0000-4000-8000-000000000016','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000014','pending',44,0,5,49);
insert into public.order_items values ('00000000-0000-4000-8000-000000000017','00000000-0000-4000-8000-000000000016','00000000-0000-4000-8000-000000000012',2,20);
insert into public.order_item_extras (order_item_id,extra_id,quantity,price_at_purchase) values
 ('00000000-0000-4000-8000-000000000017','00000000-0000-4000-8000-000000000013',1,2);
insert into public.payments (id,order_id,amount,method,status) values
 ('00000000-0000-4000-8000-000000000018','00000000-0000-4000-8000-000000000016',49,'cash','pending');
insert into public.category_extras values ('00000000-0000-4000-8000-000000000011','00000000-0000-4000-8000-000000000013',2);
insert into public.product_extras values ('00000000-0000-4000-8000-000000000012','00000000-0000-4000-8000-000000000013',2);
insert into public.discounts (id,type,value,target_type,product_id,starts_at,ends_at) values
 ('00000000-0000-4000-8000-000000000019','percentage',10,'product','00000000-0000-4000-8000-000000000012',current_date-1,current_date+1);
insert into public.notifications values ('00000000-0000-4000-8000-000000000020');

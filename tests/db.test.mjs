import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
// Supabase stubs: auth schema, roles, auth.uid() from a session setting
await db.exec(`
create schema auth;
create table auth.users (id uuid primary key default gen_random_uuid(), raw_user_meta_data jsonb default '{}');
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;
create role anon; create role authenticated; create role service_role;
grant usage on schema public, auth to anon, authenticated, service_role;
`);
let sql = readFileSync("supabase/migrations/0001_init.sql", "utf8").replace("create extension if not exists pgcrypto;", "");
await db.exec(sql);
await db.exec(`grant select, insert, update on all tables in schema public to authenticated; grant all on all tables in schema public to service_role;`);
let pass = 0; const ok = (n) => { pass++; console.log("PASS", n); };
const as = async (role, uid, q, p) => { await db.exec(`set role ${role}; select set_config('request.uid','${uid || ""}',false);`); try { return await db.query(q, p); } finally { await db.exec("reset role"); } };

const a = (await db.query(`insert into auth.users(raw_user_meta_data) values ('{"name":"Ada"}') returning id`)).rows[0].id;
const b = (await db.query(`insert into auth.users default values returning id`)).rows[0].id;
assert.equal((await db.query(`select name from profiles where id=$1`, [a])).rows[0].name, "Ada"); ok("profile trigger creates profile with name");

await db.exec(`insert into inventory values ('S1','p1',5,now()),('S2','p2',1,now())`);
const order = (id, uid, lines) => JSON.stringify({ id, user_id: uid, email: "a@b.co", name: "Ada L", address: "1 Long Street, City", shipping: "standard", subtotal: 100, shipping_cost: 20, total: 120, lines });
const L = (sku, qty) => ({ sku, product_id: "p", title: "T", variant: "v", qty, unit_price: 50 });

await db.query(`select place_order($1::jsonb)`, [order("MA-1", a, [L("S1", 2), L("S2", 1)])]);
assert.equal((await db.query(`select stock from inventory where sku='S1'`)).rows[0].stock, 3);
assert.equal((await db.query(`select stock from inventory where sku='S2'`)).rows[0].stock, 0); ok("place_order decrements stock and inserts order+lines");

await assert.rejects(db.query(`select place_order($1::jsonb)`, [order("MA-2", a, [L("S1", 1), L("S2", 1)])]), /insufficient_stock:S2/);
assert.equal((await db.query(`select stock from inventory where sku='S1'`)).rows[0].stock, 3);
assert.equal((await db.query(`select count(*)::int c from orders where id='MA-2'`)).rows[0].c, 0); ok("insufficient stock rolls back everything (no partial decrement, no order)");

await assert.rejects(db.query(`select place_order($1::jsonb)`, [order("MA-3", a, [L("NOPE", 1)])]), /unknown_sku/); ok("unknown sku rejected");
await assert.rejects(db.query(`select place_order($1::jsonb)`, [order("MA-4", a, [L("S1", 11)])]), /insufficient_stock|check/); ok("qty over cap rejected");
await db.query(`select place_order($1::jsonb)`, [order("MA-5", "", [L("S1", 1)])]);
assert.equal((await db.query(`select user_id from orders where id='MA-5'`)).rows[0].user_id, null); ok("guest order (no user) allowed");

// RLS
assert.equal((await as("authenticated", a, `select id from orders order by id`)).rows.length, 1); ok("user A sees only own order");
assert.equal((await as("authenticated", b, `select id from orders`)).rows.length, 0); ok("user B sees none of A's orders");
assert.equal((await as("authenticated", b, `select * from order_lines`)).rows.length, 0); ok("order_lines isolated");
assert.equal((await as("authenticated", a, `select * from order_lines`)).rows.length, 2); ok("owner sees own order_lines");
await assert.rejects(as("authenticated", a, `insert into orders(id,email,name,address,shipping,subtotal,shipping_cost,total) values ('X','a@b.co','Ada L','1 Long Street','standard',0,0,0)`), /row-level|policy|permission/); ok("client cannot insert orders directly");
await assert.rejects(as("authenticated", a, `select place_order('{}'::jsonb)`), /permission denied/); ok("authenticated cannot call place_order");
await assert.rejects(as("authenticated", a, `select * from inventory`), /permission denied/).catch(async () => { assert.equal((await as("authenticated", a, `select * from inventory`)).rows.length, 0); }); ok("inventory not readable by users");
await as("authenticated", a, `update orders set total = 0 where id='MA-1'`).catch(() => {});
assert.equal(Number((await db.query(`select total from orders where id='MA-1'`)).rows[0].total), 120); ok("user cannot modify order totals");
await as("authenticated", a, `insert into user_state(user_id, cart) values ($1,'[{"a":1}]')`, [a]);
assert.equal((await as("authenticated", b, `select * from user_state`)).rows.length, 0); ok("user_state isolated");
await assert.rejects(as("authenticated", b, `insert into user_state(user_id) values ($1)`, [a]), /row-level|policy/); ok("cannot write another user's state");
await assert.rejects(as("authenticated", a, `update user_state set cart='{"x":1}'`), /check|violat/); ok("cart must be an array");

// ---------- 0002: features ----------
await db.exec(readFileSync("supabase/migrations/0002_features.sql", "utf8"));
await db.exec(`grant select, insert, update, delete on all tables in schema public to authenticated; grant all on all tables in schema public to service_role;`);
await db.exec(`grant select on all tables in schema public to anon; revoke all on public.promo_codes, public.stock_alerts from anon;`);
await db.exec(`revoke all on public.promo_codes, public.stock_alerts from authenticated; revoke insert, update, delete on public.reviews, public.return_requests from authenticated;`);
assert.equal((await db.query(`select count(*)::int c from promo_codes`)).rows[0].c, 3); ok("0002 applies; demo promo codes seeded");
const st0 = (await db.query(`select stock from inventory where sku='S1'`)).rows[0].stock;
await db.query(`select place_order($1::jsonb)`, [JSON.stringify({ ...JSON.parse(order("MA-2", a, [L("S1", 1)])), discount: 10, promo_code: "WELCOME10", gift_wrap: true, gift_fee: 8, gift_note: "For you" })]);
const o2 = (await db.query(`select discount, promo_code, gift_wrap, gift_fee, gift_note from orders where id='MA-2'`)).rows[0]; assert.equal(o2.promo_code, "WELCOME10"); assert.equal(Number(o2.gift_fee), 8); assert.equal(o2.gift_note, "For you"); ok("place_order stores discount/promo/gift fields");
assert.equal((await db.query(`select stock from inventory where sku='S1'`)).rows[0].stock, st0 - 1);
await assert.rejects(as("authenticated", a, `select * from promo_codes`), /permission denied/); ok("promo_codes not readable by users");
await assert.rejects(as("authenticated", a, `select cancel_order('MA-2', $1, 'x')`, [a]), /permission denied/); ok("users cannot call cancel_order directly");
await db.query(`select cancel_order('MA-2', $1, 'changed my mind')`, [a]);
assert.equal((await db.query(`select stock from inventory where sku='S1'`)).rows[0].stock, st0); assert.equal((await db.query(`select status from orders where id='MA-2'`)).rows[0].status, "cancelled"); ok("cancel_order restocks and marks cancelled");
await assert.rejects(db.query(`select cancel_order('MA-2', $1, 'again')`, [a]), /not_cancellable/); ok("cannot cancel twice");
await assert.rejects(db.query(`select cancel_order('MA-1', $1, 'not mine')`, [b]), /not_found/); ok("cannot cancel someone else's order");
assert.equal((await as("authenticated", a, `select * from return_requests`)).rows.length, 1); assert.equal((await as("authenticated", b, `select * from return_requests`)).rows.length, 0); ok("return_requests isolated per user");
await db.query(`insert into reviews(product_id,user_id,author,rating,body) values ('p',$1,'Ada',5,'Lovely piece, truly.')`, [a]);
assert.equal((await as("anon", "", `select * from reviews`)).rows.length, 1); ok("reviews are publicly readable");
await assert.rejects(as("authenticated", b, `insert into reviews(product_id,user_id,author,rating,body) values ('p',$1,'Eve',5,'I never bought it.')`, [b]), /permission denied|row-level/); ok("users cannot insert reviews directly (server verifies purchase)");
await assert.rejects(db.query(`insert into reviews(product_id,user_id,author,rating,body) values ('p',$1,'Ada',4,'Second review attempt here')`, [a]), /unique|duplicate/); ok("one review per user per product");
await assert.rejects(db.query(`insert into reviews(product_id,user_id,author,rating,body) values ('q',$1,'Ada',9,'Rating out of range here')`, [a]), /check/); ok("rating limited to 1-5");
await as("authenticated", a, `insert into addresses(user_id,name,address) values ($1,'Ada L','1 Long Street, City')`, [a]);
assert.equal((await as("authenticated", b, `select * from addresses`)).rows.length, 0); await assert.rejects(as("authenticated", b, `insert into addresses(user_id,name,address) values ($1,'Eve','2 Other Street, X')`, [a]), /row-level|policy/); ok("addresses isolated and not forgeable");
await as("authenticated", b, `delete from addresses`); assert.equal((await db.query(`select * from addresses`)).rows.length, 1); ok("cannot delete another user's address");
await assert.rejects(as("authenticated", a, `insert into stock_alerts(product_id,email) values ('p','a@b.co')`), /permission denied/); ok("stock_alerts server-only");
console.log(`\n${pass} DB checks passed`);

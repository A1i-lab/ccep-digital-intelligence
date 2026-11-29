-- Execute against data/demo.sqlite. All records are generated and fictitious.
-- Global dashboard, 28 inclusive days. Integer division is avoided explicitly.
SELECT ROUND(SUM(revenue),2) AS net_revenue_eur,
       COUNT(*) AS order_count,
       ROUND(100.0*SUM(digital)/NULLIF(COUNT(*),0),2) AS digital_order_share_pct,
       ROUND(100.0*SUM(ontime)/NULLIF(COUNT(*),0),2) AS on_time_delivery_pct,
       ROUND(100.0*SUM(margin)/NULLIF(SUM(revenue),0),2) AS contribution_margin_pct
FROM orders WHERE date BETWEEN '2026-11-01' AND '2026-11-28';

-- Regional additive measures; do not average regional percentages.
SELECT region, ROUND(SUM(revenue),2) AS revenue, COUNT(*) AS orders,
       ROUND(100.0*SUM(digital)/COUNT(*),2) AS digital_share
FROM orders WHERE date BETWEEN '2026-11-01' AND '2026-11-28'
GROUP BY region ORDER BY revenue DESC;

-- Referential and data quality checks. Each query should return zero rows.
SELECT id,COUNT(*) FROM orders GROUP BY id HAVING COUNT(*)>1;
SELECT id FROM orders WHERE units<=0 OR revenue<0 OR margin>revenue
 OR digital NOT IN (0,1) OR ontime NOT IN (0,1)
 OR customer_id NOT LIKE 'DEMO-%' OR product_id NOT LIKE 'SKU-%';

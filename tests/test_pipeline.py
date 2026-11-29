import json,sqlite3,unittest
from pathlib import Path
import numpy as np
from scripts.build_data import fit_predict,features
ROOT=Path(__file__).resolve().parents[1]

class PipelineTests(unittest.TestCase):
 def setUp(self):
  self.data=json.loads((ROOT/'public/data/platform.json').read_text())
 def test_sql_and_browser_aggregates_reconcile(self):
  con=sqlite3.connect(f'file:{ROOT}/data/demo.sqlite?mode=ro',uri=True)
  revenue,orders,digital=con.execute("SELECT SUM(revenue),COUNT(*),SUM(digital) FROM orders WHERE date BETWEEN '2026-11-01' AND '2026-11-28'").fetchone()
  selected=[r for r in self.data['daily'] if r['date']>='2026-11-01']
  self.assertAlmostEqual(revenue,sum(r['revenue'] for r in selected),places=6)
  self.assertEqual(orders,sum(r['orders'] for r in selected));self.assertEqual(digital,sum(r['digital'] for r in selected));con.close()
 def test_future_outcomes_cannot_change_fitted_predictions(self):
  y=[200+20*np.sin(i/7)+i for i in range(120)]
  prediction,weights=fit_predict(y,80,28)
  mutated=y[:80]+[1e9]*40
  other,other_weights=fit_predict(mutated,80,28)
  np.testing.assert_array_equal(prediction,other);np.testing.assert_array_equal(weights,other_weights)
 def test_features_and_predictions_remain_finite(self):
  self.assertEqual(len(features(0)),10)
  prediction,weights=fit_predict([100+i%7 for i in range(200)],180,28)
  self.assertTrue(np.all(np.isfinite(prediction)));self.assertTrue(np.all(prediction>=0));self.assertEqual(len(weights),10)
 def test_foreign_keys_and_row_validity(self):
  con=sqlite3.connect(f'file:{ROOT}/data/demo.sqlite?mode=ro',uri=True)
  customer_ids={x['id'] for x in self.data['customers']};product_ids={x['id'] for x in self.data['products']}
  for c,p,qty,revenue,margin,digital,ontime in con.execute('SELECT customer_id,product_id,units,revenue,margin,digital,ontime FROM orders'):
   self.assertIn(c,customer_ids);self.assertIn(p,product_ids);self.assertGreater(qty,0);self.assertGreaterEqual(revenue,margin);self.assertIn(digital,(0,1));self.assertIn(ontime,(0,1))
  con.close()
 def test_daily_grain_unique_and_no_observations_after_cutoff(self):
  rows=self.data['daily'];keys=[(r['date'],r['region'],r['channel']) for r in rows]
  self.assertEqual(len(keys),len(set(keys)));self.assertTrue(all(r['date']<=self.data['meta']['asof'] for r in rows))

if __name__=='__main__':unittest.main()

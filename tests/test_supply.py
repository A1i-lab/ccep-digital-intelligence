import json,sqlite3,unittest
from pathlib import Path
from shapely.geometry import shape,LineString
from shapely.ops import transform
from pyproj import Transformer
ROOT=Path(__file__).resolve().parents[1]
class SupplyTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):cls.data=json.loads((ROOT/'public/data/supply.json').read_text())
 def test_sql_integrity_and_public_contract_reconcile(self):
  con=sqlite3.connect(f'file:{ROOT}/data/supply/supply.sqlite?mode=ro',uri=True)
  self.assertEqual(con.execute('PRAGMA foreign_key_check').fetchall(),[])
  self.assertEqual(con.execute('SELECT COUNT(*) FROM optimization_results').fetchone()[0],102)
  sql=con.execute('SELECT SUM(forecast) FROM regional_demand').fetchone()[0];self.assertAlmostEqual(sql,sum(r['forecast'] for r in self.data['demand']),places=6);con.close()
 def test_conceptual_corridors_stay_on_continental_land(self):
  raw=json.loads((ROOT/'public/data/geo/france.geojson').read_text());country=max(shape(raw['geometry']).geoms,key=lambda g:g.area);t=Transformer.from_crs(4326,2154,always_xy=True);land=transform(t.transform,country).buffer(1801)
  for route in self.data['routes']:self.assertTrue(land.covers(LineString([t.transform(*p) for p in route['lonlat']])),route['id'])
 def test_public_hq_and_recycling_never_generate_beverage_capacity(self):
  for result in self.data['results'].values():
   self.assertNotIn('issy',result['capacities']);self.assertNotIn('infineo',result['capacities']);self.assertTrue(all(f['origin'] not in ['issy','infineo'] for f in result['optimized']['flows']))
 def test_optimization_beats_feasible_fixed_assignment_objective(self):
  routes={r['id']:r for r in self.data['routes']};scenarios={s['id']:s for s in self.data['scenarios']}
  for result in self.data['results'].values():
   sc=scenarios[result['scenario']];ref=result['reference'];objective=ref['metrics']['unserved']*100000
   for flow in ref['flows']:
    r=routes[flow['route']];duration=r['distance']/62+2+(sc['delay'] if r['destination'] in ['lille','paris'] else 0)
    self.assertLessEqual(duration,18.000001);objective+=flow['pallets']*(r['distance']*2*sc['cost']/20+.15*duration)
   self.assertLessEqual(result['objective'],objective+100)
 def test_forecast_intervals_surround_central_estimates(self):
  for r in self.data['demand']:self.assertLessEqual(r['lower'],r['forecast']);self.assertLessEqual(r['forecast'],r['upper'])
if __name__=='__main__':unittest.main()

"""Synthetic, conserved logistics study and exact capacitated min-cost allocation.
Public geography/locations are distinct from all operational assumptions.
"""
from pathlib import Path
from datetime import timedelta
import json, math, csv, hashlib, heapq, sqlite3
import numpy as np
from scipy.optimize import linprog
from shapely.geometry import shape, Point, LineString
from shapely.ops import transform
from pyproj import Transformer

ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'public/data'; DATA=ROOT/'data/supply';DATA.mkdir(parents=True,exist_ok=True)
CRS=Transformer.from_crs(4326,2154,always_xy=True)
SEED=30112026
PUBLIC='https://www.cocacolaep.com/fr/qui-sommes-nous/nos-implantations/'

def xy(lon,lat):
 x,y=CRS.transform(lon,lat);return [round((x-700000)/35000,5),round(-(y-6600000)/35000,5)]

def main():
 rng=np.random.default_rng(SEED)
 original=json.loads((OUT/'geo/france.geojson').read_text())
 mainland=max(shape(original['geometry']).geoms,key=lambda p:p.area)
 projected=transform(CRS.transform,mainland)
 regions=[]
 for f in json.loads((OUT/'geo/regions.geojson').read_text())['features']:
  if f['properties']['code']=='94':continue
  g=shape(f['geometry']).intersection(mainland)
  polys=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
  rings=[[[*xy(lon,lat)] for lon,lat in p.exterior.coords] for p in polys if p.area>.003]
  regions.append(dict(code=f['properties']['code'],name=f['properties']['nom'],rings=rings))
 geo=dict(projection='EPSG:2154 / 35 km per scene unit',outline=[xy(*c) for c in mainland.exterior.coords],regions=regions,attribution='IGN ADMIN EXPRESS COG 2018 / INSEE 2018, simplification Grégoire David ; extraction continentale, 2026',source='https://github.com/gregoiredavid/france-geojson',license='Licence Ouverte Etalab')
 (OUT/'geo/continental.json').write_text(json.dumps(geo,ensure_ascii=False,separators=(',',':')))
 centres=json.loads((DATA/'commune-centers.json').read_text())
 facilities=[]
 raw=[('socx','Socx','production',2.43,50.94,'Hauts-de-France','Route de Bierne, 59380 Socx',30),('grigny','Grigny','production',2.385,48.656,'Île-de-France','1 rue Jean Jacques Rousseau, 91350 Grigny',34),('castanet','Castanet-Tolosan','production',1.498,43.515,'Occitanie','10 rue de la Production, 31320 Castanet-Tolosan',22),('pennes','Les Pennes-Mirabeau','production',5.316,43.41,"Provence-Alpes-Côte d’Azur",'Route nationale 368, 13170 Les Pennes-Mirabeau',26),('issy','Issy-les-Moulineaux','headquarters',2.253,48.821,'Île-de-France','9 chemin de Bretagne, Issy-les-Moulineaux',0),('infineo','Infineo','recycling',4.895,47.023,'Bourgogne-Franche-Comté','Rue Laborde, Sainte-Marie-la-Blanche',0)]
 for i,(id,name,kind,lon,lat,region,address,cap) in enumerate(raw):
  lon,lat=centres[id]['centre']
  facilities.append(dict(id=id,name=name,kind=kind,lon=lon,lat=lat,position=xy(lon,lat),region=region,address=address,public=True,source=PUBLIC,capacity=cap,architecture='Maquette conceptuelle, pas une reproduction architecturale',coordinate_precision='Position indicative de commune, pas une adresse géocodée',capacity_unit='palettes/jour, hypothèse'))
 hubs=[('paris','Zone Paris','Île-de-France',2.0,48.3),('lille','Zone Lille','Nord',3.06,50.63),('rennes','Zone Rennes','Ouest',-1.68,48.11),('strasbourg','Zone Strasbourg','Est',7.75,48.58),('bordeaux','Zone Bordeaux','Sud-Ouest',-.58,44.84),('lyon','Zone Lyon','Sud-Est',4.83,45.76)]
 for id,name,region,lon,lat in hubs:facilities.append(dict(id=id,name=name+' · démo',kind='distribution',region=region,lon=lon,lat=lat,position=xy(lon,lat),public=False,source=None,address='Zone agrégée fictive, aucun dépôt CCEP revendiqué',capacity=0,architecture='Zone de distribution fictive',coordinate_precision='Localisation de ville indicative'))
 plants=facilities[:4];markets=facilities[6:];lookup={f['id']:f for f in facilities}
 # Sparse, land-constrained conceptual corridor graph, not operating itineraries.
 waypoints=[(-.55,47.47),(.68,47.39),(1.26,45.84),(1.44,43.60),(3.08,45.78),(4.84,45.76),(4.36,43.84),(5.37,43.30),(5.04,47.32),(6.18,48.69),(4.03,49.26),(2.33,48.85),(.34,46.58),(-1.16,46.16),(-1.55,47.22),(1.1,49.44),(2.4,47.0),(3.0,44.5)]
 vertices=[(f['lon'],f['lat']) for f in facilities]+waypoints
 metric=[Point(CRS.transform(*v)) for v in vertices];graph=[[] for _ in vertices];land=projected.buffer(1800)
 for i,a in enumerate(metric):
  for j in range(i):
   dist=a.distance(metric[j])/1000
   if dist<400 and land.covers(LineString([a,metric[j]])):
    graph[i].append((j,dist));graph[j].append((i,dist))
 def corridor(a,b):
  start=list(lookup).index(a);end=list(lookup).index(b);queue=[(0,start,[])];seen=set()
  while queue:
   distance,u,path=heapq.heappop(queue)
   if u in seen:continue
   seen.add(u);path=path+[u]
   if u==end:return [list(vertices[n]) for n in path],round(distance*1.13,1)
   for v,w in graph[u]:heapq.heappush(queue,(distance+w,v,path))
  raise RuntimeError('No land corridor '+a+' -> '+b)
 routes=[]
 for a in plants:
  for b in markets:
   points,distance=corridor(a['id'],b['id'])
   routes.append(dict(id=a['id']+'-'+b['id'],origin=a['id'],destination=b['id'],points=[xy(*p) for p in points],lonlat=points,distance=distance,road_factor=1.13,kind='outbound'))
 for a in markets:
  for b in [plants[0],lookup['infineo']]:
   points,distance=corridor(a['id'],b['id']);routes.append(dict(id=a['id']+'-'+b['id'],origin=a['id'],destination=b['id'],points=[xy(*p) for p in points],lonlat=points,distance=distance,road_factor=1.13,kind='recycling' if b['id']=='infineo' else 'return'))
 route_lookup={r['id']:r for r in routes}
 platform=json.loads((OUT/'platform.json').read_text());products=platform['products'][:4];product_ids=[p['id'] for p in products]
 recent=[o for o in csv.DictReader((ROOT/'data/orders.csv').open()) if o['date']>='2026-11-01']
 shares={}
 for b in markets:
  regionrows=[o for o in recent if o['region']==b['region']]
  total=sum(float(o['revenue']) for o in regionrows)
  for p in products:shares[(b['id'],p['id'])]=sum(float(o['revenue']) for o in regionrows if o['product_id']==p['id'])/total
 # Transposition coefficient scales the toy commercial sample into a visible study.
 transposition=28
 demand=[]
 for b in markets:
  f=platform['forecasts'][b['region']];future=f['future']
  for day in range(30):
   item=future[day] if day<28 else future[day%7+21]
   # Last two days: weekly extension, marked separately from fitted horizon.
   for p in products:
    factor=shares[(b['id'],p['id'])]/p['price']/48*transposition
    demand.append(dict(day=day,facility=b['id'],region=b['region'],product=p['id'],forecast=round(item['forecast']*factor,3),lower=round(item['lower']*factor,3),upper=round(item['upper']*factor,3),method='Ridge commercial, conversion hypothétique' if day<28 else 'Extension hebdomadaire hypothétique J29-J30'))
 inventory=[]
 for f in plants+markets:
  for p in products:
   initial=round(float(rng.uniform(18,34) if f['kind']=='production' else rng.uniform(7,14)),3)
   daily=sum(d['forecast'] for d in demand if d['facility']==f['id'] and d['product']==p['id'])/30
   inventory.append(dict(facility=f['id'],product=p['id'],initial=initial,reserved=round(initial*.1,3),safety=round(max(3,daily*2),3),lead_days=2,mean_daily_demand=round(daily,3)))
 # Pre-solved discrete scenario catalog: exact LP for every visible option/horizon.
 scenarios=[dict(id='baseline',label='Réseau de référence',kind='baseline',demand=1.,cost=1.4,delay=0,recycling=.08,disabled=None,capacity=1.)]
 for v in [1.25,1.5]:scenarios.append(dict(id=f'heat-{round(v*100)}',label=f'Vague de chaleur +{round((v-1)*100)} %',kind='heat',demand=v,cost=1.4,delay=0,recycling=.08,disabled=None,capacity=1.))
 for f in plants:
  for cap in [0.,.5]:scenarios.append(dict(id=f"stop-{f['id']}-{round(cap*100)}",label=f"{f['name']} : capacité {round(cap*100)} %",kind='outage',demand=1.,cost=1.4,delay=0,recycling=.08,disabled=f['id'],capacity=cap))
 for cost in [1.8,2.2]:scenarios.append(dict(id=f'cost-{cost}',label=f'Transport à {cost:.2f} €/km',kind='cost',demand=1.,cost=cost,delay=0,recycling=.08,disabled=None,capacity=1.))
 for delay in [4,12]:scenarios.append(dict(id=f'delay-{delay}',label=f'Retards ciblés de {delay} heures',kind='delay',demand=1.,cost=1.4,delay=delay,recycling=.08,disabled=None,capacity=1.))
 for rate in [.2,.35]:scenarios.append(dict(id=f'recycling-{round(rate*100)}',label=f'Retour PET à {round(rate*100)} %',kind='recycling',demand=1.,cost=1.4,delay=0,recycling=rate,disabled=None,capacity=1.))
 results={}
 for sc in scenarios:
  for horizon in [7,14,30]:
   result=solve(plants,markets,products,inventory,demand,route_lookup,sc,horizon)
   results[f"{sc['id']}:{horizon}"]=result
 payload=dict(meta=dict(seed=SEED,asof='2026-11-29T08:00:00+01:00',synthetic=True,transposition=transposition,units='palettes',forecast_bridge='CA prévisionnel régional × part produit / prix fictif du colis / 48 colis par palette × 28 ; uniquement quatre références 33 cl',co2_factor=3.16,litres_per_km=.30,co2_source='https://www.ecologie.gouv.fr/sites/default/files/publications/Info%20GES_Guide%20m%C3%A9thodo.pdf',co2_date='Guide ministériel historique, tableau 17, non actualisé',cost_per_km=1.4,average_speed=62,truck_capacity=20),facilities=facilities,routes=routes,inventory=inventory,demand=demand,products=[dict(id=p['id'],name=p['name'],color=p['color'],volume_ml=330,units_case=24,cases_pallet=48) for p in products],scenarios=scenarios,results=results)
 (OUT/'supply.json').write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':')))
 export_relational(payload)
 for name,rows in [('facilities',facilities),('inventory',inventory),('demand',demand),('routes',routes)]:
  (DATA/f'{name}.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
 print(json.dumps({'routes':len(routes),'scenarios':len(scenarios),'results':len(results),'daily_pallets':round(sum(d['forecast'] for d in demand)/30,1),'baseline':results['baseline:7']['optimized']['metrics']},ensure_ascii=False))

def export_relational(data):
 path=DATA/'supply.tmp.sqlite'
 if path.exists():path.unlink()
 con=sqlite3.connect(path)
 con.executescript("""
 PRAGMA foreign_keys=ON;
 CREATE TABLE facilities(id TEXT PRIMARY KEY,name TEXT,kind TEXT,lon REAL,lat REAL,is_public INTEGER,capacity_pallet_day REAL CHECK(capacity_pallet_day>=0));
 CREATE TABLE products(id TEXT PRIMARY KEY,name TEXT,volume_ml REAL,units_case INTEGER,cases_pallet INTEGER);
 CREATE TABLE warehouse_inventory(facility TEXT REFERENCES facilities(id),product TEXT REFERENCES products(id),initial REAL CHECK(initial>=0),reserved REAL CHECK(reserved>=0),safety REAL,lead_days REAL,PRIMARY KEY(facility,product),CHECK(reserved<=initial));
 CREATE TABLE transport_routes(id TEXT PRIMARY KEY,origin TEXT REFERENCES facilities(id),destination TEXT REFERENCES facilities(id),distance_km REAL CHECK(distance_km>0),kind TEXT,points_json TEXT);
 CREATE TABLE regional_demand(day INTEGER CHECK(day BETWEEN 0 AND 29),facility TEXT REFERENCES facilities(id),product TEXT REFERENCES products(id),forecast REAL CHECK(forecast>=0),lower_bound REAL,upper_bound REAL,method TEXT,PRIMARY KEY(day,facility,product));
 CREATE TABLE scenarios(id TEXT PRIMARY KEY,label TEXT,kind TEXT,assumptions_json TEXT);
 CREATE TABLE optimization_results(scenario TEXT REFERENCES scenarios(id),horizon INTEGER,plan_type TEXT,metrics_json TEXT,PRIMARY KEY(scenario,horizon,plan_type));
 CREATE TABLE production_capacity(scenario TEXT REFERENCES scenarios(id),horizon INTEGER,facility TEXT REFERENCES facilities(id),capacity_pallet REAL CHECK(capacity_pallet>=0),PRIMARY KEY(scenario,horizon,facility));
 CREATE TABLE planned_flows(scenario TEXT REFERENCES scenarios(id),horizon INTEGER,plan_type TEXT,route TEXT REFERENCES transport_routes(id),product TEXT REFERENCES products(id),pallets REAL CHECK(pallets>=0));
 """)
 con.executemany('INSERT INTO facilities VALUES (?,?,?,?,?,?,?)',[(f['id'],f['name'],f['kind'],f['lon'],f['lat'],int(f['public']),f['capacity']) for f in data['facilities']])
 con.executemany('INSERT INTO products VALUES (?,?,?,?,?)',[(p['id'],p['name'],p['volume_ml'],p['units_case'],p['cases_pallet']) for p in data['products']])
 con.executemany('INSERT INTO warehouse_inventory VALUES (?,?,?,?,?,?)',[(r['facility'],r['product'],r['initial'],r['reserved'],r['safety'],r['lead_days']) for r in data['inventory']])
 con.executemany('INSERT INTO transport_routes VALUES (?,?,?,?,?,?)',[(r['id'],r['origin'],r['destination'],r['distance'],r['kind'],json.dumps(r['points'])) for r in data['routes']])
 con.executemany('INSERT INTO regional_demand VALUES (?,?,?,?,?,?,?)',[(r['day'],r['facility'],r['product'],r['forecast'],r['lower'],r['upper'],r['method']) for r in data['demand']])
 con.executemany('INSERT INTO scenarios VALUES (?,?,?,?)',[(s['id'],s['label'],s['kind'],json.dumps(s)) for s in data['scenarios']])
 for r in data['results'].values():
  con.executemany('INSERT INTO production_capacity VALUES (?,?,?,?)',[(r['scenario'],r['horizon'],f,c) for f,c in r['capacities'].items()])
  for plan in ['reference','optimized']:
   con.execute('INSERT INTO optimization_results VALUES (?,?,?,?)',(r['scenario'],r['horizon'],plan,json.dumps(r[plan]['metrics'])))
   con.executemany('INSERT INTO planned_flows VALUES (?,?,?,?,?,?)',[(r['scenario'],r['horizon'],plan,f['route'],f['product'],f['pallets']) for f in r[plan]['flows']])
 assert not con.execute('PRAGMA foreign_key_check').fetchall()
 con.commit();con.close();path.replace(DATA/'supply.sqlite')

def solve(plants,markets,products,inventory,demand,routes,sc,horizon):
 inv={(r['facility'],r['product']):r for r in inventory}
 capacities={f['id']:f['capacity']*horizon*(sc['capacity'] if sc['disabled']==f['id'] else 1.) for f in plants}
 # Demand consumption at hubs draws existing stock first, never negative.
 needs={};totaldem={};localuse={}
 for b in markets:
  for p in products:
   key=(b['id'],p['id']);d=sum(r['forecast'] for r in demand if r['facility']==b['id'] and r['product']==p['id'] and r['day']<horizon)*sc['demand'];totaldem[key]=d
   use=min(d,inv[key]['initial']-inv[key]['reserved']);localuse[key]=use;needs[key]=max(0,d-use)
 edges=[(f['id'],b['id'],p['id']) for f in plants for b in markets for p in products]
 keys=list(needs);n=len(edges)
 costs=[]
 for f,b,p in edges:
  route=routes[f+'-'+b];travel=route['distance']/62+2+(sc['delay'] if b in ['lille','paris'] else 0)
  # Service bound: deliveries beyond 18 h cannot serve the planned window.
  costs.append(route['distance']*2*sc['cost']/20+(.15*travel))
 c=np.array(costs+[100000.]*len(keys))
 Aeq=np.zeros((len(keys),n+len(keys)))
 for j,k in enumerate(keys):
  for i,(f,b,p) in enumerate(edges):
   if (b,p)==k:Aeq[j,i]=1
  Aeq[j,n+j]=1
 Aub=[];bub=[]
 # Existing unreserved inventory and new production share a per-site capacity.
 # Enforce a site aggregate cap and per-product inventory + production allocation.
 for f in plants:
  row=np.zeros(len(c));
  for i,e in enumerate(edges):
   if e[0]==f['id']:row[i]=1
  available_stock=sum(inv[(f['id'],p['id'])]['initial']-inv[(f['id'],p['id'])]['reserved'] for p in products)
  # Outage also makes existing goods unavailable if capacity is zero.
  operating=(sc['capacity'] if sc['disabled']==f['id'] else 1.)
  Aub.append(row);bub.append(capacities[f['id']]+available_stock*operating)
  for p in products:
   row=np.zeros(len(c))
   for i,e in enumerate(edges):
    if e[0]==f['id'] and e[2]==p['id']:row[i]=1
   stock=(inv[(f['id'],p['id'])]['initial']-inv[(f['id'],p['id'])]['reserved'])*operating
   Aub.append(row);bub.append(stock+capacities[f['id']]*.40)
 bounds=[]
 for f,b,p in edges:
  duration=routes[f+'-'+b]['distance']/62+2+(sc['delay'] if b in ['lille','paris'] else 0)
  bounds.append((0,None if duration<=18 else 0))
 bounds += [(0,None)]*len(keys)
 opt=linprog(c,A_ub=np.array(Aub),b_ub=bub,A_eq=Aeq,b_eq=[needs[k] for k in keys],bounds=bounds,method='highs')
 if not opt.success:raise RuntimeError(opt.message)
 # Reference is deliberately fixed to nearest source, no substitution after disruption.
 reference=np.zeros(n);remaining={f['id']:bub[i*(len(products)+1)] for i,f in enumerate(plants)};remprod={(f['id'],p['id']):bub[fi*(len(products)+1)+pi+1] for fi,f in enumerate(plants) for pi,p in enumerate(products)}
 for (b,p),qty in needs.items():
  nearest=min(plants,key=lambda f:routes[f['id']+'-'+b]['distance'])['id'];idx=edges.index((nearest,b,p));amount=min(qty,remaining[nearest],remprod[(nearest,p)]) if bounds[idx][1]!=0 else 0
  reference[idx]=amount;remaining[nearest]-=amount;remprod[(nearest,p)]-=amount
 def summarize(values):
  flows=[];ledger=[]
  for i,(f,b,p) in enumerate(edges):
   q=float(values[i])
   if q>.00001:flows.append(dict(origin=f,destination=b,product=p,pallets=round(q,5),route=f+'-'+b))
  for f in plants:
   operating=(sc['capacity'] if sc['disabled']==f['id'] else 1.)
   for p in products:
    initial=inv[(f['id'],p['id'])]['initial'];out=sum(float(values[i]) for i,e in enumerate(edges) if e[0]==f['id'] and e[2]==p['id']);production=max(0,out-(initial-inv[(f['id'],p['id'])]['reserved'])*operating)
    ledger.append(dict(facility=f['id'],product=p['id'],initial=initial,receipts=0.,production=round(production,6),shipments=round(out,6),consumption=0.,final=round(initial+production-out,6),reserved=inv[(f['id'],p['id'])]['reserved']))
  unserved=0.;fully=0;lead=[]
  for b in markets:
   for p in products:
    key=(b['id'],p['id']);incoming=sum(float(values[i]) for i,e in enumerate(edges) if e[1]==b['id'] and e[2]==p['id']);consumed=localuse[key]+min(needs[key],incoming);short=max(0,totaldem[key]-consumed);unserved+=short
    if short<.00001:fully+=1
    initial=inv[key]['initial'];ledger.append(dict(facility=b['id'],product=p['id'],initial=initial,receipts=round(incoming,6),production=0.,shipments=0.,consumption=round(consumed,6),final=round(initial+incoming-consumed,6),reserved=inv[key]['reserved'],backlog=round(short,6)))
  trips=0;distance=0;cost=0;co2=0;loaded=0;lead_weight=0
  for flow in flows:
   q=flow['pallets'];r=routes[flow['route']];count=math.ceil(q/20);trips+=count;distance+=r['distance']*2*count;cost+=r['distance']*2*count*sc['cost'];co2+=r['distance']*2*count*.30*3.16;loaded+=q
   hours=r['distance']/62+2+(sc['delay'] if r['destination'] in ['lille','paris'] else 0);lead_weight+=hours*q
  total=sum(totaldem.values());production=sum(r['production'] for r in ledger)
  # PET return studies are separate from beverage and aluminium inventory.
  reverse_flows=[dict(origin=b['id'],destination='infineo',product='PET-RETURN',pallets=round(sum(totaldem[(b['id'],p['id'])] for p in products)*sc['recycling']*.1,6),route=b['id']+'-infineo') for b in markets]
  reverse=sum(r['pallets'] for r in reverse_flows)
  reversekm=sum(routes[r['route']]['distance']*2*math.ceil(r['pallets']/20) for r in reverse_flows)
  metrics=dict(demand=round(total,3),supplied=round(total-unserved,3),unserved=round(unserved,3),fill_rate=round(100*(total-unserved)/total,2),otif=round(100*fully/len(keys),2),distance=round(distance,1),cost=round(cost,2),co2=round(co2,1),trips=trips,load_rate=round(100*loaded/max(1,trips*20),2),cost_pallet=round(cost/max(.01,loaded),2),empty_km_pct=50.,lead_time=round(lead_weight/max(.01,loaded),2),capacity_utilization=round(100*production/max(.01,sum(capacities.values())),2),inventory_turnover=round((total-unserved)/max(.01,sum((r['initial']+r['final'])/2 for r in ledger)),3),reverse_pet_pallets=round(reverse,3),reverse_distance=round(reversekm,1),reverse_co2=round(reversekm*.30*3.16,1),reverse_cost=round(reversekm*sc['cost'],2))
  return dict(flows=flows,reverse_flows=reverse_flows,inventory=ledger,metrics=metrics)
 return dict(horizon=horizon,scenario=sc['id'],solver='scipy.optimize.linprog / HiGHS',status=opt.message,objective=float(opt.fun),reference=summarize(reference),optimized=summarize(opt.x[:n]),capacities=capacities)

if __name__=='__main__':main()

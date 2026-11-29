"""Reproducible synthetic B2B pipeline. No CCEP/customer data used.
Python 3.10+ and numpy. Generates SQLite, CSV and browser JSON.
"""
from pathlib import Path
from datetime import date, timedelta
from collections import defaultdict
import csv, json, math, sqlite3
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'public' / 'data'
DATA = ROOT / 'data'
SEED = 30112026
REGIONS = ['Île-de-France', 'Nord', 'Ouest', 'Est', 'Sud-Ouest', 'Sud-Est']
CHANNELS = ['Cafés & restaurants', 'Distribution', 'Proximité']
START, END = date(2025, 11, 30), date(2026, 11, 28)

def features(t):
    return np.array([1, t/365, math.sin(2*math.pi*t/365), math.cos(2*math.pi*t/365)] + [int((START+timedelta(days=t)).weekday()==i) for i in range(6)])

def fit_predict(y, end, horizon):
    x = np.array([features(t) for t in range(end)])
    weights = np.linalg.solve(x.T @ x + np.diag([0]+[0.1]*9), x.T @ np.array(y[:end]))
    return np.maximum(0, np.array([features(t) @ weights for t in range(end,end+horizon)])), weights

def main():
    OUT.mkdir(parents=True, exist_ok=True); DATA.mkdir(exist_ok=True)
    rng = np.random.default_rng(SEED)
    brands = [('Coca-Cola Original', 'Cola', 19.8, 0.27, '#e31837'), ('Coca-Cola Sans Sucres', 'Cola', 20.4, .29, '#292b30'), ('Fanta Orange', 'Sodas', 18.6, .25, '#ed8b28'), ('Sprite', 'Sodas', 18.2, .26, '#168b69'), ('Fuze Tea Pêche', 'Thés', 21.2, .31, '#b47d4c'), ('Powerade', 'Sport', 24.4, .32, '#377ed3')]
    products=[]
    for i in range(12):
        name,cat,price,margin,color=brands[i%6]
        products.append(dict(id=f'SKU-{i+1:03}',name=name,category=cat,pack='24 × 33 cl' if i<6 else '12 × 50 cl',price=price,margin=margin,color=color,stock=int(rng.integers(15,380)),title=True,image=i not in [2,8],description=i not in [4,8],unit=i!=10,active=True))
    customers=[]
    for i in range(240):
        customers.append(dict(id=f'DEMO-{i+1:04}',name=f"{['Comptoir','Maison','Établissement','Escale','Atelier','Relais'][i%6]} {['Horizon','Rivage','Canopée','Mosaïque','Latitude','Panorama','Tempo','Lumière'][i%8]} {i+1:03}",region=REGIONS[i%6],channel=CHANNELS[(i//6)%3],propensity=float(rng.beta(3,2)),size=float(rng.uniform(.6,2.4))))
    orders=[]; daily=defaultdict(lambda:dict(revenue=0.,margin=0.,orders=0,digital=0,ontime=0,units=0))
    for t in range((END-START).days+1):
        d=START+timedelta(days=t)
        season=1+.19*math.sin(2*math.pi*(t-100)/365)+.08*t/365
        for c in customers:
            if rng.random() > (.23 if d.weekday()<5 else .10): continue
            p=products[int(rng.integers(0,12))]
            qty=int(max(1,rng.poisson(8*c['size']*season)))
            digital=int(rng.random()<min(.96,c['propensity']*.72+.08+.21*t/365))
            revenue=round(qty*p['price']*(1-.035*digital),2)
            margin=round(revenue*p['margin'],2)
            ontime=int(rng.random()>.055-(.015*digital))
            row=dict(id=f'ORD-{len(orders)+1:06}',date=d.isoformat(),customer_id=c['id'],region=c['region'],channel=c['channel'],product_id=p['id'],units=qty,revenue=revenue,margin=margin,digital=digital,ontime=ontime)
            orders.append(row)
            a=daily[(d.isoformat(),c['region'],c['channel'])]
            for k,v in [('revenue',revenue),('margin',margin),('orders',1),('digital',digital),('ontime',ontime),('units',qty)]: a[k]+=v
    dailyrows=[dict(date=k[0],region=k[1],channel=k[2],**{n:round(v,2) for n,v in a.items()}) for k,a in sorted(daily.items())]
    for c in customers:
        recent=[o for o in orders if o['customer_id']==c['id'] and o['date']>=(END-timedelta(days=27)).isoformat()]
        c['revenue']=round(sum(o['revenue'] for o in recent),2); c['orders']=len(recent)
        c['digital']=sum(o['digital'] for o in recent); c['adoption']=round(100*c['digital']/max(1,c['orders']))
        c['potential']=round(c['revenue']*(1-c['adoption']/100)*.12)
        c['priority']=round((100-c['adoption'])*.6+min(40,c['revenue']/70))
        c['reason']='Accompagner la première commande' if c['adoption']<30 else ('Développer la récurrence digitale' if c['adoption']<70 else 'Entretenir la relation digitale')
        c.pop('propensity'); c.pop('size')
    forecasts={}; metrics={}
    for region in ['France']+REGIONS:
        values=[sum(r['revenue'] for r in dailyrows if r['date']==(START+timedelta(days=t)).isoformat() and (region=='France' or r['region']==region)) for t in range((END-START).days+1)]
        n=len(values); train_end=n-56; cal_end=n-28
        cal_pred,_=fit_predict(values,train_end,28)
        residual=np.abs(np.array(values[train_end:cal_end])-cal_pred)
        radius=float(np.quantile(residual,.90,method='higher'))
        test_pred,weights=fit_predict(values,cal_end,28)
        baseline=np.array([values[cal_end-7+i%7] for i in range(28)])
        truth=np.array(values[-28:]); denom=sum(truth)
        metrics[region]=dict(wape=round(float(sum(abs(truth-test_pred))/denom*100),2),baseline_wape=round(float(sum(abs(truth-baseline))/denom*100),2),mae=round(float(np.mean(abs(truth-test_pred))),2),coverage=round(float(np.mean(abs(truth-test_pred)<=radius)*100),1),radius=round(radius,2),test_start=(END-timedelta(days=27)).isoformat(),test_end=END.isoformat(),training_end=(START+timedelta(days=cal_end-1)).isoformat(),calibration_start=(START+timedelta(days=train_end)).isoformat(),calibration_end=(START+timedelta(days=cal_end-1)).isoformat())
        # Production: fit through END, retain calibration radius fixed before test.
        pred,weights=fit_predict(values,n,28)
        forecasts[region]=dict(history=[dict(date=(START+timedelta(days=t)).isoformat(),actual=round(values[t],2)) for t in range(n-28,n)],future=[dict(date=(END+timedelta(days=i+1)).isoformat(),forecast=round(float(v),2),lower=round(max(0,float(v)-radius),2),upper=round(float(v)+radius,2)) for i,v in enumerate(pred)],weights=weights.tolist())
    tickets=[]
    subjects=[('Accès au portail bloqué','Connexion',24,'Service client'),('Visuel produit manquant','Catalogue',48,'Data steward'),('Demande de création de compte','Inscription',24,'Omni Contact'),('Écart de disponibilité produit','Stock',12,'Supply chain'),('Erreur panier sur mobile','Incident',8,'Équipe IT'),('Confirmation de livraison','Livraison',24,'Service client')]
    for i in range(24):
        subject,category,sla,team=subjects[i%6]
        c=customers[(i*7)%240]
        age=int(rng.integers(1,60))
        tickets.append(dict(id=f'CASE-DEMO-{i+1:03}',customer=c['name'],customer_id=c['id'],region=c['region'],subject=subject,category=category,age=age,sla=sla,team=team,status='À qualifier' if i%4==0 else 'En cours',priority='Critique' if age>sla else 'Normale'))
    payload=dict(meta=dict(seed=SEED,asof=END.isoformat(),start=START.isoformat(),synthetic=True,customers=240,orders=len(orders),version='1.0.0'),regions=REGIONS,channels=CHANNELS,daily=dailyrows,customers=customers,products=products,tickets=tickets,forecasts=forecasts,metrics=metrics)
    (OUT/'platform.json').write_text(json.dumps(payload,ensure_ascii=False,separators=(',',':')))
    (DATA/'model_metrics.json').write_text(json.dumps(metrics,ensure_ascii=False,indent=2))
    with (DATA/'orders.csv').open('w',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(orders[0]));writer.writeheader();writer.writerows(orders)
    db=sqlite3.connect(DATA/'demo.sqlite');db.execute('DROP TABLE IF EXISTS orders')
    db.execute('CREATE TABLE orders (id TEXT PRIMARY KEY,date TEXT,customer_id TEXT,region TEXT,channel TEXT,product_id TEXT,units INTEGER CHECK(units>0),revenue REAL CHECK(revenue>=0),margin REAL,digital INTEGER CHECK(digital IN (0,1)),ontime INTEGER CHECK(ontime IN (0,1)))')
    db.executemany('INSERT INTO orders VALUES (?,?,?,?,?,?,?,?,?,?,?)',[tuple(o.values()) for o in orders]);db.execute('CREATE INDEX IF NOT EXISTS idx_date_region ON orders(date,region)');db.commit();db.close()
    print(json.dumps({'orders':len(orders),'daily':len(dailyrows),'metrics_france':metrics['France']},ensure_ascii=False))

if __name__=='__main__': main()
